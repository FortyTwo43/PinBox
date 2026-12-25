import type { BotConnection, BotRepository, IncomingEvent, OutgoingMessage } from '../types.ts'
import type { CommandRegistry } from './command.registry.ts'

export interface BotContext {
  event: IncomingEvent
  connection: BotConnection | null
  repo: BotRepository
  registry: CommandRegistry
}

/**
 * Command Pattern interface.
 * To add a new command in the future, create one file implementing BotCommand
 * and register it in commands/index.ts.
 */
export interface BotCommand {
  readonly name: string
  readonly aliases?: readonly string[]
  readonly description: string
  readonly usage: string
  readonly requiresLink: boolean
  execute(ctx: BotContext, args: string): Promise<OutgoingMessage>
}
