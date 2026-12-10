import { useState } from 'react'
import { Check, Copy, ExternalLink, Pin, PinOff, Trash2 } from 'lucide-react'
import type { Item } from '../types/database'
import { extractFirstHttpUrl } from '../utils/links'

interface ItemRowProps {
  item: Item
  accentColor: string
  onTogglePin: (item: Item) => Promise<void>
  onDelete: (itemId: string) => Promise<void>
}

function formatShortDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat('es-ES', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso))
  } catch {
    return ''
  }
}

export function ItemRow({ item, accentColor, onTogglePin, onDelete }: ItemRowProps) {
  const [copied, setCopied] = useState(false)
  const [busy, setBusy] = useState(false)

  const detectedUrl = extractFirstHttpUrl(item.content)

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(item.content)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      // Fallback silencioso si el navegador restringe el portapapeles
    }
  }

  async function handlePinClick() {
    if (busy) return
    setBusy(true)
    await onTogglePin(item)
    setBusy(false)
  }

  async function handleDeleteClick() {
    if (busy) return
    setBusy(true)
    await onDelete(item.id)
    setBusy(false)
  }

  return (
    <li
      className={`rounded-lg border p-3.5 transition-colors ${
        item.is_pinned
          ? 'border-[#D4D4CC] bg-[#FAFAF7]'
          : 'border-[#EAEAE4] bg-white hover:border-[#D4D4CC]'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          {item.is_pinned && (
            <span
              className="mb-1.5 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold"
              style={{
                backgroundColor: `${accentColor}1A`,
                color: '#18181B',
              }}
            >
              <Pin className="h-3 w-3" style={{ color: accentColor }} />
              Fijada
            </span>
          )}

          <p
            className={`break-words whitespace-pre-wrap text-sm leading-relaxed text-[#18181B] ${
              detectedUrl ? 'font-mono-data text-[13px]' : ''
            }`}
          >
            {item.content}
          </p>

          <p className="mt-2 font-mono-data text-[11px] text-[#71717A]">
            {formatShortDate(item.created_at)}
          </p>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-[#F1F1EC] pt-2.5">
        <button
          type="button"
          onClick={handlePinClick}
          disabled={busy}
          title={item.is_pinned ? 'Desfijar nota' : 'Fijar arriba'}
          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors disabled:opacity-50 ${
            item.is_pinned
              ? 'bg-[#18181B] text-white hover:bg-[#27272A]'
              : 'bg-[#F4F4F0] text-[#3F3F46] hover:bg-[#E7E7E0] hover:text-[#18181B]'
          }`}
        >
          {item.is_pinned ? (
            <>
              <PinOff className="h-3.5 w-3.5" />
              Desfijar
            </>
          ) : (
            <>
              <Pin className="h-3.5 w-3.5" />
              Fijar
            </>
          )}
        </button>

        <button
          type="button"
          onClick={handleCopy}
          title="Copiar al portapapeles"
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-[#F4F4F0] px-2.5 py-1.5 text-xs font-medium text-[#3F3F46] transition-colors hover:bg-[#E7E7E0] hover:text-[#18181B]"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-[#2f855a]" />
              Copiado
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              Copiar
            </>
          )}
        </button>

        {detectedUrl && (
          <a
            href={detectedUrl}
            target="_blank"
            rel="noopener noreferrer"
            title="Abrir enlace en una pestaña nueva"
            className="inline-flex items-center gap-1.5 rounded-md bg-[#EFF6FF] px-2.5 py-1.5 text-xs font-medium text-[#1D4ED8] transition-colors hover:bg-[#DBEAFE]"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Abrir enlace
          </a>
        )}

        <button
          type="button"
          onClick={handleDeleteClick}
          disabled={busy}
          title="Eliminar nota"
          className="ml-auto inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-1.5 text-xs font-medium text-[#71717A] transition-colors hover:bg-[#FEF2F2] hover:text-[#B91C1C] disabled:opacity-50"
        >
          <Trash2 className="h-3.5 w-3.5" />
          Eliminar
        </button>
      </div>
    </li>
  )
}
