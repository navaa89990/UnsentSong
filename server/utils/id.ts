const URL_SAFE_ALPHANUMERIC =
  '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'

/**
 * Generate ID pendek unik yang aman untuk URL (nanoid-style alfanumerik)
 * menggunakan Web Crypto API tanpa dependency eksternal.
 */
export function generateShortId(length = 8): string {
  const alphabetLength = URL_SAFE_ALPHANUMERIC.length // 62
  const mask = 63 // 2^6 - 1 >= 62, pakai rejection sampling agar seragam
  let result = ''

  while (result.length < length) {
    const bytes = new Uint8Array(Math.ceil((length - result.length) * 1.5))
    crypto.getRandomValues(bytes)

    for (let i = 0; i < bytes.length && result.length < length; i++) {
      const value = bytes[i]! & mask
      if (value < alphabetLength) {
        result += URL_SAFE_ALPHANUMERIC[value]
      }
    }
  }

  return result
}
