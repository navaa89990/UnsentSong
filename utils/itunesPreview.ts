import type { ITunesSearchResponse, ITunesTrackResult } from '~/types/song'
import { ItunesRateLimitError } from '~/utils/itunesSearchCache'

export interface ResolvedItunesPreview {
  trackId: string
  previewAudioUrl: string
  albumCoverUrl: string
}

const resolvedPreviewCache = new Map<string, ResolvedItunesPreview>()
const inFlightRequests = new Map<string, Promise<ResolvedItunesPreview | null>>()

const NON_ORIGINAL_KEYWORDS = [
  'karaoke',
  'instrumental',
  'tribute',
  'cover',
  'sped up',
  'slowed',
  'reverb',
  '8d audio',
  'lullaby',
  'piano version',
  'acoustic cover',
]

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function upgradeArtworkUrl(url?: string): string {
  if (!url) return ''
  return url.replace(/100x100bb|60x60bb/gi, '300x300bb')
}

export function isValidPreviewAudioUrl(url?: string | null): boolean {
  if (!url) return false
  const trimmed = url.trim()
  if (!trimmed) return false

  try {
    const parsed = new URL(trimmed)
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false
    const host = parsed.hostname.toLowerCase()
    if (
      host === 'example.com'
      || host.endsWith('.example.com')
      || host === 'localhost'
    ) {
      return false
    }
    return true
  } catch {
    return false
  }
}

function makeCacheKey(songTitle: string, artistName: string): string {
  return `${normalizeText(songTitle)}::${normalizeText(artistName)}`
}

export function getCachedItunesPreview(
  songTitle: string,
  artistName: string,
): ResolvedItunesPreview | null {
  return resolvedPreviewCache.get(makeCacheKey(songTitle, artistName)) ?? null
}

function scoreCandidate(
  track: ITunesTrackResult,
  targetTitle: string,
  targetArtist: string,
): number {
  if (!track.previewUrl || !isValidPreviewAudioUrl(track.previewUrl)) {
    return -1
  }

  const normTargetTitle = normalizeText(targetTitle)
  const normTargetArtist = normalizeText(targetArtist)
  const normTrackTitle = normalizeText(track.trackName || '')
  const normTrackArtist = normalizeText(track.artistName || '')

  let score = 0

  if (normTrackTitle === normTargetTitle) {
    score += 60
  } else if (
    normTrackTitle.startsWith(normTargetTitle)
    || normTargetTitle.startsWith(normTrackTitle)
  ) {
    score += 35
  } else if (
    normTrackTitle.includes(normTargetTitle)
    || normTargetTitle.includes(normTrackTitle)
  ) {
    score += 20
  }

  if (normTrackArtist === normTargetArtist) {
    score += 50
  } else if (
    normTrackArtist.includes(normTargetArtist)
    || normTargetArtist.includes(normTrackArtist)
  ) {
    score += 35
  } else {
    // Handle kolaborasi seperti "Adrian Khalif & Juicy Luicy"
    const artistTokens = targetArtist
      .split(/[&,x/]|feat\.?|ft\.?/i)
      .map((part) => normalizeText(part))
      .filter((part) => part.length >= 2)

    const matchedCount = artistTokens.filter((part) =>
      normTrackArtist.includes(part),
    ).length

    if (matchedCount > 0) {
      score += 20 + matchedCount * 10
    }
  }

  // Penalti versi karaoke / cover / slowed kecuali judul target memang memuat kata tersebut
  for (const keyword of NON_ORIGINAL_KEYWORDS) {
    if (
      normTrackTitle.includes(keyword)
      && !normTargetTitle.includes(keyword)
    ) {
      score -= 45
    }
  }

  const lowerPreview = track.previewUrl.toLowerCase()
  if (lowerPreview.includes('audio-ssl.itunes.apple.com') && lowerPreview.endsWith('.m4a')) {
    score += 10
  } else if (lowerPreview.endsWith('.m4a')) {
    score += 5
  }

  return score
}

async function queryItunesCountry(
  term: string,
  country: 'ID' | 'US',
  signal?: AbortSignal,
): Promise<ITunesTrackResult[]> {
  const endpoint = `https://itunes.apple.com/search?term=${encodeURIComponent(term)}&entity=song&limit=10&country=${country}`
  const response = await fetch(endpoint, { signal })
  if (response.status === 429) {
    throw new ItunesRateLimitError()
  }
  if (!response.ok) {
    throw new Error(`iTunes HTTP ${response.status}`)
  }
  const data = (await response.json()) as ITunesSearchResponse
  return data.results ?? []
}

function pickBestTrack(
  tracks: ITunesTrackResult[],
  songTitle: string,
  artistName: string,
): ResolvedItunesPreview | null {
  let bestTrack: ITunesTrackResult | null = null
  let bestScore = -1

  for (const track of tracks) {
    const score = scoreCandidate(track, songTitle, artistName)
    if (score > bestScore) {
      bestScore = score
      bestTrack = track
    }
  }

  if (!bestTrack || !bestTrack.previewUrl || bestScore < 15) {
    return null
  }

  return {
    trackId: String(bestTrack.trackId ?? `${songTitle}-${artistName}`),
    previewAudioUrl: bestTrack.previewUrl,
    albumCoverUrl: upgradeArtworkUrl(
      bestTrack.artworkUrl100 || bestTrack.artworkUrl60,
    ),
  }
}

/**
 * Mengambil URL preview audio iTunes (.m4a) yang valid secara on-demand (hanya di client
 * saat user membuka kartu dummy atau menekan tombol Play) lalu menyimpannya di cache memori.
 */
export async function resolveItunesPreview(
  songTitle: string,
  artistName: string,
  options?: { signal?: AbortSignal; forceRefresh?: boolean },
): Promise<ResolvedItunesPreview | null> {
  if (!import.meta.client) return null

  const cleanTitle = songTitle.trim()
  const cleanArtist = artistName.trim()
  if (!cleanTitle || !cleanArtist) return null

  const cacheKey = makeCacheKey(cleanTitle, cleanArtist)

  if (!options?.forceRefresh) {
    const cached = resolvedPreviewCache.get(cacheKey)
    if (cached) return cached

    const existingPromise = inFlightRequests.get(cacheKey)
    if (existingPromise) return existingPromise
  }

  const term = `${cleanTitle} ${cleanArtist}`

  const requestPromise = (async (): Promise<ResolvedItunesPreview | null> => {
    try {
      const idResults = await queryItunesCountry(term, 'ID', options?.signal)
      const bestId = pickBestTrack(idResults, cleanTitle, cleanArtist)
      if (bestId) {
        resolvedPreviewCache.set(cacheKey, bestId)
        return bestId
      }

      // Fallback ke storefront US apabila storefront ID belum menyediakan previewUrl
      const usResults = await queryItunesCountry(term, 'US', options?.signal)
      const bestUs = pickBestTrack(usResults, cleanTitle, cleanArtist)
      if (bestUs) {
        resolvedPreviewCache.set(cacheKey, bestUs)
        return bestUs
      }

      return null
    } finally {
      if (inFlightRequests.get(cacheKey) === requestPromise) {
        inFlightRequests.delete(cacheKey)
      }
    }
  })()

  inFlightRequests.set(cacheKey, requestPromise)
  return requestPromise
}
