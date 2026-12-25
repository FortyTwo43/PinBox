/** 32-character unambiguous alphabet (omits 0, O, 1, I) -> 32^8 > 10^12 combinations */
const LINK_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
export const LINK_CODE_LENGTH = 8
export const LINK_CODE_TTL_MINUTES = 10

export function generateLinkCode(length = LINK_CODE_LENGTH): string {
  const bytes = new Uint8Array(length)
  crypto.getRandomValues(bytes)
  let result = ''
  for (let i = 0; i < length; i += 1) {
    result += LINK_CODE_ALPHABET[bytes[i] % LINK_CODE_ALPHABET.length]
  }
  return result
}

export function formatLinkCode(code: string): string {
  const clean = code.replace(/[^A-Z0-9]/gi, '').toUpperCase()
  if (clean.length === 8) {
    return `${clean.slice(0, 4)}-${clean.slice(4)}`
  }
  return clean
}

export function buildTelegramDeepLink(
  botUsername: string | undefined,
  code: string,
): string | null {
  const cleanBot = botUsername?.trim().replace(/^@/, '')
  const cleanCode = code.replace(/[^A-Z0-9]/gi, '').toUpperCase()
  if (!cleanBot || !cleanCode) return null
  return `https://t.me/${encodeURIComponent(cleanBot)}?start=${encodeURIComponent(cleanCode)}`
}
