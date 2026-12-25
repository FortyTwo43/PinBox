import type { BotCategory } from './types.ts'

export const KEYBOARD_ACTION_VIEW = '📋 Ver notas'
export const KEYBOARD_ACTION_CATEGORIES = '📂 Categorías'
export const KEYBOARD_CATEGORY_PREFIX = '📌 '

export interface ParsedCommand {
  name: string
  args: string
}

export interface ParsedHashtag {
  categoryQuery: string
  content: string
}

/**
 * Normalizes strings for accent-insensitive, case-insensitive category matching.
 * Example: "Datos Bancarios" -> "datos bancarios", "Ideas Rápidas" -> "ideas rapidas"
 */
export function normalizeLookup(value: string): string {
  return value
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
}

/**
 * Parses slash commands like:
 * - "/ver" -> { name: "ver", args: "" }
 * - "/ver bancos" -> { name: "ver", args: "bancos" }
 * - "/start@PinBoxBot ABC12345" -> { name: "start", args: "ABC12345" }
 */
export function parseSlashCommand(rawText: string | undefined): ParsedCommand | null {
  if (!rawText) return null
  const trimmed = rawText.trim()
  if (!trimmed.startsWith('/')) return null

  const match = /^\/([a-zA-Z0-9_]+)(?:@[a-zA-Z0-9_]+)?(?:\s+([\s\S]*))?$/.exec(trimmed)
  if (!match) return null

  return {
    name: match[1].toLowerCase(),
    args: (match[2] ?? '').trim(),
  }
}

/**
 * Parses hashtag category shortcuts at the start of text or image caption:
 * - "#bancos CLABE 1234" -> { categoryQuery: "bancos", content: "CLABE 1234" }
 * - "#bancos" (e.g. photo caption without extra text) -> { categoryQuery: "bancos", content: "" }
 * - "#datos_bancarios clave" -> { categoryQuery: "datos bancarios", content: "clave" }
 */
export function parseHashtagShortcut(rawText: string | undefined): ParsedHashtag | null {
  if (!rawText) return null
  const trimmed = rawText.trim()
  if (!trimmed.startsWith('#')) return null

  const match = /^#([^\s#]+)(?:\s+([\s\S]*))?$/.exec(trimmed)
  if (!match) return null

  const categoryQuery = match[1].replace(/[_-]+/g, ' ').trim()
  if (!categoryQuery) return null

  return {
    categoryQuery,
    content: (match[2] ?? '').trim(),
  }
}

/**
 * Parses persistent Reply Keyboard button taps.
 */
export function parseKeyboardButton(
  rawText: string | undefined,
): { kind: 'view' } | { kind: 'categories' } | { kind: 'use_category'; name: string } | null {
  if (!rawText) return null
  const trimmed = rawText.trim()

  if (trimmed === KEYBOARD_ACTION_VIEW) {
    return { kind: 'view' }
  }
  if (trimmed === KEYBOARD_ACTION_CATEGORIES) {
    return { kind: 'categories' }
  }
  if (trimmed.startsWith(KEYBOARD_CATEGORY_PREFIX)) {
    const name = trimmed.slice(KEYBOARD_CATEGORY_PREFIX.length).trim()
    if (name) {
      return { kind: 'use_category', name }
    }
  }
  return null
}

/**
 * Finds the best matching category by exact normalized name, compact slug, or unique prefix.
 */
export function findCategoryByQuery(
  categories: BotCategory[],
  query: string,
): BotCategory | null {
  const normalizedQuery = normalizeLookup(query)
  if (!normalizedQuery) return null

  const compactQuery = normalizedQuery.replace(/\s+/g, '')

  // 1. Exact normalized match
  const exact = categories.find((cat) => normalizeLookup(cat.name) === normalizedQuery)
  if (exact) return exact

  // 2. Exact match ignoring spaces (e.g. "#datosbancarios" matches "Datos Bancarios")
  const compactExact = categories.find(
    (cat) => normalizeLookup(cat.name).replace(/\s+/g, '') === compactQuery,
  )
  if (compactExact) return compactExact

  // 3. Unique prefix match (e.g. "#banc" matches "Bancos" if unambiguous)
  const prefixMatches = categories.filter((cat) => {
    const norm = normalizeLookup(cat.name)
    return norm.startsWith(normalizedQuery) || norm.replace(/\s+/g, '').startsWith(compactQuery)
  })
  if (prefixMatches.length === 1) return prefixMatches[0]

  return null
}

/**
 * Builds the persistent quick-select menu rows for a user's categories.
 */
export function buildPersistentMenu(categories: BotCategory[]): string[][] {
  const rows: string[][] = []
  const catButtons = categories.slice(0, 8).map((c) => `${KEYBOARD_CATEGORY_PREFIX}${c.name}`)

  for (let i = 0; i < catButtons.length; i += 2) {
    rows.push(catButtons.slice(i, i + 2))
  }

  rows.push([KEYBOARD_ACTION_VIEW, KEYBOARD_ACTION_CATEGORIES])
  return rows
}

/**
 * Parses encoded inline callback data like "use:cat-1" or "save:pend-1:cat-2".
 */
export function parseActionData(raw: string): { type: string; args: string[] } {
  const parts = raw.split(':')
  return {
    type: parts[0] ?? '',
    args: parts.slice(1),
  }
}
