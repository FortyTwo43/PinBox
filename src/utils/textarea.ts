export const DEFAULT_MAX_TEXTAREA_ROWS = 8

/**
 * Normalizes clipboard line endings (CRLF / CR -> LF) and trims outer whitespace
 * while preserving all internal line breaks and blank paragraph lines.
 */
export function normalizeMultilineNote(raw: string): string {
  return raw.replace(/\r\n?/g, '\n').trim()
}

/**
 * Returns the first non-empty line of a multiline note for compact single-line previews.
 */
export function getFirstPreviewLine(raw: string): string {
  const normalized = normalizeMultilineNote(raw)
  if (!normalized) return ''
  const firstNonEmpty = normalized.split('\n').find((line) => line.trim().length > 0)
  return (firstNonEmpty ?? normalized).trim()
}

export interface AutoGrowMetrics {
  scrollHeight: number
  lineHeight: number
  verticalPadding: number
  verticalBorder?: number
  maxRows?: number
}

export interface AutoGrowResult {
  height: number
  overflowY: 'hidden' | 'auto'
}

/**
 * Computes the target CSS border-box height and vertical overflow for an auto-growing textarea.
 * Grows cleanly from 1 line up to `maxRows` (default 8), then caps height and enables scrolling.
 */
export function computeAutoGrowHeight(metrics: AutoGrowMetrics): AutoGrowResult {
  const maxRows = Math.max(1, Math.floor(metrics.maxRows ?? DEFAULT_MAX_TEXTAREA_ROWS))
  const lineHeight = metrics.lineHeight > 0 ? metrics.lineHeight : 20
  const verticalPadding = Math.max(0, metrics.verticalPadding)
  const verticalBorder = Math.max(0, metrics.verticalBorder ?? 0)

  const minContentHeight = lineHeight + verticalPadding
  const maxContentHeight = lineHeight * maxRows + verticalPadding

  if (metrics.scrollHeight > maxContentHeight + 1) {
    return {
      height: Math.ceil(maxContentHeight + verticalBorder),
      overflowY: 'auto',
    }
  }

  return {
    height: Math.ceil(Math.max(minContentHeight, metrics.scrollHeight) + verticalBorder),
    overflowY: 'hidden',
  }
}
