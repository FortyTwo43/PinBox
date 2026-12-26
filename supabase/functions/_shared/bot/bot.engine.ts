import type { MessagingAdapter } from './adapters/messaging-adapter.ts'
import type { BotContext } from './commands/command.interface.ts'
import type { CommandRegistry } from './commands/command.registry.ts'
import { createDefaultCommandRegistry } from './commands/index.ts'
import {
  buildCategoryInlineRows,
  buildCategoryViewMessage,
  UNLINKED_HELP_MESSAGE,
} from './commands/helpers.ts'
import {
  buildPersistentMenu,
  findCategoryByQuery,
  parseHashtagShortcut,
  parseKeyboardButton,
  parseSlashCommand,
} from './parsers.ts'
import type {
  ActionButton,
  BotConnection,
  BotRepository,
  IncomingEvent,
  OutgoingMessage,
} from './types.ts'

const MAX_IMAGE_BYTES = 5 * 1024 * 1024

interface PipelineStage {
  readonly name: string
  tryHandle(ctx: EngineStageContext): Promise<OutgoingMessage | null>
}

interface EngineStageContext extends BotContext {
  adapter: MessagingAdapter
}

async function resolveImageUpload(
  event: IncomingEvent,
  userId: string,
  adapter: MessagingAdapter,
  repo: BotRepository,
): Promise<{ imagePath: string | null; error: string | null }> {
  if (event.kind !== 'image' || !event.media) {
    return { imagePath: null, error: null }
  }

  if (event.media.fileSize && event.media.fileSize > MAX_IMAGE_BYTES) {
    return { imagePath: null, error: 'La imagen supera el límite de 5 MB.' }
  }

  const downloaded = await adapter.downloadMedia(event.media.fileId)
  if (downloaded.bytes.byteLength === 0) {
    return { imagePath: null, error: 'El archivo de imagen está vacío.' }
  }
  if (downloaded.bytes.byteLength > MAX_IMAGE_BYTES) {
    return { imagePath: null, error: 'La imagen supera el límite de 5 MB.' }
  }

  const uploaded = await repo.uploadImage({
    userId,
    bytes: downloaded.bytes,
    mimeType: downloaded.mimeType,
  })

  if (uploaded.error || !uploaded.path) {
    return { imagePath: null, error: uploaded.error ?? 'No se pudo subir la imagen.' }
  }

  return { imagePath: uploaded.path, error: null }
}

/** Stage 1: Handles inline button callbacks (use, view, save, cancel). */
const callbackActionStage: PipelineStage = {
  name: 'CallbackActionStage',
  async tryHandle(ctx) {
    if (ctx.event.kind !== 'action' || !ctx.event.action) return null
    if (!ctx.connection) {
      return { text: UNLINKED_HELP_MESSAGE, actionToast: 'Cuenta no vinculada' }
    }

    const { type, args } = ctx.event.action
    const conn = ctx.connection
    const categories = await ctx.repo.listCategories(conn.userId)

    if (type === 'use') {
      const catId = args[0]
      const target = categories.find((c) => c.id === catId)
      if (!target) {
        return { text: 'Esa categoría ya no existe.', actionToast: 'Categoría no encontrada' }
      }
      await ctx.repo.setActiveCategory(conn.id, target.id)
      return {
        text: `📌 Categoría activa: ${target.name}\n\nTodo lo que envíes ahora se guardará ahí.`,
        persistentMenu: buildPersistentMenu(categories),
        actionToast: `Activa: ${target.name}`,
      }
    }

    if (type === 'view') {
      const catId = args[0]
      const rawOffset = args[1]
      const parsedOffset = rawOffset ? Number.parseInt(rawOffset, 10) : 0
      const offset = Number.isFinite(parsedOffset) && parsedOffset > 0 ? parsedOffset : 0

      const target = categories.find((c) => c.id === catId)
      if (!target) {
        return { text: 'Esa categoría ya no existe.', actionToast: 'Categoría no encontrada' }
      }
      return {
        ...(await buildCategoryViewMessage({
          repo: ctx.repo,
          connectionId: conn.id,
          userId: conn.userId,
          category: target,
          categories,
          offset,
        })),
        actionToast: target.name,
      }
    }

    if (type === 'save') {
      const [pendingId, catId] = args
      const target = categories.find((c) => c.id === catId)
      if (!target) {
        return { text: 'Esa categoría ya no existe.', actionToast: 'Categoría no encontrada' }
      }
      const pending = await ctx.repo.consumePendingCapture(pendingId, conn.id)
      if (!pending) {
        return {
          text: '⏳ Esa captura ya expiró o ya fue guardada.',
          actionToast: 'Captura expirada',
        }
      }

      await ctx.repo.createItem({
        userId: conn.userId,
        categoryId: target.id,
        content: pending.content,
        imagePath: pending.imagePath,
      })

      if (!conn.activeCategoryId) {
        await ctx.repo.setActiveCategory(conn.id, target.id)
      }

      return {
        text: pending.imagePath
          ? `✅ Imagen guardada en 📌 ${target.name}.`
          : `✅ Guardado en 📌 ${target.name}.`,
        persistentMenu: buildPersistentMenu(categories),
        actionToast: `Guardado en ${target.name}`,
      }
    }

    if (type === 'cancel') {
      const pendingId = args[0]
      if (pendingId) {
        await ctx.repo.deletePendingCapture(pendingId, conn.id)
      }
      return { text: 'Captura cancelada.', actionToast: 'Cancelado' }
    }

    return { text: 'Acción no reconocida.', actionToast: 'Acción no válida' }
  },
}

/** Stage 2: Handles slash commands via CommandRegistry. */
const commandStage: PipelineStage = {
  name: 'CommandStage',
  async tryHandle(ctx) {
    if (ctx.event.kind !== 'text') return null
    const parsed = parseSlashCommand(ctx.event.text)
    if (!parsed) return null

    const command = ctx.registry.resolve(parsed.name)
    if (!command) {
      return {
        text: `No reconozco el comando /${parsed.name}. Escribe /ayuda para ver los disponibles.`,
      }
    }

    if (command.requiresLink && !ctx.connection) {
      return { text: UNLINKED_HELP_MESSAGE }
    }

    return command.execute(ctx, parsed.args)
  },
}

/** Stage 3: Handles persistent bottom Reply Keyboard button taps. */
const replyKeyboardStage: PipelineStage = {
  name: 'ReplyKeyboardStage',
  async tryHandle(ctx) {
    if (ctx.event.kind !== 'text') return null
    const tapped = parseKeyboardButton(ctx.event.text)
    if (!tapped) return null

    if (!ctx.connection) {
      return { text: UNLINKED_HELP_MESSAGE }
    }

    if (tapped.kind === 'view') {
      const cmd = ctx.registry.resolve('ver')
      return cmd ? cmd.execute(ctx, '') : null
    }
    if (tapped.kind === 'categories') {
      const cmd = ctx.registry.resolve('cats')
      return cmd ? cmd.execute(ctx, '') : null
    }
    if (tapped.kind === 'use_category') {
      const cmd = ctx.registry.resolve('usar')
      return cmd ? cmd.execute(ctx, tapped.name) : null
    }
    return null
  },
}

/** Stage 4: Handles #categoria shortcut (text or image caption) without changing active category. */
const hashtagStage: PipelineStage = {
  name: 'HashtagStage',
  async tryHandle(ctx) {
    if (ctx.event.kind !== 'text' && ctx.event.kind !== 'image') return null
    const parsed = parseHashtagShortcut(ctx.event.text)
    if (!parsed) return null

    if (!ctx.connection) {
      return { text: UNLINKED_HELP_MESSAGE }
    }

    const conn = ctx.connection
    const categories = await ctx.repo.listCategories(conn.userId)
    const target = findCategoryByQuery(categories, parsed.categoryQuery)

    if (!target) {
      return {
        text: `No encontré la categoría "#${parsed.categoryQuery}".\nUsa /cats para ver tus categorías o /nueva ${parsed.categoryQuery} para crearla.`,
        inlineActions: buildCategoryInlineRows(categories, 'use', conn.activeCategoryId),
      }
    }

    if (ctx.event.kind === 'text' && !parsed.content) {
      return {
        text: `Escribe el texto después de #${parsed.categoryQuery} (o usa /usar ${target.name} para dejarla activa).`,
      }
    }

    const { imagePath, error: uploadError } = await resolveImageUpload(
      ctx.event,
      conn.userId,
      ctx.adapter,
      ctx.repo,
    )
    if (uploadError) {
      return { text: `⚠️ ${uploadError}` }
    }

    await ctx.repo.createItem({
      userId: conn.userId,
      categoryId: target.id,
      content: parsed.content,
      imagePath,
    })

    const label = imagePath
      ? parsed.content
        ? 'Imagen + nota guardadas'
        : 'Imagen guardada'
      : 'Guardado'

    return {
      text: `✅ ${label} en 📌 ${target.name} (sin cambiar tu categoría activa).`,
      persistentMenu: buildPersistentMenu(categories),
    }
  },
}

/** Stage 5: Saves plain text or image into active category, or prompts inline buttons if none set. */
const activeCategorySaveStage: PipelineStage = {
  name: 'ActiveCategorySaveStage',
  async tryHandle(ctx) {
    if (ctx.event.kind !== 'text' && ctx.event.kind !== 'image') return null
    if (!ctx.connection) {
      return { text: UNLINKED_HELP_MESSAGE }
    }

    const conn = ctx.connection
    const content = (ctx.event.text ?? '').trim()

    if (ctx.event.kind === 'text' && !content) {
      return null
    }

    const categories = await ctx.repo.listCategories(conn.userId)
    if (categories.length === 0) {
      return { text: 'No tienes categorías todavía. Crea una con /nueva General.' }
    }

    const { imagePath, error: uploadError } = await resolveImageUpload(
      ctx.event,
      conn.userId,
      ctx.adapter,
      ctx.repo,
    )
    if (uploadError) {
      return { text: `⚠️ ${uploadError}` }
    }

    const activeCategory = categories.find((c) => c.id === conn.activeCategoryId) ?? null

    if (activeCategory) {
      await ctx.repo.createItem({
        userId: conn.userId,
        categoryId: activeCategory.id,
        content,
        imagePath,
      })

      const label = imagePath
        ? content
          ? 'Imagen + nota guardadas'
          : 'Imagen guardada'
        : 'Guardado'

      return {
        text: `✅ ${label} en 📌 ${activeCategory.name}.`,
        persistentMenu: buildPersistentMenu(categories),
      }
    }

    // No active category: create pending capture and offer 1-tap inline buttons
    const pending = await ctx.repo.createPendingCapture({
      connectionId: conn.id,
      content,
      imagePath,
      ttlMinutes: 15,
    })

    const inlineRows: ActionButton[][] = [
      ...buildCategoryInlineRows(categories, `save:${pending.id}`),
      [{ label: '❌ Cancelar', data: `cancel:${pending.id}` }],
    ]

    return {
      text: '¿En qué categoría quieres guardar esto?',
      inlineActions: inlineRows,
    }
  },
}

export class BotEngine {
  private readonly stages: readonly PipelineStage[]
  private readonly registry: CommandRegistry

  constructor(
    private readonly repo: BotRepository,
    registry?: CommandRegistry,
  ) {
    this.registry = registry ?? createDefaultCommandRegistry()
    this.stages = [
      callbackActionStage,
      commandStage,
      replyKeyboardStage,
      hashtagStage,
      activeCategorySaveStage,
    ]
  }

  async handleEvent(
    event: IncomingEvent,
    adapter: MessagingAdapter,
  ): Promise<OutgoingMessage | null> {
    const connection: BotConnection | null = await this.repo.findConnection(
      event.provider,
      event.externalChatId,
    )

    const ctx: EngineStageContext = {
      event,
      connection,
      repo: this.repo,
      registry: this.registry,
      adapter,
    }

    for (const stage of this.stages) {
      const response = await stage.tryHandle(ctx)
      if (response) {
        return response
      }
    }

    return null
  }
}
