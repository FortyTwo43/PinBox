import { describe, expect, it } from 'vitest'
import {
  buildTelegramDeepLink,
  formatLinkCode,
  generateLinkCode,
  LINK_CODE_LENGTH,
} from './botLink'

describe('botLink utils', () => {
  it('generates 8-char cryptographic codes without ambiguous characters', () => {
    const code = generateLinkCode()
    expect(code).toHaveLength(LINK_CODE_LENGTH)
    expect(code).toMatch(/^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{8}$/)
  })

  it('formats 8-char codes with a middle hyphen', () => {
    expect(formatLinkCode('k7m9p2xq')).toBe('K7M9-P2XQ')
    expect(formatLinkCode('K7M9-P2XQ')).toBe('K7M9-P2XQ')
  })

  it('builds a valid t.me deep link and strips leading @', () => {
    expect(buildTelegramDeepLink('@PinBoxBot', 'K7M9-P2XQ')).toBe(
      'https://t.me/PinBoxBot?start=K7M9P2XQ',
    )
    expect(buildTelegramDeepLink(undefined, 'K7M9P2XQ')).toBeNull()
  })
})
