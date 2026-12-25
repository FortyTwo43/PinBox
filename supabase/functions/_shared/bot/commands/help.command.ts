import type { OutgoingMessage } from '../types.ts'
import type { BotCommand, BotContext } from './command.interface.ts'

export class HelpCommand implements BotCommand {
  readonly name = 'ayuda'
  readonly aliases = ['help'] as const
  readonly description = 'Muestra los comandos y atajos disponibles'
  readonly usage = '/ayuda'
  readonly requiresLink = false

  async execute(ctx: BotContext): Promise<OutgoingMessage> {
    const commandLines = ctx.registry
      .list()
      .map((cmd) => `• ${cmd.usage} — ${cmd.description}`)
      .join('\n')

    return {
      text:
        '📖 Comandos de PinBox\n\n' +
        `${commandLines}\n\n` +
        '⚡ Atajos rápidos:\n' +
        '• #categoria tu texto — guarda puntual sin cambiar la categoría activa\n' +
        '• Foto con pie #categoria — guarda la imagen directo en esa categoría\n' +
        '• Botones inferiores — toca una categoría para activarla en 1 toque',
    }
  }
}
