const HTTP_URL_REGEX = /https?:\/\/[^\s<>"{}|\\^`[\]()]+/i
const TRAILING_PUNCTUATION_REGEX = /[.,;:!?)]+$/

export function extractFirstHttpUrl(content: string): string | null {
  const match = content.match(HTTP_URL_REGEX)
  if (!match) return null

  const cleaned = match[0].replace(TRAILING_PUNCTUATION_REGEX, '')
  try {
    const parsed = new URL(cleaned)
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return cleaned
    }
    return null
  } catch {
    return null
  }
}
