import { describe, expect, it } from 'vitest'
import {
  computeAutoGrowHeight,
  getFirstPreviewLine,
  normalizeMultilineNote,
} from './textarea'

describe('textarea multiline utilities', () => {
  it('preserves internal line breaks and blank paragraphs while normalizing CRLF', () => {
    const pasted =
      '  Control de suscripciones mensuales: Registra servicios.\r\n\r\nLista de compras sincronizada: Una sola lista compartida.\r\n  '

    expect(normalizeMultilineNote(pasted)).toBe(
      'Control de suscripciones mensuales: Registra servicios.\n\nLista de compras sincronizada: Una sola lista compartida.',
    )
  })

  it('extracts the first non-empty line for compact card previews', () => {
    const note = '\n  Control de suscripciones mensuales\n\nSegundo párrafo'
    expect(getFirstPreviewLine(note)).toBe('Control de suscripciones mensuales')
    expect(getFirstPreviewLine('   \n\n  ')).toBe('')
  })

  it('grows cleanly up to 8 lines without scrollbar and enables scroll beyond 8 lines', () => {
    // 1 line (20px lineHeight + 16px vertical padding = 36px)
    expect(
      computeAutoGrowHeight({
        scrollHeight: 36,
        lineHeight: 20,
        verticalPadding: 16,
        maxRows: 8,
      }),
    ).toEqual({ height: 36, overflowY: 'hidden' })

    // 5 lines (100px + 16px = 116px)
    expect(
      computeAutoGrowHeight({
        scrollHeight: 116,
        lineHeight: 20,
        verticalPadding: 16,
        maxRows: 8,
      }),
    ).toEqual({ height: 116, overflowY: 'hidden' })

    // Exactly 8 lines (160px + 16px = 176px) + 2px border
    expect(
      computeAutoGrowHeight({
        scrollHeight: 176,
        lineHeight: 20,
        verticalPadding: 16,
        verticalBorder: 2,
        maxRows: 8,
      }),
    ).toEqual({ height: 178, overflowY: 'hidden' })

    // 12 lines (240px + 16px = 256px) -> caps at 8 lines (176 + 2 = 178px) with scroll
    expect(
      computeAutoGrowHeight({
        scrollHeight: 256,
        lineHeight: 20,
        verticalPadding: 16,
        verticalBorder: 2,
        maxRows: 8,
      }),
    ).toEqual({ height: 178, overflowY: 'auto' })
  })
})
