import type { MessagesListResponse, SongMessage } from '~/types/message'
import { getD1Database } from '../utils/db'

const DEFAULT_PAGE = 1
const DEFAULT_LIMIT = 12
const MAX_LIMIT = 15

const SELECT_MESSAGE_COLUMNS = `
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
`

function parsePositiveInt(value: unknown, fallback: number): number {
  if (typeof value !== 'string' && typeof value !== 'number') return fallback
  const parsed = Number.parseInt(String(value), 10)
  if (!Number.isFinite(parsed) || parsed < 1) return fallback
  return parsed
}

function escapeLikePattern(value: string): string {
  return value.replace(/[\\%_]/g, '\\$&')
}

export default defineEventHandler(async (event): Promise<MessagesListResponse> => {
  const query = getQuery(event)

  const page = parsePositiveInt(query.page, DEFAULT_PAGE)
  const limit = Math.min(
    parsePositiveInt(query.limit, DEFAULT_LIMIT),
    MAX_LIMIT,
  )
  const offset = (page - 1) * limit

  const rawSearch = typeof query.q === 'string' ? query.q.trim().slice(0, 100) : ''

  const db = getD1Database(event)

  try {
    // Ambil limit + 1 baris untuk menentukan hasMore tanpa query COUNT tambahan
    const fetchLimit = limit + 1

    const statement = rawSearch
      ? db
          .prepare(
            `SELECT ${SELECT_MESSAGE_COLUMNS}
            FROM messages
            WHERE recipient_name LIKE ? ESCAPE '\\' COLLATE NOCASE
            ORDER BY created_at DESC, rowid DESC
            LIMIT ? OFFSET ?`,
          )
          .bind(`%${escapeLikePattern(rawSearch)}%`, fetchLimit, offset)
      : db
          .prepare(
            `SELECT ${SELECT_MESSAGE_COLUMNS}
            FROM messages
            ORDER BY created_at DESC, rowid DESC
            LIMIT ? OFFSET ?`,
          )
          .bind(fetchLimit, offset)

    const result = await statement.all<SongMessage>()
    const rows = result.results ?? []
    const hasMore = rows.length > limit
    const data = hasMore ? rows.slice(0, limit) : rows

    setHeader(
      event,
      'Cache-Control',
      'public, max-age=15, stale-while-revalidate=60',
    )

    return {
      data,
      pagination: {
        page,
        limit,
        hasMore,
      },
    }
  } catch {
    throw createError({
      statusCode: 500,
      statusMessage: 'Gagal memuat daftar pesan',
      message: 'Terjadi kesalahan saat mengambil daftar pesan dari database.',
    })
  }
})
