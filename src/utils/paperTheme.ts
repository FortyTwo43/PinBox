export interface PaperPalette {
  paperBg: string
  adhesiveBg: string
  borderColor: string
  pinColor: string
  pinHighlight: string
  badgeBg: string
}

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n))
}

export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '').trim()
  const expanded =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean

  if (!/^[0-9a-fA-F]{6}$/.test(expanded)) {
    return { r: 59, g: 130, b: 246 } // fallback cobalt
  }

  return {
    r: parseInt(expanded.slice(0, 2), 16),
    g: parseInt(expanded.slice(2, 4), 16),
    b: parseInt(expanded.slice(4, 6), 16),
  }
}

function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (v: number) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`
}

function mixHex(baseHex: string, targetHex: string, ratio: number): string {
  const a = hexToRgb(baseHex)
  const b = hexToRgb(targetHex)
  const t = clamp(ratio, 0, 1)
  return rgbToHex(a.r + (b.r - a.r) * t, a.g + (b.g - a.g) * t, a.b + (b.b - a.b) * t)
}

/**
 * Convierte cualquier color hex de categoría en una paleta real de papel teñido
 * estilo nota adhesiva con contraste garantizado para tinta oscura (#1C1917).
 */
export function getPaperPalette(categoryHex: string): PaperPalette {
  const warmPaperBase = '#FFFDF5'

  return {
    paperBg: mixHex(warmPaperBase, categoryHex, 0.22),
    adhesiveBg: mixHex(warmPaperBase, categoryHex, 0.34),
    borderColor: mixHex(warmPaperBase, categoryHex, 0.42),
    pinColor: mixHex(categoryHex, '#1C1917', 0.14),
    pinHighlight: mixHex(categoryHex, '#FFFFFF', 0.55),
    badgeBg: mixHex(warmPaperBase, categoryHex, 0.3),
  }
}

const TILT_STEPS = [-1.45, 0.85, -0.65, 1.25, -1.05, 0.55, -0.85, 1.1]

/**
 * Devuelve una inclinación orgánica determinista (en grados) a partir del id,
 * para que las notas se sientan clavadas a mano sin saltar entre renders.
 */
export function getNoteTiltDeg(seed: string): number {
  let hash = 0
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) | 0
  }
  const index = Math.abs(hash) % TILT_STEPS.length
  return TILT_STEPS[index]
}
