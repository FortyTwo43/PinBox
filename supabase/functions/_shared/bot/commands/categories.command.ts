import { buildPersistentMenu } from '../parsers.ts'
import type { OutgoingMessage } from '../types.ts'
import type { BotCommand, BotContext } from './command.interface.ts'
import { buildCategoryInlineRows } from './helpers.ts'

export class CategoriesCommand implements BotCommand {
  readonly name = 'cats'
  readonly aliases = ['categorias'] as const
  readonly description = 'Lista tus categorías para activar o consultar'
  readonly usage = '/cats'
  readonly requiresLink = true

  async execute(ctx: BotContext): Promise<OutgoingMessage> {
    const conn = ctx.connection!
    const categories = await ctx.repo.listCategories(conn.userId)

    if (categories.length === 0) {
      return {
        text: 'Todavía no tienes categorías. Crea una con /nueva <nombre>.',
      }
    }

    const active = categories.find((c) => c.id === conn.activeCategoryId)

    return {
      text:
        '📂 Tus categorías en PinBox\n' +
        (active ? `📌 Activa ahora: ${active.name}\n\n` : '\n') +
        'Toca una categoría para activarla:',
      inlineActions: buildCategoryInlineRows(categories, 'use', conn.activeCategoryId),
      persistentMenu: buildPersistentMenu(categories),
    }
  }
}
