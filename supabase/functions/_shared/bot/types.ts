export type MessagingProvider = 'telegram' | 'whatsapp'

export interface IncomingMedia {
  fileId: string
  mimeType?: string
  fileSize?: number
}

export interface IncomingAction {
  raw: string
  type: string
  args: string[]
  callbackId?: string
  messageId?: string
}

export interface IncomingEvent {
  provider: MessagingProvider
  externalChatId: string
  externalUserId: string
  externalUsername?: string
  kind: 'text' | 'image' | 'action'
  text?: string
  media?: IncomingMedia
  action?: IncomingAction
}

export interface ActionButton {
  label: string
  /** Encoded callback payload, e.g. "use:<categoryId>" or "save:<pendingId>:<categoryId>" */
  data: string
}

export interface OutgoingMessageItem {
  text?: string
  imageUrl?: string
  disableNotification?: boolean
  inlineActions?: ActionButton[][]
}

export interface OutgoingMessage {
  text: string
  /** Optional individual follow-up messages sent sequentially (e.g. one message per note in /ver) */
  messages?: OutgoingMessageItem[]
  inlineActions?: ActionButton[][]
  /** Optional persistent quick-select menu (Telegram ReplyKeyboard; WhatsApp ignores or falls back to inline list) */
  persistentMenu?: string[][]
  /** Optional short toast shown on callback acknowledgement */
  actionToast?: string
}

export interface BotConnection {
  id: string
  userId: string
  provider: MessagingProvider
  externalChatId: string
  externalUsername: string | null
  activeCategoryId: string | null
  lastViewedCategoryId?: string | null
  lastViewedOffset?: number
}

export interface BotCategory {
  id: string
  userId: string
  name: string
  color: string
  createdAt: string
}

export interface BotItem {
  id: string
  userId: string
  categoryId: string
  content: string
  imagePath: string | null
  isPinned: boolean
  createdAt: string
}

export interface BotItemsPage {
  items: BotItem[]
  totalCount: number
}

export interface BotPendingCapture {
  id: string
  connectionId: string
  content: string
  imagePath: string | null
  expiresAt: string
}

export interface ConsumeLinkCodeResult {
  status: 'ok' | 'invalid' | 'expired' | 'used' | 'already_linked_elsewhere'
  connection?: BotConnection
}

export interface BotRepository {
  findConnection(
    provider: MessagingProvider,
    externalChatId: string,
  ): Promise<BotConnection | null>

  consumeLinkCode(params: {
    code: string
    provider: MessagingProvider
    externalChatId: string
    externalUsername?: string
  }): Promise<ConsumeLinkCodeResult>

  deleteConnection(connectionId: string): Promise<void>

  setActiveCategory(connectionId: string, categoryId: string | null): Promise<void>

  setViewCursor(connectionId: string, categoryId: string | null, offset: number): Promise<void>

  listCategories(userId: string): Promise<BotCategory[]>

  createCategory(userId: string, name: string, color?: string): Promise<BotCategory>

  listItems(userId: string, categoryId: string, limit?: number): Promise<BotItem[]>

  listItemsPage(
    userId: string,
    categoryId: string,
    offset?: number,
    limit?: number,
  ): Promise<BotItemsPage>

  createItem(params: {
    userId: string
    categoryId: string
    content: string
    imagePath?: string | null
  }): Promise<BotItem>

  uploadImage(params: {
    userId: string
    bytes: Uint8Array
    mimeType: string
  }): Promise<{ path: string | null; error: string | null }>

  createSignedImageUrls(
    paths: string[],
    expiresInSeconds?: number,
  ): Promise<Map<string, string>>

  createPendingCapture(params: {
    connectionId: string
    content: string
    imagePath?: string | null
    ttlMinutes?: number
  }): Promise<BotPendingCapture>

  consumePendingCapture(
    pendingId: string,
    connectionId: string,
  ): Promise<BotPendingCapture | null>

  deletePendingCapture(pendingId: string, connectionId: string): Promise<void>
}
