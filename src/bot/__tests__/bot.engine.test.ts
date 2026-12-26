import { describe, expect, it } from 'vitest'
import type { MessagingAdapter } from '../../../supabase/functions/_shared/bot/adapters/messaging-adapter.ts'
import { BotEngine } from '../../../supabase/functions/_shared/bot/bot.engine.ts'
import type {
  BotCategory,
  BotConnection,
  BotItem,
  BotPendingCapture,
  BotRepository,
  ConsumeLinkCodeResult,
  IncomingEvent,
  MessagingProvider,
} from '../../../supabase/functions/_shared/bot/types.ts'

class InMemoryBotRepository implements BotRepository {
  connections: BotConnection[] = []
  linkCodes = new Map<
    string,
    { userId: string; provider: MessagingProvider; expiresAt: number; used: boolean }
  >()
  categories: BotCategory[] = []
  items: BotItem[] = []
  pending: BotPendingCapture[] = []
  private seq = 1

  async findConnection(provider: MessagingProvider, externalChatId: string) {
    return (
      this.connections.find(
        (c) => c.provider === provider && c.externalChatId === externalChatId,
      ) ?? null
    )
  }

  async consumeLinkCode(params: {
    code: string
    provider: MessagingProvider
    externalChatId: string
    externalUsername?: string
  }): Promise<ConsumeLinkCodeResult> {
    const row = this.linkCodes.get(params.code)
    if (!row || row.provider !== params.provider) return { status: 'invalid' }
    if (row.used) return { status: 'used' }
    if (row.expiresAt <= Date.now()) return { status: 'expired' }

    const existingChat = await this.findConnection(params.provider, params.externalChatId)
    if (existingChat && existingChat.userId !== row.userId) {
      return { status: 'already_linked_elsewhere' }
    }

    row.used = true
    let conn = this.connections.find(
      (c) => c.userId === row.userId && c.provider === params.provider,
    )
    if (!conn) {
      conn = {
        id: `conn-${this.seq++}`,
        userId: row.userId,
        provider: params.provider,
        externalChatId: params.externalChatId,
        externalUsername: params.externalUsername ?? null,
        activeCategoryId: null,
      }
      this.connections.push(conn)
    } else {
      conn.externalChatId = params.externalChatId
      conn.externalUsername = params.externalUsername ?? null
    }

    return { status: 'ok', connection: conn }
  }

  async deleteConnection(connectionId: string) {
    this.connections = this.connections.filter((c) => c.id !== connectionId)
  }

  async setActiveCategory(connectionId: string, categoryId: string | null) {
    const conn = this.connections.find((c) => c.id === connectionId)
    if (conn) conn.activeCategoryId = categoryId
  }

  async listCategories(userId: string) {
    return this.categories.filter((c) => c.userId === userId)
  }

  async createCategory(userId: string, name: string, color = '#eab308') {
    const created: BotCategory = {
      id: `cat-${this.seq++}`,
      userId,
      name,
      color,
      createdAt: new Date().toISOString(),
    }
    this.categories.push(created)
    return created
  }

  async listItems(userId: string, categoryId: string) {
    return this.items.filter((i) => i.userId === userId && i.categoryId === categoryId)
  }

  async createItem(params: {
    userId: string
    categoryId: string
    content: string
    imagePath?: string | null
  }) {
    const created: BotItem = {
      id: `item-${this.seq++}`,
      userId: params.userId,
      categoryId: params.categoryId,
      content: params.content,
      imagePath: params.imagePath ?? null,
      isPinned: false,
      createdAt: new Date().toISOString(),
    }
    this.items.push(created)
    return created
  }

  async uploadImage(params: { userId: string; bytes: Uint8Array; mimeType: string }) {
    return { path: `${params.userId}/img-${this.seq++}.jpg`, error: null }
  }

  async createSignedImageUrls(paths: string[]) {
    const map = new Map<string, string>()
    for (const p of paths) {
      map.set(p, `https://signed.example.com/${p}`)
    }
    return map
  }

  async createPendingCapture(params: {
    connectionId: string
    content: string
    imagePath?: string | null
  }) {
    const created: BotPendingCapture = {
      id: `pend-${this.seq++}`,
      connectionId: params.connectionId,
      content: params.content,
      imagePath: params.imagePath ?? null,
      expiresAt: new Date(Date.now() + 15 * 60_000).toISOString(),
    }
    this.pending.push(created)
    return created
  }

  async consumePendingCapture(pendingId: string, connectionId: string) {
    const idx = this.pending.findIndex(
      (p) => p.id === pendingId && p.connectionId === connectionId,
    )
    if (idx === -1) return null
    const [found] = this.pending.splice(idx, 1)
    return found
  }

  async deletePendingCapture(pendingId: string, connectionId: string) {
    this.pending = this.pending.filter(
      (p) => !(p.id === pendingId && p.connectionId === connectionId),
    )
  }
}

const mockAdapter: MessagingAdapter = {
  provider: 'telegram',
  verifyWebhook: async () => true,
  parseIncoming: () => null,
  sendMessage: async () => {},
  downloadMedia: async () => ({
    bytes: new Uint8Array([1, 2, 3, 4]),
    mimeType: 'image/jpeg',
  }),
}

function makeTextEvent(text: string, chatId = 'chat-1'): IncomingEvent {
  return {
    provider: 'telegram',
    externalChatId: chatId,
    externalUserId: 'tg-1',
    externalUsername: 'alice',
    kind: 'text',
    text,
  }
}

describe('BotEngine end-to-end flows', () => {
  it('blocks unlinked chats, links via /start <code>, and rejects code reuse', async () => {
    const repo = new InMemoryBotRepository()
    await repo.createCategory('user-1', 'General')
    await repo.createCategory('user-1', 'Bancos')
    repo.linkCodes.set('K7M9P2XQ', {
      userId: 'user-1',
      provider: 'telegram',
      expiresAt: Date.now() + 60_000,
      used: false,
    })

    const engine = new BotEngine(repo)

    // Unlinked user cannot save notes
    const unlinkedReply = await engine.handleEvent(makeTextEvent('hola'), mockAdapter)
    expect(unlinkedReply?.text).toContain('no está vinculado')

    // Link via /start K7M9P2XQ
    const linkedReply = await engine.handleEvent(makeTextEvent('/start K7M9P2XQ'), mockAdapter)
    expect(linkedReply?.text).toContain('Cuenta vinculada')
    expect(linkedReply?.persistentMenu).toBeDefined()

    // Reusing the same code fails
    const reuseReply = await engine.handleEvent(
      makeTextEvent('/vincular K7M9P2XQ', 'chat-2'),
      mockAdapter,
    )
    expect(reuseReply?.text).toContain('ya fue utilizado')
  })

  it('saves plain notes in active category and #categoria photos without changing active category', async () => {
    const repo = new InMemoryBotRepository()
    const catGeneral = await repo.createCategory('user-1', 'General')
    const catBancos = await repo.createCategory('user-1', 'Bancos')
    repo.connections.push({
      id: 'conn-1',
      userId: 'user-1',
      provider: 'telegram',
      externalChatId: 'chat-1',
      externalUsername: 'alice',
      activeCategoryId: catGeneral.id,
    })

    const engine = new BotEngine(repo)

    // Plain text goes to active category (General)
    const r1 = await engine.handleEvent(makeTextEvent('Comprar café'), mockAdapter)
    expect(r1?.text).toContain('General')
    expect(repo.items[0].categoryId).toBe(catGeneral.id)
    expect(repo.items[0].content).toBe('Comprar café')

    // Photo with #bancos and NO extra text saves image-only item in Bancos without changing activeCategoryId
    const photoEvent: IncomingEvent = {
      provider: 'telegram',
      externalChatId: 'chat-1',
      externalUserId: 'tg-1',
      kind: 'image',
      text: '#bancos',
      media: { fileId: 'photo-1', mimeType: 'image/jpeg', fileSize: 1024 },
    }
    const r2 = await engine.handleEvent(photoEvent, mockAdapter)
    expect(r2?.text).toContain('Bancos')
    expect(repo.items[1].categoryId).toBe(catBancos.id)
    expect(repo.items[1].content).toBe('')
    expect(repo.items[1].imagePath).toMatch(/^user-1\//)
    expect(repo.connections[0].activeCategoryId).toBe(catGeneral.id)
  })

  it('handles Reply Keyboard buttons, /ver, /nueva, and inline pending captures', async () => {
    const repo = new InMemoryBotRepository()
    const catGeneral = await repo.createCategory('user-1', 'General')
    repo.connections.push({
      id: 'conn-1',
      userId: 'user-1',
      provider: 'telegram',
      externalChatId: 'chat-1',
      externalUsername: 'alice',
      activeCategoryId: null,
    })

    const engine = new BotEngine(repo)

    // Sending text with no active category prompts inline category buttons
    const promptReply = await engine.handleEvent(makeTextEvent('Nota sin categoría'), mockAdapter)
    expect(promptReply?.inlineActions?.length).toBeGreaterThan(0)
    expect(repo.pending).toHaveLength(1)

    // Tapping inline save button commits the pending capture
    const pendingId = repo.pending[0].id
    const saveAction: IncomingEvent = {
      provider: 'telegram',
      externalChatId: 'chat-1',
      externalUserId: 'tg-1',
      kind: 'action',
      action: {
        raw: `save:${pendingId}:${catGeneral.id}`,
        type: 'save',
        args: [pendingId, catGeneral.id],
        callbackId: 'cb-99',
      },
    }
    const savedReply = await engine.handleEvent(saveAction, mockAdapter)
    expect(savedReply?.text).toContain('General')
    expect(repo.items).toHaveLength(1)
    expect(repo.items[0].content).toBe('Nota sin categoría')

    // Tapping persistent "📋 Ver notas" lists saved items
    const viewReply = await engine.handleEvent(makeTextEvent('📋 Ver notas'), mockAdapter)
    expect(viewReply?.text).toContain('Nota sin categoría')

    // Creating a new category via /nueva activates it
    const newCatReply = await engine.handleEvent(makeTextEvent('/nueva Trabajo'), mockAdapter)
    expect(newCatReply?.text).toContain('Trabajo')
    expect(repo.categories).toHaveLength(2)
  })

  it('includes signed image URLs with captions when running /ver or view callback', async () => {
    const repo = new InMemoryBotRepository()
    const catGeneral = await repo.createCategory('user-1', 'General')
    repo.connections.push({
      id: 'conn-1',
      userId: 'user-1',
      provider: 'telegram',
      externalChatId: 'chat-1',
      externalUsername: 'alice',
      activeCategoryId: catGeneral.id,
    })

    await repo.createItem({
      userId: 'user-1',
      categoryId: catGeneral.id,
      content: 'Solo texto',
    })
    await repo.createItem({
      userId: 'user-1',
      categoryId: catGeneral.id,
      content: '',
      imagePath: 'user-1/foto-1.jpg',
    })
    await repo.createItem({
      userId: 'user-1',
      categoryId: catGeneral.id,
      content: 'Recibo de luz',
      imagePath: 'user-1/foto-2.png',
    })

    const engine = new BotEngine(repo)
    const reply = await engine.handleEvent(makeTextEvent('/ver'), mockAdapter)

    expect(reply?.text).toContain('1. Solo texto')
    expect(reply?.text).toContain('2. 🖼️ [Imagen guardada]')
    expect(reply?.text).toContain('3. 🖼️ Recibo de luz')
    expect(reply?.images).toEqual([
      {
        url: 'https://signed.example.com/user-1/foto-1.jpg',
        caption: '2. 📌 General',
      },
      {
        url: 'https://signed.example.com/user-1/foto-2.png',
        caption: '3. Recibo de luz',
      },
    ])

    // Inline "view:<categoryId>" callback also includes images
    const cbReply = await engine.handleEvent(
      {
        provider: 'telegram',
        externalChatId: 'chat-1',
        externalUserId: 'tg-1',
        kind: 'action',
        action: {
          raw: `view:${catGeneral.id}`,
          type: 'view',
          args: [catGeneral.id],
          callbackId: 'cb-view',
        },
      },
      mockAdapter,
    )
    expect(cbReply?.images).toHaveLength(2)
  })
})
