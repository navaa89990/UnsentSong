/**
 * Daftar kata kasar / SARA / bullying (Bahasa Indonesia & Inggris).
 * Pencocokan menggunakan batas kata (word boundary) + normalisasi leetspeak
 * agar meminimalkan false positive pada pesan romantis/normal.
 */
const BLOCKED_WORDS: readonly string[] = [
  // Bahasa Indonesia
  'anjing',
  'anjg',
  'ajg',
  'bangsat',
  'bgst',
  'bajingan',
  'kontol',
  'kntl',
  'memek',
  'mmk',
  'ngentot',
  'ngentod',
  'entot',
  'ngewe',
  'pepek',
  'jembut',
  'perek',
  'lonte',
  'pelacur',
  'jablay',
  'bencong',
  'banci',
  'tolol',
  'goblok',
  'gblk',
  'goblog',
  'bego',
  'idiot',
  'pantek',
  'panteq',
  'pukimak',
  'cukimai',
  'jancok',
  'jancuk',
  'dancok',
  'dancuk',
  'asu',
  'tai',
  'taik',
  'brengsek',
  'keparat',
  'biadab',
  'sundal',
  'kimak',
  'bacot',
  'bacod',
  'bokep',
  'colmek',
  'coli',
  'toket',
  'tetek',
  'titit',
  'itil',
  'sange',
  'bundir',
  'mampus',

  // Bahasa Inggris
  'fuck',
  'fucker',
  'fucking',
  'fucked',
  'motherfucker',
  'shit',
  'bullshit',
  'bitch',
  'bastard',
  'asshole',
  'dick',
  'dickhead',
  'cock',
  'pussy',
  'cunt',
  'whore',
  'slut',
  'faggot',
  'fag',
  'nigger',
  'nigga',
  'retard',
  'retarded',
  'kys',
  'rape',
  'rapist',
  'porn',
  'stfu',
]

const BLOCKED_PHRASES: readonly string[] = [
  'bunuh diri',
  'mati aja',
  'kill yourself',
  'go die',
]

const BLOCKED_WORD_SET = new Set(BLOCKED_WORDS)

const LEET_CHAR_MAP: Record<string, string> = {
  '0': 'o',
  '1': 'i',
  '3': 'e',
  '4': 'a',
  '5': 's',
  '7': 't',
  '@': 'a',
  '$': 's',
}

function normalizeText(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f\u200B-\u200D\uFEFF]/g, '')
    .replace(/[013457@$]/g, (char) => LEET_CHAR_MAP[char] ?? char)
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function collapseExcessRepeats(text: string): string {
  return text.replace(/(.)\1{2,}/g, '$1')
}

function collapseAllRepeats(text: string): string {
  return text.replace(/(.)\1+/g, '$1')
}

const BLOCKED_DEDUP_SET = new Set(
  BLOCKED_WORDS.filter((word) => word.length >= 4).map(collapseAllRepeats),
)

export function containsProfanity(text: string): boolean {
  if (!text || !text.trim()) return false

  const normalized = normalizeText(text)
  if (!normalized) return false

  const collapsed = collapseExcessRepeats(normalized)

  // Cek frasa terlarang (misal ajakan menyakiti diri)
  for (const phrase of BLOCKED_PHRASES) {
    if (normalized.includes(phrase) || collapsed.includes(phrase)) {
      return true
    }
  }

  // Cek per kata agar tidak memicu false positive pada substring kata biasa
  const tokens = normalized.split(' ')
  for (const token of tokens) {
    if (!token) continue
    if (BLOCKED_WORD_SET.has(token)) return true

    const collapsedToken = collapseExcessRepeats(token)
    if (BLOCKED_WORD_SET.has(collapsedToken)) return true

    const dedupToken = collapseAllRepeats(token)
    if (dedupToken.length >= 4 && BLOCKED_DEDUP_SET.has(dedupToken)) {
      return true
    }
  }

  return false
}

export function hasProfanityInFields(
  fields: Array<string | null | undefined>,
): boolean {
  return fields.some((field) => (field ? containsProfanity(field) : false))
}
