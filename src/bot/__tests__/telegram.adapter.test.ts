import { describe, expect, it } from 'vitest'
import { TelegramAdapter } from '../../../supabase/functions/_shared/bot/adapters/telegram.adapter.ts'

describe('TelegramAdapter', () => {
  const adapter = new TelegramAdapter({
    botToken: 'test-token',
    webhookSecret: 'super-secret',
  })

  it('verifies X-Telegram-Bot-Api-Secret-Token header', async () => {
    const validReq = new Request('https://example.com', {
      method: 'POST',
      headers: { 'x-telegram-bot-api-secret-token': 'super-secret' },
    })
    const invalidReq = new Request('https://example.com', {
      method: 'POST',
      headers: { 'x-telegram-bot-api-secret-token': 'wrong' },
    })

    expect(await adapter.verifyWebhook(validReq)).toBe(true)
    expect(await adapter.verifyWebhook(invalidReq)).toBe(false)
  })

  it('parses text, photo (largest size), and callback_query updates into IncomingEvent', () => {
    const textEvent = adapter.parseIncoming({
      message: {
        message_id: 10,
        chat: { id: 12345 },
        from: { id: 99, username: 'oscar' },
        text: '#bancos CLABE 999',
      },
    })
    expect(textEvent).toEqual({
      provider: 'telegram',
      externalChatId: '12345',
      externalUserId: '99',
      externalUsername: 'oscar',
      kind: 'text',
      text: '#bancos CLABE 999',
    })

    const photoEvent = adapter.parseIncoming({
      message: {
        message_id: 11,
        chat: { id: 12345 },
        from: { id: 99 },
        caption: '#bancos',
        photo: [
          { file_id: 'small-id', file_size: 1024 },
          { file_id: 'large-id', file_size: 80_000 },
        ],
      },
    })
    expect(photoEvent?.kind).toBe('image')
    expect(photoEvent?.media?.fileId).toBe('large-id')
    expect(photoEvent?.text).toBe('#bancos')

    const actionEvent = adapter.parseIncoming({
      callback_query: {
        id: 'cb-1',
        from: { id: 99 },
        message: { message_id: 12, chat: { id: 12345 } },
        data: 'save:pend-1:cat-2',
      },
    })
    expect(actionEvent?.kind).toBe('action')
    expect(actionEvent?.action?.type).toBe('save')
    expect(actionEvent?.action?.args).toEqual(['pend-1', 'cat-2'])
    expect(actionEvent?.action?.callbackId).toBe('cb-1')
  })

  it('maps OutgoingMessage to Telegram inline_keyboard or reply_keyboard', () => {
    const inlinePayload = adapter.buildSendMessagePayload('12345', {
      text: 'Elige:',
      inlineActions: [[{ label: 'General', data: 'use:c1' }]],
    })
    expect(inlinePayload.reply_markup).toEqual({
      inline_keyboard: [[{ text: 'General', callback_data: 'use:c1' }]],
    })

    const keyboardPayload = adapter.buildSendMessagePayload('12345', {
      text: 'Listo',
      persistentMenu: [['📌 General'], ['📋 Ver notas']],
    })
    expect(keyboardPayload.reply_markup).toEqual({
      keyboard: [[{ text: '📌 General' }], [{ text: '📋 Ver notas' }]],
      resize_keyboard: true,
      is_persistent: true,
    })
  })

  it('sends single image via sendPhoto and multiple images via sendMediaGroup', async () => {
    const calls: Array<{ url: string; body: Record<string, unknown> }> = []
    const mockFetch: typeof fetch = async (input, init) => {
      calls.push({
        url: String(input),
        body: JSON.parse(String(init?.body ?? '{}')) as Record<string, unknown>,
      })
      return new Response(JSON.stringify({ ok: true }), { status: 200 })
    }

    const customAdapter = new TelegramAdapter({
      botToken: 'test-token',
      fetchFn: mockFetch,
    })

    await customAdapter.sendMessage('12345', {
      text: '📌 General (1)\n\n1. 🖼️ [Imagen guardada]',
      images: [{ url: 'https://signed.example.com/a.jpg', caption: '1. 📌 General' }],
    })

    expect(calls).toHaveLength(2)
    expect(calls[0].url).toContain('/sendMessage')
    expect(calls[1].url).toContain('/sendPhoto')
    expect(calls[1].body).toEqual({
      chat_id: '12345',
      photo: 'https://signed.example.com/a.jpg',
      caption: '1. 📌 General',
    })

    calls.length = 0

    await customAdapter.sendMessage('12345', {
      text: '📌 General (2)',
      images: [
        { url: 'https://signed.example.com/a.jpg', caption: '1. Foto A' },
        { url: 'https://signed.example.com/b.png', caption: '2. Foto B' },
      ],
    })

    expect(calls).toHaveLength(2)
    expect(calls[0].url).toContain('/sendMessage')
    expect(calls[1].url).toContain('/sendMediaGroup')
    expect(calls[1].body).toEqual({
      chat_id: '12345',
      media: [
        { type: 'photo', media: 'https://signed.example.com/a.jpg', caption: '1. Foto A' },
        { type: 'photo', media: 'https://signed.example.com/b.png', caption: '2. Foto B' },
      ],
    })
  })

  it('falls back to sendPhoto and sendDocument when sendMediaGroup or sendPhoto fails', async () => {
    const calledEndpoints: string[] = []
    const mockFetch: typeof fetch = async (input) => {
      const url = String(input)
      const endpoint = url.split('/').pop() ?? ''
      calledEndpoints.push(endpoint)
      if (endpoint === 'sendMediaGroup' || endpoint === 'sendPhoto') {
        return new Response('Bad Request', { status: 400 })
      }
      return new Response(JSON.stringify({ ok: true }), { status: 200 })
    }

    const customAdapter = new TelegramAdapter({
      botToken: 'test-token',
      fetchFn: mockFetch,
    })

    await customAdapter.sendMessage('12345', {
      text: '📌 General (2)',
      images: [
        { url: 'https://signed.example.com/a.gif', caption: '1. Gif' },
        { url: 'https://signed.example.com/b.webp', caption: '2. Webp' },
      ],
    })

    expect(calledEndpoints).toEqual([
      'sendMessage',
      'sendMediaGroup',
      'sendPhoto',
      'sendDocument',
      'sendPhoto',
      'sendDocument',
    ])
  })
})
