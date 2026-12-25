import { buildPersistentMenu } from '../parsers.ts'
import type { OutgoingMessage } from '../types.ts'
import type { BotCommand, BotContext } from './command.interface.ts'

export class LinkCommand implements BotCommand {
  readonly name = 'vincular'
  readonly aliases = ['link'] as const
  readonly description = 'Vincula este chat con tu cuenta de PinBox'
  readonly usage = '/vincular <codigo>'
  readonly requiresLink = false

  async execute(ctx: BotContext, args: string): Promise<OutgoingMessage> {
    const cleanCode = args.replace(/[^a-zA-Z0-9]/g, '').toUpperCase()
    if (!cleanCode) {
      return {
        text: 'Escribe el código que generaste en PinBox web.\nEjemplo: /vincular K7M9P2XQ',
      }
    }

    const result = await ctx.repo.consumeLinkCode({
      code: cleanCode,
      provider: ctx.event.provider,
      externalChatId: ctx.event.externalChatId,
      externalUsername: ctx.event.externalUsername,
    })

    if (result.status === 'invalid') {
      return {
        text: '❌ Ese código no existe. Genera uno nuevo desde PinBox web.',
      }
    }
    if (result.status === 'expired') {
      return {
        text: '⏳ Ese código expiró (dura 10 minutos). Genera uno nuevo desde PinBox web.',
      }
    }
    if (result.status === 'used') {
      return {
        text: '⚠️ Ese código ya fue utilizado. Genera uno nuevo desde PinBox web.',
      }
    }
    if (result.status === 'already_linked_elsewhere') {
      return {
        text: '⚠️ Este chat ya está vinculado a otra cuenta de PinBox. Envía /desvincular primero si deseas cambiar de cuenta.',
      }
    }

    const connection = result.connection!
    const categories = await ctx.repo.listCategories(connection.userId)
    let activeCategory = categories.find((c) => c.id === connection.activeCategoryId) ?? categories[0]

    if (activeCategory && connection.activeCategoryId !== activeCategory.id) {
      await ctx.repo.setActiveCategory(connection.id, activeCategory.id)
    }

    return {
      text:
        '✅ ¡Cuenta vinculada con éxito!\n' +
        (activeCategory
          ? `📌 Categoría activa: ${activeCategory.name}\n\n`
          : '\n') +
        'Todo texto o imagen que envíes se guardará directo en tu pizarrón en tiempo real.\n' +
        'Usa los botones de abajo, #categoria <texto> o /ayuda.',
      persistentMenu: buildPersistentMenu(categories),
    }
  }
}
