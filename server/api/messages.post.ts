import { z } from 'zod'
import { getD1Database, getTurnstileSecretKey } from '../utils/db'
import { generateShortId } from '../utils/id'
import { hasProfanityInFields } from '../utils/profanityFilter'

const TURNSTILE_VERIFY_URL =
  'https://challenges.cloudflare.com/turnstile/v0/siteverify'

interface TurnstileVerifyResponse {
  success: boolean
  'error-codes'?: string[]
}

function isAllowedAppleMediaUrl(value: string): boolean {
  try {
    const parsed = new URL(value)
    if (parsed.protocol !== 'https:') return false
    const host = parsed.hostname.toLowerCase()
    return (
      host === 'mzstatic.com'
      || host.endsWith('.mzstatic.com')
      || host === 'apple.com'
      || host.endsWith('.apple.com')
    )
  } catch {
    return false
  }
}

const optionalMediaUrlSchema = z
  .string()
  .trim()
  .max(500, 'URL media terlalu panjang.')
  .refine(
    (val) => val === '' || isAllowedAppleMediaUrl(val),
    'URL media harus berasal dari domain Apple / iTunes yang valid.',
  )

const createMessageSchema = z.object({
  recipient_name: z
    .string({ required_error: 'Nama penerima wajib diisi.' })
    .trim()
    .min(2, 'Nama penerima minimal 2 karakter.')
    .max(40, 'Nama penerima maksimal 40 karakter.'),
  sender_name: z
    .string()
    .trim()
    .max(40, 'Nama pengirim maksimal 40 karakter.')
    .optional()
    .transform((val) => (val && val.length > 0 ? val : 'Anonim')),
  message: z
    .string({ required_error: 'Isi pesan wajib ditulis.' })
    .trim()
    .min(5, 'Pesan minimal 5 karakter.')
    .max(1500, 'Pesan maksimal 1500 karakter.'),
  song_title: z
    .string({ required_error: 'Judul lagu wajib diisi.' })
    .trim()
    .min(1, 'Judul lagu wajib diisi.')
    .max(150, 'Judul lagu terlalu panjang.'),
  artist_name: z
    .string({ required_error: 'Nama artis wajib diisi.' })
    .trim()
    .min(1, 'Nama artis wajib diisi.')
    .max(150, 'Nama artis terlalu panjang.'),
  album_cover_url: optionalMediaUrlSchema.optional().default(''),
  preview_audio_url: optionalMediaUrlSchema
    .nullable()
    .optional()
    .transform((val) => (val && val.length > 0 ? val : null)),
  track_id: z
    .string()
    .trim()
    .max(100, 'ID lagu terlalu panjang.')
    .nullable()
    .optional()
    .transform((val) => (val && val.length > 0 ? val : null)),
  turnstile_token: z
    .string({ required_error: 'Token verifikasi keamanan wajib disertakan.' })
    .trim()
    .min(1, 'Selesaikan verifikasi keamanan terlebih dahulu.')
    .max(2048, 'Token verifikasi tidak valid.'),
})

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const parsed = createMessageSchema.safeParse(body)

  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]
    throw createError({
      statusCode: 400,
      statusMessage: 'Validasi gagal',
      message: firstIssue?.message || 'Data formulir tidak valid.',
    })
  }

  const data = parsed.data

  // Filter kata kasar sebelum verifikasi & penyimpanan
  if (
    hasProfanityInFields([
      data.recipient_name,
      data.sender_name,
      data.message,
    ])
  ) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Kata tidak pantas terdeteksi',
      message:
        'Pesan atau nama mengandung kata yang tidak pantas. Mohon gunakan bahasa yang sopan.',
    })
  }

  // Verifikasi token Cloudflare Turnstile
  const turnstileSecretKey = getTurnstileSecretKey(event)
  if (!turnstileSecretKey) {
    throw createError({
      statusCode: 500,
      statusMessage: 'Konfigurasi Turnstile belum lengkap',
      message:
        'TURNSTILE_SECRET_KEY belum diatur pada environment server.',
    })
  }

  const verifyPayload = new URLSearchParams({
    secret: turnstileSecretKey,
    response: data.turnstile_token,
  })

  const remoteIp = getRequestHeader(event, 'cf-connecting-ip')
  if (remoteIp) {
    verifyPayload.set('remoteip', remoteIp)
  }

  let verifyResult: TurnstileVerifyResponse
  try {
    const verifyResponse = await fetch(TURNSTILE_VERIFY_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: verifyPayload.toString(),
    })

    if (!verifyResponse.ok) {
      throw new Error(`Turnstile HTTP ${verifyResponse.status}`)
    }

    verifyResult = (await verifyResponse.json()) as TurnstileVerifyResponse
  } catch {
    throw createError({
      statusCode: 502,
      statusMessage: 'Gagal memverifikasi keamanan',
      message:
        'Layanan verifikasi keamanan sedang bermasalah. Silakan coba lagi sebentar.',
    })
  }

  if (!verifyResult.success) {
    throw createError({
      statusCode: 403,
      statusMessage: 'Verifikasi Turnstile gagal',
      message:
        'Verifikasi keamanan gagal atau kedaluwarsa. Silakan ulangi verifikasi lalu kirim lagi.',
    })
  }

  // Simpan ke Cloudflare D1 dengan prepared statement (.bind)
  const db = getD1Database(event)
  const MAX_ID_ATTEMPTS = 3

  for (let attempt = 1; attempt <= MAX_ID_ATTEMPTS; attempt++) {
    const id = generateShortId(8)

    try {
      await db
        .prepare(
          `INSERT INTO messages (
            id,
            recipient_name,
            sender_name,
            message,
            song_title,
            artist_name,
            album_cover_url,
            preview_audio_url,
            track_id
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .bind(
          id,
          data.recipient_name,
          data.sender_name,
          data.message,
          data.song_title,
          data.artist_name,
          data.album_cover_url,
          data.preview_audio_url,
          data.track_id,
        )
        .run()

      setResponseStatus(event, 201)
      return { id }
    } catch (err) {
      const errMessage = err instanceof Error ? err.message : ''
      const isUniqueCollision = errMessage
        .toLowerCase()
        .includes('unique constraint')

      if (isUniqueCollision && attempt < MAX_ID_ATTEMPTS) {
        continue
      }

      throw createError({
        statusCode: 500,
        statusMessage: 'Gagal menyimpan pesan',
        message: 'Terjadi kesalahan saat menyimpan pesan ke database. Silakan coba lagi.',
      })
    }
  }

  throw createError({
    statusCode: 500,
    statusMessage: 'Gagal membuat ID pesan',
    message: 'Silakan coba kirim pesan sekali lagi.',
  })
})
