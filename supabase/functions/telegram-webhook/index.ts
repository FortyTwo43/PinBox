import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.4'
import { ProviderRegistry } from '../_shared/bot/adapters/messaging-adapter.ts'
import { TelegramAdapter } from '../_shared/bot/adapters/telegram.adapter.ts'
import { BotEngine } from '../_shared/bot/bot.engine.ts'
import { SupabaseBotRepository } from '../_shared/bot/supabase.repository.ts'

const SUPABASE_URL = Deno.env.get('SUPABASE_URL') ?? ''
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
const TELEGRAM_BOT_TOKEN = Deno.env.get('TELEGRAM_BOT_TOKEN') ?? ''
const TELEGRAM_WEBHOOK_SECRET = Deno.env.get('TELEGRAM_WEBHOOK_SECRET') ?? undefined

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false },
})

const registry = new ProviderRegistry().register(
  new TelegramAdapter({
    botToken: TELEGRAM_BOT_TOKEN,
    webhookSecret: TELEGRAM_WEBHOOK_SECRET,
  }),
)

const repo = new SupabaseBotRepository(supabase)
const engine = new BotEngine(repo)

Deno.serve(async (req: Request): Promise<Response> => {
  const adapter = registry.get('telegram')

  if (req.method === 'GET') {
    const challenge = adapter.handleChallenge?.(req)
    return challenge ?? new Response('PinBox Telegram webhook active', { status: 200 })
  }

  if (req.method !== 'POST') {
    return new Response('Method Not Allowed', { status: 405 })
  }

  const isValid = await adapter.verifyWebhook(req)
  if (!isValid) {
    return new Response('Unauthorized', { status: 401 })
  }

  try {
    const body = await req.json()
    const event = adapter.parseIncoming(body)

    if (!event) {
      return new Response(JSON.stringify({ ok: true, ignored: true }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    const reply = await engine.handleEvent(event, adapter)

    if (event.kind === 'action' && event.action?.callbackId) {
      await adapter.acknowledgeAction?.(event.action.callbackId, reply?.actionToast)
    }

    if (reply) {
      await adapter.sendMessage(event.externalChatId, reply)
    }

    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    })
  } catch (err) {
    console.error('[telegram-webhook] error:', err)
    // Return 200 so Telegram does not infinitely retry malformed updates
    return new Response(JSON.stringify({ ok: false }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    })
  }
})
