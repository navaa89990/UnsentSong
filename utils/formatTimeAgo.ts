const MONTHS_ID = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
] as const

/**
 * Mengonversi timestamp UTC dari Cloudflare D1 / SQLite ("YYYY-MM-DD HH:MM:SS")
 * atau ISO string ke teks waktu relatif berbahasa Indonesia.
 */
export function formatTimeAgo(rawDate?: string | null): string {
  if (!rawDate) return 'Baru saja'

  const normalized = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(rawDate.trim())
    ? `${rawDate.trim().replace(' ', 'T')}Z`
    : rawDate.trim()

  const date = new Date(normalized)
  if (Number.isNaN(date.getTime())) return 'Baru saja'

  const diffSeconds = Math.floor((Date.now() - date.getTime()) / 1000)

  if (diffSeconds < 60) return 'Baru saja'

  const diffMinutes = Math.floor(diffSeconds / 60)
  if (diffMinutes < 60) return `${diffMinutes} menit lalu`

  const diffHours = Math.floor(diffMinutes / 60)
  if (diffHours < 24) return `${diffHours} jam lalu`

  const diffDays = Math.floor(diffHours / 24)
  if (diffDays < 7) return `${diffDays} hari lalu`

  const day = date.getDate()
  const month = MONTHS_ID[date.getMonth()] ?? ''
  const year = date.getFullYear()
  return `${day} ${month} ${year}`
}
