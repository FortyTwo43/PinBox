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

  it('sends each note individually in order, pairing image+text in sendPhoto with inline button on last item', async () => {
    const calls: Array<{ endpoint: string; body: Record<string, unknown> }> = []
    const mockFetch: typeof fetch = async (input, init) => {
      const endpoint = String(input).split('/').pop() ?? ''
      calls.push({
        endpoint,
        body: JSON.parse(String(init?.body ?? '{}')) as Record<string, unknown>,
      })
      return new Response(JSON.stringify({ ok: true }), { status: 200 })
    }

    const customAdapter = new TelegramAdapter({
      botToken: 'test-token',
      fetchFn: mockFetch,
    })

    await customAdapter.sendMessage('12345', {
      text: '📌 General (1–3 de 6)',
      messages: [
        { text: 'Nota de texto', disableNotification: true },
        { imageUrl: 'https://signed.example.com/only.jpg', disableNotification: true },
        {
          imageUrl: 'https://signed.example.com/with-text.png',
          text: 'Recibo de luz',
          disableNotification: true,
          inlineActions: [[{ label: '⬇️ Ver más (3 restantes)', data: 'view:cat-1:3' }]],
        },
      ],
    })

    expect(calls).toHaveLength(4)
    expect(calls[0].endpoint).toBe('sendMessage')
    expect(calls[0].body.text).toBe('📌 General (1–3 de 6)')

    expect(calls[1].endpoint).toBe('sendMessage')
    expect(calls[1].body).toEqual({
      chat_id: '12345',
      text: 'Nota de texto',
      disable_web_page_preview: true,
      disable_notification: true,
    })

    expect(calls[2].endpoint).toBe('sendPhoto')
    expect(calls[2].body).toEqual({
      chat_id: '12345',
      photo: 'https://signed.example.com/only.jpg',
      disable_notification: true,
    })

    expect(calls[3].endpoint).toBe('sendPhoto')
    expect(calls[3].body).toEqual({
      chat_id: '12345',
      photo: 'https://signed.example.com/with-text.png',
      caption: 'Recibo de luz',
      disable_notification: true,
      reply_markup: {
        inline_keyboard: [[{ text: '⬇️ Ver más (3 restantes)', callback_data: 'view:cat-1:3' }]],
      },
    })
  })

  it('falls back to sendDocument when sendPhoto fails and splits captions longer than 1024 chars', async () => {
    const calls: Array<{ endpoint: string; body: Record<string, unknown> }> = []
    const mockFetch: typeof fetch = async (input, init) => {
      const endpoint = String(input).split('/').pop() ?? ''
      const body = JSON.parse(String(init?.body ?? '{}')) as Record<string, unknown>
      calls.push({ endpoint, body })
      if (endpoint === 'sendPhoto' && body.photo === 'https://signed.example.com/a.gif') {
        return new Response('Bad Request', { status: 400 })
      }
      return new Response(JSON.stringify({ ok: true }), { status: 200 })
    }

    const customAdapter = new TelegramAdapter({
      botToken: 'test-token',
      fetchFn: mockFetch,
    })

    const longText = 'A'.repeat(1100)
    await customAdapter.sendMessage('12345', {
      text: '📌 General (2)',
      messages: [
        { imageUrl: 'https://signed.example.com/a.gif', text: 'Animado', disableNotification: true },
        {
          imageUrl: 'https://signed.example.com/long.jpg',
          text: longText,
          disableNotification: true,
          inlineActions: [[{ label: '⬇️ Ver más', data: 'view:cat-1:5' }]],
        },
      ],
    })

    expect(calls.map((c) => c.endpoint)).toEqual([
      'sendMessage', // header
      'sendPhoto', // fails for gif
      'sendDocument', // fallback for gif
      'sendPhoto', // first 1024 chars of long caption
      'sendMessage', // overflow text + inline button
    ])
    expect(String(calls[3].body.caption).length).toBe(1024)
    expect(calls[3].body.reply_markup).toBeUndefined()
    expect(calls[4].body.reply_markup).toEqual({
      inline_keyboard: [[{ text: '⬇️ Ver más', callback_data: 'view:cat-1:5' }]],
    })
  })
})
