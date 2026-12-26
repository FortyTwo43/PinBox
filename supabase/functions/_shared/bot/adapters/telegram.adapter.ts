import { parseActionData } from '../parsers.ts'
import type { IncomingEvent, OutgoingImage, OutgoingMessage } from '../types.ts'
import type { DownloadedMedia, MessagingAdapter } from './messaging-adapter.ts'

interface TelegramPhotoSize {
  file_id: string
  file_size?: number
  width?: number
  height?: number
}

interface TelegramDocument {
  file_id: string
  mime_type?: string
  file_size?: number
}

interface TelegramUser {
  id: number
  username?: string
}

interface TelegramMessage {
  message_id: number
  chat: { id: number }
  from?: TelegramUser
  text?: string
  caption?: string
  photo?: TelegramPhotoSize[]
  document?: TelegramDocument
}

interface TelegramCallbackQuery {
  id: string
  from: TelegramUser
  message?: TelegramMessage
  data?: string
}

export interface TelegramUpdate {
  update_id?: number
  message?: TelegramMessage
  callback_query?: TelegramCallbackQuery
}

export interface TelegramAdapterConfig {
  botToken: string
  webhookSecret?: string
  fetchFn?: typeof fetch
}

const ALLOWED_IMAGE_MIMES = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif'])

function inferMimeFromPath(filePath: string): string {
  const lower = filePath.toLowerCase()
  if (lower.endsWith('.png')) return 'image/png'
  if (lower.endsWith('.webp')) return 'image/webp'
  if (lower.endsWith('.gif')) return 'image/gif'
  return 'image/jpeg'
}

export class TelegramAdapter implements MessagingAdapter {
  readonly provider = 'telegram' as const
  private readonly botToken: string
  private readonly webhookSecret?: string
  private readonly fetchFn: typeof fetch

  constructor(config: TelegramAdapterConfig) {
    this.botToken = config.botToken
    this.webhookSecret = config.webhookSecret
    this.fetchFn = config.fetchFn ?? fetch
  }

  async verifyWebhook(req: Request): Promise<boolean> {
    if (!this.webhookSecret) return true
    const received = req.headers.get('x-telegram-bot-api-secret-token')
    return received === this.webhookSecret
  }

  handleChallenge(): Response | null {
    return null
  }

  parseIncoming(payload: unknown): IncomingEvent | null {
    if (!payload || typeof payload !== 'object') return null
    const update = payload as TelegramUpdate

    if (update.callback_query?.data && update.callback_query.message?.chat) {
      const cq = update.callback_query
      const parsed = parseActionData(cq.data ?? '')
      return {
        provider: 'telegram',
        externalChatId: String(cq.message!.chat.id),
        externalUserId: String(cq.from.id),
        externalUsername: cq.from.username,
        kind: 'action',
        action: {
          raw: cq.data ?? '',
          type: parsed.type,
          args: parsed.args,
          callbackId: cq.id,
          messageId: String(cq.message!.message_id),
        },
      }
    }

    const msg = update.message
    if (!msg?.chat) return null

    const externalChatId = String(msg.chat.id)
    const externalUserId = String(msg.from?.id ?? msg.chat.id)
    const externalUsername = msg.from?.username

    if (msg.photo && msg.photo.length > 0) {
      // Telegram orders photos from smallest to largest; pick the highest resolution
      const largest = msg.photo[msg.photo.length - 1]
      return {
        provider: 'telegram',
        externalChatId,
        externalUserId,
        externalUsername,
        kind: 'image',
        text: msg.caption,
        media: {
          fileId: largest.file_id,
          mimeType: 'image/jpeg',
          fileSize: largest.file_size,
        },
      }
    }

    if (msg.document && msg.document.mime_type && ALLOWED_IMAGE_MIMES.has(msg.document.mime_type)) {
      return {
        provider: 'telegram',
        externalChatId,
        externalUserId,
        externalUsername,
        kind: 'image',
        text: msg.caption,
        media: {
          fileId: msg.document.file_id,
          mimeType: msg.document.mime_type,
          fileSize: msg.document.file_size,
        },
      }
    }

    if (typeof msg.text === 'string' && msg.text.trim().length > 0) {
      return {
        provider: 'telegram',
        externalChatId,
        externalUserId,
        externalUsername,
        kind: 'text',
        text: msg.text,
      }
    }

    return null
  }

  buildSendMessagePayload(chatId: string, message: OutgoingMessage): Record<string, unknown> {
    const body: Record<string, unknown> = {
      chat_id: chatId,
      text: message.text,
      disable_web_page_preview: true,
    }

    if (message.inlineActions && message.inlineActions.length > 0) {
      body.reply_markup = {
        inline_keyboard: message.inlineActions.map((row) =>
          row.map((btn) => ({
            text: btn.label,
            callback_data: btn.data,
          })),
        ),
      }
    } else if (message.persistentMenu && message.persistentMenu.length > 0) {
      body.reply_markup = {
        keyboard: message.persistentMenu.map((row) => row.map((label) => ({ text: label }))),
        resize_keyboard: true,
        is_persistent: true,
      }
    }

    return body
  }

  async sendMessage(chatId: string, message: OutgoingMessage): Promise<void> {
    const url = `https://api.telegram.org/bot${this.botToken}/sendMessage`

    // If both inlineActions and persistentMenu are provided, send inlineActions on the main message
    // (Telegram only allows one reply_markup per message).
    const payload = this.buildSendMessagePayload(chatId, message)

    const res = await this.fetchFn(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })

    if (!res.ok) {
      const errorText = await res.text().catch(() => '')
      throw new Error(`Telegram sendMessage failed (${res.status}): ${errorText}`)
    }

    if (message.images && message.images.length > 0) {
      await this.sendImages(chatId, message.images)
    }
  }

  private async sendImages(chatId: string, images: OutgoingImage[]): Promise<void> {
    const MAX_GROUP_SIZE = 10

    for (let i = 0; i < images.length; i += MAX_GROUP_SIZE) {
      const chunk = images.slice(i, i + MAX_GROUP_SIZE)

      if (chunk.length === 1) {
        await this.sendSinglePhoto(chatId, chunk[0])
        continue
      }

      const groupUrl = `https://api.telegram.org/bot${this.botToken}/sendMediaGroup`
      const groupRes = await this.fetchFn(groupUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          media: chunk.map((img) => ({
            type: 'photo',
            media: img.url,
            ...(img.caption ? { caption: img.caption } : {}),
          })),
        }),
      })

      if (!groupRes.ok) {
        // Fallback: send each image individually so one unsupported/broken file does not block the rest
        for (const img of chunk) {
          await this.sendSinglePhoto(chatId, img)
        }
      }
    }
  }

  private async sendSinglePhoto(chatId: string, image: OutgoingImage): Promise<void> {
    const photoUrl = `https://api.telegram.org/bot${this.botToken}/sendPhoto`
    const photoRes = await this.fetchFn(photoUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        photo: image.url,
        ...(image.caption ? { caption: image.caption } : {}),
      }),
    })

    if (photoRes.ok) return

    // Fallback for formats Telegram sendPhoto may reject (e.g. animated GIF or unusual WebP)
    const docUrl = `https://api.telegram.org/bot${this.botToken}/sendDocument`
    const docRes = await this.fetchFn(docUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        document: image.url,
        ...(image.caption ? { caption: image.caption } : {}),
      }),
    })

    if (!docRes.ok) {
      const errorText = await docRes.text().catch(() => '')
      console.error(`[TelegramAdapter] failed to send image (${docRes.status}): ${errorText}`)
    }
  }

  async acknowledgeAction(callbackId: string, toastText?: string): Promise<void> {
    const url = `https://api.telegram.org/bot${this.botToken}/answerCallbackQuery`
    await this.fetchFn(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        callback_query_id: callbackId,
        text: toastText,
      }),
    })
  }

  async downloadMedia(fileId: string): Promise<DownloadedMedia> {
    const metaUrl = `https://api.telegram.org/bot${this.botToken}/getFile?file_id=${encodeURIComponent(fileId)}`
    const metaRes = await this.fetchFn(metaUrl)
    if (!metaRes.ok) {
      throw new Error(`Telegram getFile failed (${metaRes.status})`)
    }

    const metaJson = (await metaRes.json()) as {
      ok: boolean
      result?: { file_path?: string }
    }

    const filePath = metaJson.result?.file_path
    if (!metaJson.ok || !filePath) {
      throw new Error('Telegram getFile did not return a valid file_path')
    }

    const fileUrl = `https://api.telegram.org/file/bot${this.botToken}/${filePath}`
    const fileRes = await this.fetchFn(fileUrl)
    if (!fileRes.ok) {
      throw new Error(`Telegram file download failed (${fileRes.status})`)
    }

    const buffer = new Uint8Array(await fileRes.arrayBuffer())
    const headerMime = fileRes.headers.get('content-type')?.split(';')[0]?.trim()
    const mimeType =
      headerMime && ALLOWED_IMAGE_MIMES.has(headerMime)
        ? headerMime
        : inferMimeFromPath(filePath)

    return { bytes: buffer, mimeType }
  }
}
