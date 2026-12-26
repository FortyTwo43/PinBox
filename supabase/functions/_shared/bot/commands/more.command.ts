import { findCategoryByQuery } from '../parsers.ts'
import type { OutgoingMessage } from '../types.ts'
import type { BotCommand, BotContext } from './command.interface.ts'
import {
  buildCategoryInlineRows,
  buildCategoryViewMessage,
  VIEW_PAGE_SIZE,
} from './helpers.ts'

function parseMoreArgs(rawArgs: string): { categoryQuery: string; pageNumber: number | null } {
  const trimmed = rawArgs.trim()
  if (!trimmed) {
    return { categoryQuery: '', pageNumber: null }
  }

  // "/mas 3" -> page 3 of current category
  if (/^\d+$/.test(trimmed)) {
    const parsed = Number.parseInt(trimmed, 10)
    return { categoryQuery: '', pageNumber: parsed > 0 ? parsed : 1 }
  }

  // "/mas bancos 2" -> page 2 of "bancos"
  const trailingPage = /^(.*?)\s+(\d+)$/.exec(trimmed)
  if (trailingPage) {
    const parsed = Number.parseInt(trailingPage[2], 10)
    return {
      categoryQuery: trailingPage[1].trim(),
      pageNumber: parsed > 0 ? parsed : 1,
    }
  }

  // "/mas bancos" -> next page of "bancos"
  return { categoryQuery: trimmed, pageNumber: null }
}

export class MoreCommand implements BotCommand {
  readonly name = 'mas'
  readonly aliases = ['more', 'siguiente', 'next'] as const
  readonly description = 'Muestra las siguientes 5 notas de la categoría consultada'
  readonly usage = '/mas [categoria] [pagina]'
  readonly requiresLink = true

  async execute(ctx: BotContext, args: string): Promise<OutgoingMessage> {
    const conn = ctx.connection!
    const categories = await ctx.repo.listCategories(conn.userId)

    if (categories.length === 0) {
      return { text: 'No tienes categorías todavía. Crea una con /nueva <nombre>.' }
    }

    const { categoryQuery, pageNumber } = parseMoreArgs(args)

    let target = categoryQuery
      ? findCategoryByQuery(categories, categoryQuery)
      : categories.find((c) => c.id === conn.lastViewedCategoryId) ??
        categories.find((c) => c.id === conn.activeCategoryId) ??
        null

    if (!target) {
      return {
        text: categoryQuery
          ? `No encontré "${categoryQuery}". ¿De cuál categoría quieres ver más notas?`
          : 'Elige una categoría para ver sus notas:',
        inlineActions: buildCategoryInlineRows(categories, 'view', conn.activeCategoryId),
      }
    }

    let offset: number
    if (pageNumber !== null) {
      offset = (pageNumber - 1) * VIEW_PAGE_SIZE
    } else if (conn.lastViewedCategoryId === target.id && (conn.lastViewedOffset ?? 0) > 0) {
      offset = conn.lastViewedOffset ?? VIEW_PAGE_SIZE
    } else {
      offset = VIEW_PAGE_SIZE
    }

    return buildCategoryViewMessage({
      repo: ctx.repo,
      connectionId: conn.id,
      userId: conn.userId,
      category: target,
      categories,
      offset,
    })
  }
}
