import type { OutgoingMessage } from '../types.ts'
import type { BotCommand, BotContext } from './command.interface.ts'

export class UnlinkCommand implements BotCommand {
  readonly name = 'desvincular'
  readonly aliases = ['unlink'] as const
  readonly description = 'Desconecta este chat de tu cuenta de PinBox'
  readonly usage = '/desvincular'
  readonly requiresLink = true

  async execute(ctx: BotContext): Promise<OutgoingMessage> {
    await ctx.repo.deleteConnection(ctx.connection!.id)
    return {
      text: '🔓 Chat desvinculado de PinBox. Cuando quieras volver a conectarlo, genera un nuevo código en la web.',
    }
  }
}
