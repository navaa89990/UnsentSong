import type { SongMessage } from '~/types/message'
import { getD1Database } from '../../utils/db'

const VALID_ID_PATTERN = /^[a-zA-Z0-9_-]{1,64}$/

export default defineEventHandler(async (event): Promise<SongMessage> => {
  const id = getRouterParam(event, 'id')?.trim() ?? ''

  if (!id || !VALID_ID_PATTERN.test(id)) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Pesan tidak ditemukan',
      message: 'Pesan yang kamu cari tidak ditemukan.',
    })
  }

  const db = getD1Database(event)

  let row: SongMessage | null = null
  try {
    row = await db
      .prepare(
        `SELECT
          id,
          recipient_name,
          sender_name,
          message,
          song_title,
          artist_name,
          album_cover_url,
          preview_audio_url,
          track_id,
          created_at
        FROM messages
        WHERE id = ?
        LIMIT 1`,
      )
      .bind(id)
      .first<SongMessage>()
  } catch {
    throw createError({
      statusCode: 500,
      statusMessage: 'Gagal memuat pesan',
      message: 'Terjadi kesalahan saat mengambil detail pesan dari database.',
    })
  }

  if (!row) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Pesan tidak ditemukan',
      message: 'Pesan yang kamu cari tidak ditemukan atau sudah tidak tersedia.',
    })
  }

  setHeader(
    event,
    'Cache-Control',
    'public, max-age=60, stale-while-revalidate=300',
  )

  return row
})
