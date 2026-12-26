import { describe, expect, it } from 'vitest'
import { CommandRegistry } from '../../../supabase/functions/_shared/bot/commands/command.registry.ts'
import { createDefaultCommandRegistry } from '../../../supabase/functions/_shared/bot/commands/index.ts'
import type { BotCommand } from '../../../supabase/functions/_shared/bot/commands/command.interface.ts'

describe('CommandRegistry', () => {
  it('resolves default commands by primary name and aliases', () => {
    const registry = createDefaultCommandRegistry()
    expect(registry.resolve('vincular')?.name).toBe('vincular')
    expect(registry.resolve('link')?.name).toBe('vincular')
    expect(registry.resolve('ver')?.name).toBe('ver')
    expect(registry.resolve('ls')?.name).toBe('ver')
    expect(registry.resolve('mas')?.name).toBe('mas')
    expect(registry.resolve('more')?.name).toBe('mas')
    expect(registry.resolve('siguiente')?.name).toBe('mas')
    expect(registry.resolve('next')?.name).toBe('mas')
    expect(registry.resolve('ayuda')?.name).toBe('ayuda')
    expect(registry.resolve('help')?.name).toBe('ayuda')
  })

  it('allows registering custom commands easily and rejects duplicates', () => {
    const registry = new CommandRegistry()
    const pingCmd: BotCommand = {
      name: 'ping',
      aliases: ['p'],
      description: 'Test ping',
      usage: '/ping',
      requiresLink: false,
      execute: async () => ({ text: 'pong' }),
    }

    registry.register(pingCmd)
    expect(registry.resolve('ping')).toBe(pingCmd)
    expect(registry.resolve('P')).toBe(pingCmd)
    expect(() => registry.register(pingCmd)).toThrow(/Duplicate/)
  })
})
