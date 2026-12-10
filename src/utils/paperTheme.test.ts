import { describe, expect, it } from 'vitest'
import { getNoteTiltDeg, getPaperPalette, hexToRgb } from './paperTheme'

describe('getPaperPalette', () => {
  it('generates readable light-dyed paper tones from any valid category hex', () => {
    const palette = getPaperPalette('#3b82f6')
    const paperRgb = hexToRgb(palette.paperBg)
    // Lightness should stay high so dark charcoal ink always passes WCAG AAA
    const avgLuminance = (paperRgb.r + paperRgb.g + paperRgb.b) / 3
    expect(avgLuminance).toBeGreaterThan(200)
    expect(palette.paperBg).not.toBe(palette.adhesiveBg)
    expect(palette.pinColor).toMatch(/^#[0-9a-f]{6}$/i)
  })

  it('handles malformed hex values safely without crashing', () => {
    const fallback = getPaperPalette('not-a-color')
    expect(fallback.paperBg).toMatch(/^#[0-9a-f]{6}$/i)
  })
})

describe('getNoteTiltDeg', () => {
  it('returns a deterministic subtle organic tilt within [-2, 2] degrees', () => {
    const first = getNoteTiltDeg('cat-general-1')
    const second = getNoteTiltDeg('cat-general-1')
    expect(first).toBe(second)
    expect(Math.abs(first)).toBeLessThanOrEqual(2)
    expect(first).not.toBe(0)
  })
})
