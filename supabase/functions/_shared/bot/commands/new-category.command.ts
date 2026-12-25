import { buildPersistentMenu, normalizeLookup } from '../parsers.ts'
import type { OutgoingMessage } from '../types.ts'
import type { BotCommand, BotContext } from './command.interface.ts'

export class NewCategoryCommand implements BotCommand {
  readonly name = 'nueva'
  readonly aliases = ['new'] as const
  readonly description = 'Crea una categoría nueva y la deja activa'
  readonly usage = '/nueva <nombre>'
  readonly requiresLink = true

  async execute(ctx: BotContext, args: string): Promise<OutgoingMessage> {
    const conn = ctx.connection!
    const cleanName = args.trim().slice(0, 60)

    if (!cleanName) {
      return {
        text: 'Escribe el nombre de la categoría.\nEjemplo: /nueva Bancos',
      }
    }

    const existing = await ctx.repo.listCategories(conn.userId)
    const duplicate = existing.find((c) => normalizeLookup(c.name) === normalizeLookup(cleanName))
    if (duplicate) {
      await ctx.repo.setActiveCategory(conn.id, duplicate.id)
      return {
        text: `La categoría "${duplicate.name}" ya existía, así que la dejé activa para ti.`,
        persistentMenu: buildPersistentMenu(existing),
      }
    }

    const created = await ctx.repo.createCategory(conn.userId, cleanName)
    await ctx.repo.setActiveCategory(conn.id, created.id)
    const updatedCategories = [...existing, created]

    return {
      text: `✨ Categoría "${created.name}" creada y activada.\nYa puedes enviar notas o fotos aquí.`,
      persistentMenu: buildPersistentMenu(updatedCategories),
    }
  }
}
