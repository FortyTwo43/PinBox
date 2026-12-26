import type {
  ActionButton,
  BotCategory,
  BotItem,
  BotRepository,
  OutgoingMessage,
  OutgoingMessageItem,
} from '../types.ts'
import { buildPersistentMenu } from '../parsers.ts'

export const VIEW_PAGE_SIZE = 5

export function buildCategoryInlineRows(
  categories: BotCategory[],
  actionPrefix: string,
  activeCategoryId?: string | null,
): ActionButton[][] {
  const rows: ActionButton[][] = []
  const buttons: ActionButton[] = categories.map((cat) => ({
    label: cat.id === activeCategoryId ? `✅ ${cat.name}` : cat.name,
    data: `${actionPrefix}:${cat.id}`,
  }))

  for (let i = 0; i < buttons.length; i += 2) {
    rows.push(buttons.slice(i, i + 2))
  }
  return rows
}

export function formatCategoryPageMessage(params: {
  category: BotCategory
  items: BotItem[]
  totalCount: number
  offset: number
  categories: BotCategory[]
  signedImageUrls?: Map<string, string>
}): OutgoingMessage {
  const { category, items, totalCount, offset, categories, signedImageUrls } = params

  if (totalCount === 0) {
    return {
      text: `📌 ${category.name}\n\nTodavía no tienes notas aquí. Escribe cualquier texto o envía una foto para guardarla.`,
      persistentMenu: buildPersistentMenu(categories),
    }
  }

  if (items.length === 0) {
    return {
      text: `✅ Ya viste todas las notas de 📌 ${category.name} (${totalCount}).`,
      persistentMenu: buildPersistentMenu(categories),
    }
  }

  const startIndex = offset + 1
  const endIndex = offset + items.length
  const nextOffset = offset + items.length
  const remaining = Math.max(0, totalCount - nextOffset)

  const messages: OutgoingMessageItem[] = items.map((item) => {
    const pinPrefix = item.isPinned ? '📍 ' : ''
    const cleanContent = item.content.trim()
    const signedUrl = item.imagePath ? signedImageUrls?.get(item.imagePath) : undefined

    if (signedUrl) {
      const caption = cleanContent
        ? `${pinPrefix}${cleanContent}`
        : pinPrefix
          ? pinPrefix.trim()
          : undefined
      return {
        imageUrl: signedUrl,
        ...(caption ? { text: caption } : {}),
        disableNotification: true,
      }
    }

    if (item.imagePath) {
      return {
        text: cleanContent
          ? `${pinPrefix}🖼️ ${cleanContent}`
          : `${pinPrefix}🖼️ [Imagen no disponible]`,
        disableNotification: true,
      }
    }

    return {
      text: `${pinPrefix}${cleanContent}`,
      disableNotification: true,
    }
  })

  if (remaining > 0 && messages.length > 0) {
    messages[messages.length - 1].inlineActions = [
      [
        {
          label: `⬇️ Ver más (${remaining} ${remaining === 1 ? 'restante' : 'restantes'})`,
          data: `view:${category.id}:${nextOffset}`,
        },
      ],
    ]
  }

  const header =
    totalCount > items.length
      ? `📌 ${category.name} (${startIndex}–${endIndex} de ${totalCount})`
      : `📌 ${category.name} (${totalCount})`

  return {
    text: header,
    messages,
    persistentMenu: buildPersistentMenu(categories),
  }
}

export async function buildCategoryViewMessage(params: {
  repo: BotRepository
  connectionId: string
  userId: string
  category: BotCategory
  categories: BotCategory[]
  offset?: number
  pageSize?: number
}): Promise<OutgoingMessage> {
  const safeOffset = Math.max(0, Math.floor(params.offset ?? 0))
  const pageSize = Math.max(1, Math.floor(params.pageSize ?? VIEW_PAGE_SIZE))

  const { items, totalCount } = await params.repo.listItemsPage(
    params.userId,
    params.category.id,
    safeOffset,
    pageSize,
  )

  const nextOffset = items.length > 0 ? safeOffset + items.length : totalCount
  await params.repo.setViewCursor(params.connectionId, params.category.id, nextOffset)

  const imagePaths = items
    .map((item) => item.imagePath)
    .filter((path): path is string => Boolean(path))

  const signedImageUrls =
    imagePaths.length > 0 ? await params.repo.createSignedImageUrls(imagePaths) : undefined

  return formatCategoryPageMessage({
    category: params.category,
    items,
    totalCount,
    offset: safeOffset,
    categories: params.categories,
    signedImageUrls,
  })
}

export const UNLINKED_HELP_MESSAGE =
  '🔐 Este chat aún no está vinculado a tu cuenta de PinBox.\n\n' +
  '1. Abre tu pizarrón en PinBox web.\n' +
  '2. Pulsa el botón "Telegram" arriba y genera un código.\n' +
  '3. Envíame /vincular TU_CODIGO (o abre el enlace directo).'
