import type {
  BotCategory,
  BotConnection,
  BotItem,
  BotItemsPage,
  BotPendingCapture,
  BotRepository,
  ConsumeLinkCodeResult,
  MessagingProvider,
} from './types.ts'

const PINBOX_IMAGES_BUCKET = 'pinbox-images'
const DEFAULT_CATEGORY_COLOR = '#eab308'

const MIME_TO_EXT: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
  'image/gif': 'gif',
}

/**
 * Minimal structural type for a Supabase JS client so this module stays decoupled
 * from specific Deno/NPM import paths while remaining 100% type-safe.
 */
// deno-lint-ignore no-explicit-any
type AnySupabaseClient = any

export class SupabaseBotRepository implements BotRepository {
  constructor(private readonly supabase: AnySupabaseClient) {}

  async findConnection(
    provider: MessagingProvider,
    externalChatId: string,
  ): Promise<BotConnection | null> {
    const { data, error } = await this.supabase
      .from('messaging_connections')
      .select(
        'id, user_id, provider, external_chat_id, external_username, active_category_id, last_viewed_category_id, last_viewed_offset',
      )
      .eq('provider', provider)
      .eq('external_chat_id', externalChatId)
      .maybeSingle()

    if (error || !data) return null

    return {
      id: data.id,
      userId: data.user_id,
      provider: data.provider,
      externalChatId: data.external_chat_id,
      externalUsername: data.external_username,
      activeCategoryId: data.active_category_id,
      lastViewedCategoryId: data.last_viewed_category_id ?? null,
      lastViewedOffset: typeof data.last_viewed_offset === 'number' ? data.last_viewed_offset : 0,
    }
  }

  async consumeLinkCode(params: {
    code: string
    provider: MessagingProvider
    externalChatId: string
    externalUsername?: string
  }): Promise<ConsumeLinkCodeResult> {
    const { data: codeRow, error } = await this.supabase
      .from('messaging_link_codes')
      .select('code, user_id, provider, expires_at, used_at')
      .eq('code', params.code)
      .eq('provider', params.provider)
      .maybeSingle()

    if (error || !codeRow) {
      return { status: 'invalid' }
    }
    if (codeRow.used_at) {
      return { status: 'used' }
    }
    if (new Date(codeRow.expires_at).getTime() <= Date.now()) {
      return { status: 'expired' }
    }

    // Ensure this external chat is not linked to a different PinBox account
    const existingChat = await this.findConnection(params.provider, params.externalChatId)
    if (existingChat && existingChat.userId !== codeRow.user_id) {
      return { status: 'already_linked_elsewhere' }
    }

    // Atomic one-time consumption: only succeeds if used_at is still NULL
    const { data: consumed, error: consumeErr } = await this.supabase
      .from('messaging_link_codes')
      .update({ used_at: new Date().toISOString() })
      .eq('code', params.code)
      .is('used_at', null)
      .select('code')
      .maybeSingle()

    if (consumeErr || !consumed) {
      return { status: 'used' }
    }

    const { data: connRow, error: upsertErr } = await this.supabase
      .from('messaging_connections')
      .upsert(
        {
          user_id: codeRow.user_id,
          provider: params.provider,
          external_chat_id: params.externalChatId,
          external_username: params.externalUsername ?? null,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'user_id,provider' },
      )
      .select(
        'id, user_id, provider, external_chat_id, external_username, active_category_id, last_viewed_category_id, last_viewed_offset',
      )
      .single()

    if (upsertErr || !connRow) {
      throw new Error(`Failed to upsert messaging_connections: ${upsertErr?.message ?? 'unknown'}`)
    }

    return {
      status: 'ok',
      connection: {
        id: connRow.id,
        userId: connRow.user_id,
        provider: connRow.provider,
        externalChatId: connRow.external_chat_id,
        externalUsername: connRow.external_username,
        activeCategoryId: connRow.active_category_id,
        lastViewedCategoryId: connRow.last_viewed_category_id ?? null,
        lastViewedOffset:
          typeof connRow.last_viewed_offset === 'number' ? connRow.last_viewed_offset : 0,
      },
    }
  }

  async deleteConnection(connectionId: string): Promise<void> {
    await this.supabase.from('messaging_connections').delete().eq('id', connectionId)
  }

  async setActiveCategory(connectionId: string, categoryId: string | null): Promise<void> {
    await this.supabase
      .from('messaging_connections')
      .update({
        active_category_id: categoryId,
        updated_at: new Date().toISOString(),
      })
      .eq('id', connectionId)
  }

  async setViewCursor(
    connectionId: string,
    categoryId: string | null,
    offset: number,
  ): Promise<void> {
    await this.supabase
      .from('messaging_connections')
      .update({
        last_viewed_category_id: categoryId,
        last_viewed_offset: Math.max(0, Math.floor(offset)),
        updated_at: new Date().toISOString(),
      })
      .eq('id', connectionId)
  }

  async listCategories(userId: string): Promise<BotCategory[]> {
    const { data, error } = await this.supabase
      .from('categories')
      .select('id, user_id, name, color, created_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: true })

    if (error || !data) return []

    return data.map((row: Record<string, string>) => ({
      id: row.id,
      userId: row.user_id,
      name: row.name,
      color: row.color,
      createdAt: row.created_at,
    }))
  }

  async createCategory(
    userId: string,
    name: string,
    color = DEFAULT_CATEGORY_COLOR,
  ): Promise<BotCategory> {
    const { data, error } = await this.supabase
      .from('categories')
      .insert({ user_id: userId, name, color })
      .select('id, user_id, name, color, created_at')
      .single()

    if (error || !data) {
      throw new Error(`Failed to create category: ${error?.message ?? 'unknown'}`)
    }

    return {
      id: data.id,
      userId: data.user_id,
      name: data.name,
      color: data.color,
      createdAt: data.created_at,
    }
  }

  async listItems(userId: string, categoryId: string, limit = 20): Promise<BotItem[]> {
    const page = await this.listItemsPage(userId, categoryId, 0, limit)
    return page.items
  }

  async listItemsPage(
    userId: string,
    categoryId: string,
    offset = 0,
    limit = 5,
  ): Promise<BotItemsPage> {
    const safeOffset = Math.max(0, Math.floor(offset))
    const safeLimit = Math.max(1, Math.floor(limit))

    const { data, count, error } = await this.supabase
      .from('items')
      .select('id, user_id, category_id, content, image_path, is_pinned, created_at', {
        count: 'exact',
      })
      .eq('user_id', userId)
      .eq('category_id', categoryId)
      .order('is_pinned', { ascending: false })
      .order('created_at', { ascending: false })
      .range(safeOffset, safeOffset + safeLimit - 1)

    if (error || !data) {
      return { items: [], totalCount: typeof count === 'number' ? count : 0 }
    }

    const items: BotItem[] = data.map((row: Record<string, unknown>) => ({
      id: String(row.id),
      userId: String(row.user_id),
      categoryId: String(row.category_id),
      content: String(row.content ?? ''),
      imagePath: row.image_path ? String(row.image_path) : null,
      isPinned: Boolean(row.is_pinned),
      createdAt: String(row.created_at),
    }))

    return {
      items,
      totalCount: typeof count === 'number' ? count : safeOffset + items.length,
    }
  }

  async createItem(params: {
    userId: string
    categoryId: string
    content: string
    imagePath?: string | null
  }): Promise<BotItem> {
    const { data, error } = await this.supabase
      .from('items')
      .insert({
        user_id: params.userId,
        category_id: params.categoryId,
        content: params.content,
        image_path: params.imagePath ?? null,
      })
      .select('id, user_id, category_id, content, image_path, is_pinned, created_at')
      .single()

    if (error || !data) {
      throw new Error(`Failed to create item: ${error?.message ?? 'unknown'}`)
    }

    return {
      id: data.id,
      userId: data.user_id,
      categoryId: data.category_id,
      content: data.content,
      imagePath: data.image_path,
      isPinned: data.is_pinned,
      createdAt: data.created_at,
    }
  }

  async uploadImage(params: {
    userId: string
    bytes: Uint8Array
    mimeType: string
  }): Promise<{ path: string | null; error: string | null }> {
    const ext = MIME_TO_EXT[params.mimeType] ?? 'jpg'
    const uniqueId = crypto.randomUUID()
    const storagePath = `${params.userId}/${uniqueId}.${ext}`

    const { error } = await this.supabase.storage
      .from(PINBOX_IMAGES_BUCKET)
      .upload(storagePath, params.bytes, {
        contentType: params.mimeType,
        upsert: false,
      })

    if (error) {
      return { path: null, error: 'No pudimos subir la imagen a PinBox.' }
    }

    return { path: storagePath, error: null }
  }

  async createSignedImageUrls(
    paths: string[],
    expiresInSeconds = 300,
  ): Promise<Map<string, string>> {
    const result = new Map<string, string>()
    const uniquePaths = Array.from(new Set(paths.filter((p) => Boolean(p))))
    if (uniquePaths.length === 0) return result

    const { data, error } = await this.supabase.storage
      .from(PINBOX_IMAGES_BUCKET)
      .createSignedUrls(uniquePaths, expiresInSeconds)

    if (error || !Array.isArray(data)) {
      return result
    }

    for (const entry of data as Array<{
      path?: string | null
      signedUrl?: string | null
      error?: string | null
    }>) {
      if (entry.path && entry.signedUrl && !entry.error) {
        result.set(entry.path, entry.signedUrl)
      }
    }

    return result
  }

  async createPendingCapture(params: {
    connectionId: string
    content: string
    imagePath?: string | null
    ttlMinutes?: number
  }): Promise<BotPendingCapture> {
    const expiresAt = new Date(Date.now() + (params.ttlMinutes ?? 15) * 60_000).toISOString()

    const { data, error } = await this.supabase
      .from('bot_pending_captures')
      .insert({
        connection_id: params.connectionId,
        content: params.content,
        image_path: params.imagePath ?? null,
        expires_at: expiresAt,
      })
      .select('id, connection_id, content, image_path, expires_at')
      .single()

    if (error || !data) {
      throw new Error(`Failed to create pending capture: ${error?.message ?? 'unknown'}`)
    }

    return {
      id: data.id,
      connectionId: data.connection_id,
      content: data.content,
      imagePath: data.image_path,
      expiresAt: data.expires_at,
    }
  }

  async consumePendingCapture(
    pendingId: string,
    connectionId: string,
  ): Promise<BotPendingCapture | null> {
    const { data, error } = await this.supabase
      .from('bot_pending_captures')
      .delete()
      .eq('id', pendingId)
      .eq('connection_id', connectionId)
      .gt('expires_at', new Date().toISOString())
      .select('id, connection_id, content, image_path, expires_at')
      .maybeSingle()

    if (error || !data) return null

    return {
      id: data.id,
      connectionId: data.connection_id,
      content: data.content,
      imagePath: data.image_path,
      expiresAt: data.expires_at,
    }
  }

  async deletePendingCapture(pendingId: string, connectionId: string): Promise<void> {
    await this.supabase
      .from('bot_pending_captures')
      .delete()
      .eq('id', pendingId)
      .eq('connection_id', connectionId)
  }
}
