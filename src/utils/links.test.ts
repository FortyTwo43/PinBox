import { describe, expect, it } from 'vitest'
import { extractFirstHttpUrl } from './links'

describe('extractFirstHttpUrl', () => {
  it('returns the URL when content is a pure https link', () => {
    expect(extractFirstHttpUrl('https://supabase.com/docs')).toBe('https://supabase.com/docs')
  })

  it('extracts an embedded http/https URL from surrounding text', () => {
    expect(
      extractFirstHttpUrl('Revisar cuenta en https://banco.ejemplo.com/acceso clave 123'),
    ).toBe('https://banco.ejemplo.com/acceso')
  })

  it('strips trailing punctuation from an embedded URL', () => {
    expect(extractFirstHttpUrl('Mira esto: https://example.com/guia.')).toBe(
      'https://example.com/guia',
    )
    expect(extractFirstHttpUrl('(https://example.com/a?x=1&y=2), listo')).toBe(
      'https://example.com/a?x=1&y=2',
    )
  })

  it('returns null for plain text or non-http protocols', () => {
    expect(extractFirstHttpUrl('CLABE 012180001234567890')).toBeNull()
    expect(extractFirstHttpUrl('javascript:alert(1)')).toBeNull()
    expect(extractFirstHttpUrl('   ')).toBeNull()
  })
})
