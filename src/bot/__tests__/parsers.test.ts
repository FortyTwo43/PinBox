import { describe, expect, it } from 'vitest'
import {
  findCategoryByQuery,
  KEYBOARD_ACTION_CATEGORIES,
  KEYBOARD_ACTION_VIEW,
  parseHashtagShortcut,
  parseKeyboardButton,
  parseSlashCommand,
} from '../../../supabase/functions/_shared/bot/parsers.ts'
import type { BotCategory } from '../../../supabase/functions/_shared/bot/types.ts'

const categories: BotCategory[] = [
  { id: 'c1', userId: 'u1', name: 'General', color: '#eab308', createdAt: '2026-12-01T00:00:00Z' },
  {
    id: 'c2',
    userId: 'u1',
    name: 'Datos Bancarios',
    color: '#d95d39',
    createdAt: '2026-12-02T00:00:00Z',
  },
  {
    id: 'c3',
    userId: 'u1',
    name: 'Ideas Rápidas',
    color: '#3b82f6',
    createdAt: '2026-12-03T00:00:00Z',
  },
]

describe('bot parsers', () => {
  it('parses slash commands with optional @BotName and arguments', () => {
    expect(parseSlashCommand('/ver')).toEqual({ name: 'ver', args: '' })
    expect(parseSlashCommand('/ver bancos')).toEqual({ name: 'ver', args: 'bancos' })
    expect(parseSlashCommand('/start@PinBoxBot K7M9P2XQ')).toEqual({
      name: 'start',
      args: 'K7M9P2XQ',
    })
    expect(parseSlashCommand('hola mundo')).toBeNull()
  })

  it('parses #categoria shortcuts with text or empty caption for photos', () => {
    expect(parseHashtagShortcut('#bancos CLABE 1234')).toEqual({
      categoryQuery: 'bancos',
      content: 'CLABE 1234',
    })
    expect(parseHashtagShortcut('#bancos')).toEqual({
      categoryQuery: 'bancos',
      content: '',
    })
    expect(parseHashtagShortcut('#datos_bancarios cuenta principal')).toEqual({
      categoryQuery: 'datos bancarios',
      content: 'cuenta principal',
    })
    expect(parseHashtagShortcut('sin hashtag')).toBeNull()
  })

  it('parses persistent reply keyboard taps', () => {
    expect(parseKeyboardButton(KEYBOARD_ACTION_VIEW)).toEqual({ kind: 'view' })
    expect(parseKeyboardButton(KEYBOARD_ACTION_CATEGORIES)).toEqual({ kind: 'categories' })
    expect(parseKeyboardButton('📌 Datos Bancarios')).toEqual({
      kind: 'use_category',
      name: 'Datos Bancarios',
    })
    expect(parseKeyboardButton('nota normal')).toBeNull()
  })

  it('matches categories ignoring accents, case, spaces, or unique prefixes', () => {
    expect(findCategoryByQuery(categories, 'ideas rapidas')?.id).toBe('c3')
    expect(findCategoryByQuery(categories, 'datosbancarios')?.id).toBe('c2')
    expect(findCategoryByQuery(categories, 'gen')?.id).toBe('c1')
    expect(findCategoryByQuery(categories, 'inexistente')).toBeNull()
  })
})
