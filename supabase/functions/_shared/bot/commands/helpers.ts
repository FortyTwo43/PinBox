import type { ActionButton, BotCategory, BotItem, OutgoingMessage } from '../types.ts'
import { buildPersistentMenu } from '../parsers.ts'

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

export function formatCategoryItemsMessage(
  category: BotCategory,
  items: BotItem[],
  categories: BotCategory[],
): OutgoingMessage {
  if (items.length === 0) {
    return {
      text: `📌 ${category.name}\n\nTodavía no tienes notas aquí. Escribe cualquier texto o envía una foto para guardarla.`,
      persistentMenu: buildPersistentMenu(categories),
    }
  }

  const lines = items.map((item, idx) => {
    const pinPrefix = item.isPinned ? '📍 ' : ''
    const hasImage = Boolean(item.imagePath)
    const cleanContent = item.content.trim()

    if (hasImage && cleanContent) {
      return `${idx + 1}. ${pinPrefix}🖼️ ${cleanContent}`
    }
    if (hasImage) {
      return `${idx + 1}. ${pinPrefix}🖼️ [Imagen guardada]`
    }
    return `${idx + 1}. ${pinPrefix}${cleanContent}`
  })

  return {
    text: `📌 ${category.name} (${items.length})\n\n${lines.join('\n')}`,
    persistentMenu: buildPersistentMenu(categories),
  }
}

export const UNLINKED_HELP_MESSAGE =
  '🔐 Este chat aún no está vinculado a tu cuenta de PinBox.\n\n' +
  '1. Abre tu pizarrón en PinBox web.\n' +
  '2. Pulsa el botón "Telegram" arriba y genera un código.\n' +
  '3. Envíame /vincular TU_CODIGO (o abre el enlace directo).'
