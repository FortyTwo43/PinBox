import { findCategoryByQuery } from '../parsers.ts'
import type { OutgoingMessage } from '../types.ts'
import type { BotCommand, BotContext } from './command.interface.ts'
import { buildCategoryInlineRows, buildCategoryViewMessage } from './helpers.ts'

export class ViewCommand implements BotCommand {
  readonly name = 'ver'
  readonly aliases = ['list', 'ls'] as const
  readonly description = 'Muestra las notas de tu categoría activa o una específica'
  readonly usage = '/ver [categoria]'
  readonly requiresLink = true

  async execute(ctx: BotContext, args: string): Promise<OutgoingMessage> {
    const conn = ctx.connection!
    const categories = await ctx.repo.listCategories(conn.userId)

    if (categories.length === 0) {
      return { text: 'No tienes categorías todavía. Crea una con /nueva <nombre>.' }
    }

    let target = args.trim()
      ? findCategoryByQuery(categories, args)
      : categories.find((c) => c.id === conn.activeCategoryId) ?? null

    if (!target) {
      return {
        text: args.trim()
          ? `No encontré "${args.trim()}". ¿De cuál categoría quieres ver las notas?`
          : 'Elige una categoría para ver sus notas:',
        inlineActions: buildCategoryInlineRows(categories, 'view', conn.activeCategoryId),
      }
    }

    return buildCategoryViewMessage({
      repo: ctx.repo,
      connectionId: conn.id,
      userId: conn.userId,
      category: target,
      categories,
      offset: 0,
    })
  }
}
