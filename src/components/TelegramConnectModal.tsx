import { useCallback, useEffect, useState } from 'react'
import {
  Check,
  Copy,
  ExternalLink,
  Link2,
  Loader2,
  RefreshCw,
  Send,
  Unlink,
  X,
} from 'lucide-react'
import { supabase } from '../lib/supabase'
import type { Category, MessagingConnection } from '../types/database'
import {
  buildTelegramDeepLink,
  formatLinkCode,
  generateLinkCode,
  LINK_CODE_TTL_MINUTES,
} from '../utils/botLink'
import { Pushpin } from './Pushpin'

interface TelegramConnectModalProps {
  open: boolean
  userId: string | null
  categories: Category[]
  onClose: () => void
}

const BOT_USERNAME = import.meta.env.VITE_TELEGRAM_BOT_USERNAME as string | undefined

export function TelegramConnectModal({
  open,
  userId,
  categories,
  onClose,
}: TelegramConnectModalProps) {
  const [connection, setConnection] = useState<MessagingConnection | null>(null)
  const [loading, setLoading] = useState(false)
  const [generating, setGenerating] = useState(false)
  const [disconnecting, setDisconnecting] = useState(false)
  const [activeCode, setActiveCode] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const loadConnection = useCallback(async () => {
    if (!userId) return
    setLoading(true)
    setError(null)

    const { data, error: fetchError } = await supabase
      .from('messaging_connections')
      .select('*')
      .eq('user_id', userId)
      .eq('provider', 'telegram')
      .maybeSingle()

    if (fetchError) {
      setError('No se pudo consultar el estado de Telegram. Verifica que la migración esté aplicada.')
      setLoading(false)
      return
    }

    setConnection(data)
    if (data) {
      setActiveCode(null)
    }
    setLoading(false)
  }, [userId])

  useEffect(() => {
    if (!open) return
    void loadConnection()
  }, [open, loadConnection])

  useEffect(() => {
    if (!open) return
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  if (!open) return null

  const activeCategoryName =
    categories.find((c) => c.id === connection?.active_category_id)?.name ?? null

  const deepLink = activeCode ? buildTelegramDeepLink(BOT_USERNAME, activeCode) : null

  async function handleGenerateCode() {
    if (!userId) return
    setGenerating(true)
    setError(null)
    setCopied(false)

    // Invalidate any previous unused Telegram link codes for this user
    await supabase
      .from('messaging_link_codes')
      .delete()
      .eq('user_id', userId)
      .eq('provider', 'telegram')
      .is('used_at', null)

    const code = generateLinkCode()
    const expiresAt = new Date(Date.now() + LINK_CODE_TTL_MINUTES * 60_000).toISOString()

    const { error: insertError } = await supabase.from('messaging_link_codes').insert({
      code,
      user_id: userId,
      provider: 'telegram',
      expires_at: expiresAt,
    })

    setGenerating(false)

    if (insertError) {
      setError('No pudimos generar el código. Intenta nuevamente.')
      return
    }

    setActiveCode(code)
  }

  async function handleCopyCommand() {
    if (!activeCode) return
    try {
      await navigator.clipboard.writeText(`/vincular ${activeCode}`)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setError('No se pudo copiar al portapapeles.')
    }
  }

  async function handleDisconnect() {
    if (!connection) return
    setDisconnecting(true)
    setError(null)

    const { error: deleteError } = await supabase
      .from('messaging_connections')
      .delete()
      .eq('id', connection.id)

    setDisconnecting(false)

    if (deleteError) {
      setError('No se pudo desconectar Telegram. Intenta nuevamente.')
      return
    }

    setConnection(null)
    setActiveCode(null)
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C1917]/40 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="telegram-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="paper-grain relative w-full max-w-lg rounded-[3px] border border-[#CFC2AA] bg-[#FFFDF7] shadow-2xl">
        <span className="pointer-events-none absolute -top-2.5 left-1/2 z-20 -translate-x-1/2">
          <Pushpin color="#3B82F6" highlight="#DBEAFE" />
        </span>

        <div className="h-6 w-full border-b border-black/[0.06] bg-[#EFF6FF]/80" aria-hidden="true" />

        <div className="p-6 pb-7">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#BFDBFE] bg-[#EFF6FF] text-[#2563EB]">
                <Send className="h-4 w-4" />
              </span>
              <div>
                <h2
                  id="telegram-modal-title"
                  className="font-display text-xl font-bold text-[#1C1917]"
                >
                  Conectar con Telegram
                </h2>
                <p className="text-xs text-[#57534E]">
                  Envía notas y fotos desde Telegram directo a tu pizarrón en tiempo real.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar ventana"
              className="cursor-pointer rounded-lg p-1.5 text-[#57534E] transition-colors hover:bg-black/[0.06] hover:text-[#1C1917]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {error && (
            <div
              role="alert"
              className="mt-4 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-xs font-medium text-[#B91C1C]"
            >
              {error}
            </div>
          )}

          {loading ? (
            <div className="flex items-center justify-center gap-2 py-10 text-sm text-[#57534E]">
              <Loader2 className="h-4 w-4 animate-spin" />
              Consultando conexión...
            </div>
          ) : connection ? (
            <div className="mt-5 space-y-4">
              <div className="rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] p-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold tracking-wide text-[#166534] uppercase">
                      Chat conectado
                    </p>
                    <p className="mt-0.5 font-mono-data text-sm font-medium text-[#1C1917]">
                      {connection.external_username
                        ? `@${connection.external_username}`
                        : `Chat #${connection.external_chat_id}`}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void loadConnection()}
                    title="Actualizar estado"
                    className="cursor-pointer rounded-md p-1.5 text-[#166534] transition-colors hover:bg-[#DCFCE7]"
                  >
                    <RefreshCw className="h-4 w-4" />
                  </button>
                </div>
                {activeCategoryName && (
                  <p className="mt-2 text-xs text-[#15803D]">
                    Categoría activa en el bot: <strong>{activeCategoryName}</strong>
                  </p>
                )}
              </div>

              <div className="rounded-lg border border-[#E5DCCB] bg-[#FAF6EE] p-3.5 text-xs text-[#44403C]">
                <p className="mb-2 font-semibold text-[#1C1917]">Atajos rápidos en Telegram:</p>
                <ul className="space-y-1 font-mono-data text-[11px]">
                  <li>• Botones inferiores → cambia tu categoría activa en 1 toque</li>
                  <li>• #categoria texto → guarda puntual sin cambiar la activa</li>
                  <li>• /usar, /ver, /cats, /nueva, /ayuda</li>
                </ul>
              </div>

              <div className="flex items-center justify-between pt-1">
                <button
                  type="button"
                  disabled={disconnecting}
                  onClick={() => void handleDisconnect()}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2 text-xs font-semibold text-[#B91C1C] transition-colors hover:bg-[#FEE2E2] disabled:opacity-50"
                >
                  {disconnecting ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Unlink className="h-3.5 w-3.5" />
                  )}
                  Desconectar Telegram
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="cursor-pointer rounded-lg bg-[#1C1917] px-4 py-2 text-xs font-semibold text-[#FFFDF7] hover:bg-[#292524]"
                >
                  Listo
                </button>
              </div>
            </div>
          ) : (
            <div className="mt-5 space-y-4">
              {!activeCode ? (
                <div className="rounded-lg border border-[#E5DCCB] bg-[#FAF6EE] p-4 text-sm text-[#44403C]">
                  <p>
                    Vincula tu chat una sola vez con un código temporal de 8 caracteres. Una vez
                    vinculado, la conexión es <strong>permanente</strong> hasta que decidas
                    desconectarla.
                  </p>
                  <button
                    type="button"
                    disabled={generating}
                    onClick={() => void handleGenerateCode()}
                    className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#1C1917] px-4 py-2 text-xs font-semibold text-[#FFFDF7] transition-colors hover:bg-[#292524] disabled:opacity-50"
                  >
                    {generating ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Link2 className="h-3.5 w-3.5" />
                    )}
                    Generar código de vinculación
                  </button>
                </div>
              ) : (
                <div className="space-y-3 rounded-lg border border-[#BFDBFE] bg-[#EFF6FF]/60 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#1E3A8A]">
                      Código válido por {LINK_CODE_TTL_MINUTES} minutos (un solo uso)
                    </span>
                    <button
                      type="button"
                      disabled={generating}
                      onClick={() => void handleGenerateCode()}
                      className="cursor-pointer text-xs font-medium text-[#2563EB] hover:underline disabled:opacity-50"
                    >
                      Generar otro
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-2 rounded-lg border border-[#BFDBFE] bg-white px-3.5 py-2.5">
                    <code className="font-mono-data text-base font-bold tracking-wider text-[#1C1917]">
                      {formatLinkCode(activeCode)}
                    </code>
                    <button
                      type="button"
                      onClick={() => void handleCopyCommand()}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#D4C7B0] bg-[#FAF6EE] px-2.5 py-1 text-xs font-medium text-[#1C1917] hover:bg-[#EFE7D8]"
                    >
                      {copied ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-[#16A34A]" />
                          Copiado
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          Copiar comando
                        </>
                      )}
                    </button>
                  </div>

                  <p className="text-xs text-[#44403C]">
                    Envía{' '}
                    <code className="rounded bg-white px-1.5 py-0.5 font-mono-data text-[#1C1917]">
                      /vincular {activeCode}
                    </code>{' '}
                    a tu bot de Telegram
                    {deepLink ? ' o ábrelo directo con 1 clic:' : '.'}
                  </p>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {deepLink && (
                      <a
                        href={deepLink}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1D4ED8]"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        Abrir en Telegram
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => void loadConnection()}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#CBBFA8] bg-white px-3 py-2 text-xs font-semibold text-[#1C1917] hover:bg-[#FAF6EE]"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      Ya lo vinculé
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="paper-curl-corner" aria-hidden="true" />
      </div>
    </div>
  )
}
