import { buildPersistentMenu, findCategoryByQuery } from '../parsers.ts'
import type { OutgoingMessage } from '../types.ts'
import type { BotCommand, BotContext } from './command.interface.ts'
import { buildCategoryInlineRows } from './helpers.ts'

export class UseCommand implements BotCommand {
  readonly name = 'usar'
  readonly aliases = ['use'] as const
  readonly description = 'Fija tu categoría activa para los siguientes mensajes'
  readonly usage = '/usar [categoria]'
  readonly requiresLink = true

  async execute(ctx: BotContext, args: string): Promise<OutgoingMessage> {
    const conn = ctx.connection!
    const categories = await ctx.repo.listCategories(conn.userId)

    if (categories.length === 0) {
      return {
        text: 'Aún no tienes categorías. Crea una con /nueva <nombre>.',
      }
    }

    if (!args.trim()) {
      return {
        text: 'Elige cuál categoría quieres dejar activa:',
        inlineActions: buildCategoryInlineRows(categories, 'use', conn.activeCategoryId),
      }
    }

    const match = findCategoryByQuery(categories, args)
    if (!match) {
      return {
        text: `No encontré la categoría "${args.trim()}". Elige una de tus categorías:`,
        inlineActions: buildCategoryInlineRows(categories, 'use', conn.activeCategoryId),
      }
    }

    await ctx.repo.setActiveCategory(conn.id, match.id)
    return {
      text: `📌 Categoría activa cambiada a: ${match.name}\n\nTodo lo que envíes ahora se guardará ahí.`,
      persistentMenu: buildPersistentMenu(categories),
    }
  }
}
