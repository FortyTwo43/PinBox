import type { IncomingEvent, MessagingProvider, OutgoingMessage } from '../types.ts'

export interface DownloadedMedia {
  bytes: Uint8Array
  mimeType: string
}

/**
 * Adapter Pattern interface decoupling PinBox bot logic from any specific messaging platform.
 * Implement this interface to add Telegram, WhatsApp Cloud API, etc.
 */
export interface MessagingAdapter {
  readonly provider: MessagingProvider

  /** Verifies authenticity of incoming webhook HTTP requests. */
  verifyWebhook(req: Request): Promise<boolean>

  /** Optional GET challenge handler (required by WhatsApp Cloud API; null for Telegram). */
  handleChallenge?(req: Request): Response | null

  /** Normalizes a raw provider webhook payload into a platform-agnostic IncomingEvent. */
  parseIncoming(payload: unknown): IncomingEvent | null

  /** Sends a normalized OutgoingMessage translated into provider-native UI controls. */
  sendMessage(chatId: string, message: OutgoingMessage): Promise<void>

  /** Optional callback acknowledgement (e.g. Telegram answerCallbackQuery). */
  acknowledgeAction?(callbackId: string, toastText?: string): Promise<void>

  /** Downloads a media file by provider fileId so PinBox can upload it to Supabase Storage. */
  downloadMedia(fileId: string): Promise<DownloadedMedia>
}

/**
 * Registry/Factory for messaging adapters keyed by MessagingProvider.
 */
export class ProviderRegistry {
  private readonly adapters = new Map<MessagingProvider, MessagingAdapter>()

  register(adapter: MessagingAdapter): this {
    this.adapters.set(adapter.provider, adapter)
    return this
  }

  get(provider: MessagingProvider): MessagingAdapter {
    const adapter = this.adapters.get(provider)
    if (!adapter) {
      throw new Error(`No messaging adapter registered for provider: ${provider}`)
    }
    return adapter
  }

  has(provider: MessagingProvider): boolean {
    return this.adapters.has(provider)
  }
}
