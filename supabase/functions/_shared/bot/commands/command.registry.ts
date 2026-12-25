import type { BotCommand } from './command.interface.ts'

/**
 * Central registry for BotCommands.
 * Supports primary command names, aliases, and dynamic /ayuda generation.
 */
export class CommandRegistry {
  private readonly commands: BotCommand[] = []
  private readonly lookup = new Map<string, BotCommand>()

  register(command: BotCommand): this {
    const primary = command.name.toLowerCase()
    if (this.lookup.has(primary)) {
      throw new Error(`Duplicate bot command registered: ${primary}`)
    }

    this.commands.push(command)
    this.lookup.set(primary, command)

    for (const alias of command.aliases ?? []) {
      const normalized = alias.toLowerCase()
      if (this.lookup.has(normalized)) {
        throw new Error(`Duplicate bot command alias registered: ${normalized}`)
      }
      this.lookup.set(normalized, command)
    }

    return this
  }

  registerAll(commands: readonly BotCommand[]): this {
    for (const command of commands) {
      this.register(command)
    }
    return this
  }

  resolve(name: string): BotCommand | undefined {
    return this.lookup.get(name.toLowerCase())
  }

  list(): readonly BotCommand[] {
    return this.commands
  }
}
