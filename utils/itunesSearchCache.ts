import type { SelectedSong } from '~/types/song'

export const ITUNES_RATE_LIMIT_MESSAGE =
  'Pencarian sedang sibuk, coba lagi dalam beberapa detik.'

export class ItunesRateLimitError extends Error {
  readonly status = 429

  constructor(message = ITUNES_RATE_LIMIT_MESSAGE) {
    super(message)
    this.name = 'ItunesRateLimitError'
  }
}

export function isItunesRateLimitError(
  error: unknown,
): error is ItunesRateLimitError {
  return (
    error instanceof ItunesRateLimitError
    || (typeof error === 'object'
      && error !== null
      && 'status' in error
      && (error as { status?: unknown }).status === 429)
  )
}

interface CachedSongSearchEntry {
  songs: SelectedSong[]
  expiresAt: number
}

const SONG_SEARCH_CACHE_TTL_MS = 60 * 60 * 1000 // 1 jam
const MAX_SONG_SEARCH_CACHE_ENTRIES = 100

const songSearchCache = new Map<string, CachedSongSearchEntry>()

export function normalizeItunesSearchKey(query: string): string {
  return query.trim().toLowerCase().replace(/\s+/g, ' ')
}

export function getCachedItunesSearch(query: string): SelectedSong[] | null {
  if (!import.meta.client) return null

  const key = normalizeItunesSearchKey(query)
  if (!key) return null

  const entry = songSearchCache.get(key)
  if (!entry) return null

  if (Date.now() > entry.expiresAt) {
    songSearchCache.delete(key)
    return null
  }

  // Perbarui urutan agar query yang baru diakses tetap tersimpan (LRU sederhana)
  songSearchCache.delete(key)
  songSearchCache.set(key, entry)
  return [...entry.songs]
}

export function setCachedItunesSearch(
  query: string,
  songs: SelectedSong[],
): void {
  if (!import.meta.client) return

  const key = normalizeItunesSearchKey(query)
  if (!key) return

  if (songSearchCache.has(key)) {
    songSearchCache.delete(key)
  } else if (songSearchCache.size >= MAX_SONG_SEARCH_CACHE_ENTRIES) {
    const oldestKey = songSearchCache.keys().next().value
    if (oldestKey !== undefined) {
      songSearchCache.delete(oldestKey)
    }
  }

  songSearchCache.set(key, {
    songs: [...songs],
    expiresAt: Date.now() + SONG_SEARCH_CACHE_TTL_MS,
  })
}
