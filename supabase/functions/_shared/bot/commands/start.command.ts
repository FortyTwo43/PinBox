import { buildPersistentMenu } from '../parsers.ts'
import type { OutgoingMessage } from '../types.ts'
import type { BotCommand, BotContext } from './command.interface.ts'
import { UNLINKED_HELP_MESSAGE } from './helpers.ts'
import { LinkCommand } from './link.command.ts'

export class StartCommand implements BotCommand {
  readonly name = 'start'
  readonly description = 'Inicia el bot o vincula con código directo'
  readonly usage = '/start [codigo]'
  readonly requiresLink = false

  private readonly linkCommand = new LinkCommand()

  async execute(ctx: BotContext, args: string): Promise<OutgoingMessage> {
    if (args.trim().length > 0) {
      return this.linkCommand.execute(ctx, args)
    }

    if (!ctx.connection) {
      return {
        text: `👋 ¡Hola! Soy el bot de PinBox.\n\n${UNLINKED_HELP_MESSAGE}`,
      }
    }

    const categories = await ctx.repo.listCategories(ctx.connection.userId)
    const active = categories.find((c) => c.id === ctx.connection?.activeCategoryId)

    return {
      text:
        '👋 ¡Tu chat ya está conectado a PinBox!\n' +
        (active
          ? `📌 Categoría activa: ${active.name}\n\n`
          : '📌 Aún no tienes categoría activa. Elige una abajo:\n\n') +
        'Envía cualquier texto o foto, usa #categoria <texto>, o escribe /ayuda para ver todos los comandos.',
      persistentMenu: buildPersistentMenu(categories),
    }
  }
}
