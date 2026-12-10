import { useEffect, useState } from 'react'
import { Check, Copy, ExternalLink, Image as ImageIcon, Pin, PinOff, Trash2 } from 'lucide-react'
import { getSignedImageUrl } from '../lib/storage'
import type { Item } from '../types/database'
import { extractFirstHttpUrl } from '../utils/links'
import { getPaperPalette } from '../utils/paperTheme'
import { ImageLightbox } from './ImageLightbox'

interface ItemRowProps {
  item: Item
  accentColor: string
  onTogglePin: (item: Item) => Promise<void>
  onDelete: (item: Item) => Promise<void>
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
  const [imageUrl, setImageUrl] = useState<string | null>(null)
  const [loadingImage, setLoadingImage] = useState(Boolean(item.image_path))
  const [lightboxOpen, setLightboxOpen] = useState(false)

  const trimmedText = item.content.trim()
  const detectedUrl = trimmedText ? extractFirstHttpUrl(trimmedText) : null
  const palette = getPaperPalette(accentColor)

  useEffect(() => {
    let active = true
    if (!item.image_path) {
      setImageUrl(null)
      setLoadingImage(false)
      return
    }

    setLoadingImage(true)
    getSignedImageUrl(item.image_path).then((url) => {
      if (!active) return
      setImageUrl(url)
      setLoadingImage(false)
    })

    return () => {
      active = false
    }
  }, [item.image_path])

  async function handleCopy() {
    if (!trimmedText) return
    try {
      await navigator.clipboard.writeText(trimmedText)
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
    await onDelete(item)
    setBusy(false)
  }

  return (
    <>
      <li
        style={
          item.is_pinned
            ? { backgroundColor: palette.paperBg, borderColor: palette.borderColor }
            : undefined
        }
        className={`rounded-lg border p-3.5 shadow-[0_2px_6px_-3px_rgba(42,31,19,0.12)] transition-colors ${
          item.is_pinned
            ? ''
            : 'border-[#E2D8C7] bg-[#FFFDF8] hover:border-[#CBBFA8]'
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            {item.is_pinned && (
              <span
                className="mb-1.5 inline-flex items-center gap-1 rounded-full border border-black/10 px-2 py-0.5 text-[11px] font-semibold text-[#1C1917]"
                style={{ backgroundColor: palette.badgeBg }}
              >
                <Pin className="h-3 w-3" style={{ color: palette.pinColor }} />
                Fijada
              </span>
            )}

            {trimmedText && (
              <p
                className={`break-words whitespace-pre-wrap text-sm leading-relaxed text-[#1C1917] ${
                  detectedUrl ? 'font-mono-data text-[13px]' : ''
                }`}
              >
                {trimmedText}
              </p>
            )}

            {item.image_path && (
              <div className={trimmedText ? 'mt-2.5' : ''}>
                {loadingImage ? (
                  <div className="h-36 w-full animate-pulse rounded-lg border border-[#E2D8C7] bg-[#F3ECE0]" />
                ) : imageUrl ? (
                  <button
                    type="button"
                    onClick={() => setLightboxOpen(true)}
                    className="group relative block w-full cursor-zoom-in overflow-hidden rounded-lg border border-[#D8CEBC] bg-[#FFFDF7] p-1 shadow-2xs"
                    title="Clic para ampliar imagen"
                  >
                    <img
                      src={imageUrl}
                      alt={trimmedText || 'Imagen guardada'}
                      loading="lazy"
                      className="max-h-60 w-full rounded-[5px] object-cover transition-transform duration-200 group-hover:scale-[1.01]"
                    />
                  </button>
                ) : (
                  <div className="flex items-center gap-2 rounded-lg border border-dashed border-[#D4C7B0] bg-[#FAF5EB] px-3 py-2 text-xs text-[#57534E]">
                    <ImageIcon className="h-4 w-4" />
                    No se pudo cargar la imagen.
                  </div>
                )}
              </div>
            )}

            <p className="mt-2 font-mono-data text-[11px] text-[#78716C]">
              {formatShortDate(item.created_at)}
            </p>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-black/[0.07] pt-2.5">
          <button
            type="button"
            onClick={handlePinClick}
            disabled={busy}
            title={item.is_pinned ? 'Desfijar nota' : 'Fijar arriba'}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors disabled:opacity-50 ${
              item.is_pinned
                ? 'bg-[#1C1917] text-[#FFFDF7] hover:bg-[#292524]'
                : 'bg-[#F3ECE0] text-[#44403C] hover:bg-[#E7DEC9] hover:text-[#1C1917]'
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

          {trimmedText && (
            <button
              type="button"
              onClick={handleCopy}
              title="Copiar texto al portapapeles"
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-[#F3ECE0] px-2.5 py-1.5 text-xs font-medium text-[#44403C] transition-colors hover:bg-[#E7DEC9] hover:text-[#1C1917]"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#166534]" />
                  Copiado
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Copiar
                </>
              )}
            </button>
          )}

          {imageUrl && (
            <button
              type="button"
              onClick={() => setLightboxOpen(true)}
              title="Ampliar imagen"
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-[#F3ECE0] px-2.5 py-1.5 text-xs font-medium text-[#44403C] transition-colors hover:bg-[#E7DEC9] hover:text-[#1C1917]"
            >
              <ImageIcon className="h-3.5 w-3.5" />
              Ver imagen
            </button>
          )}

          {detectedUrl && (
            <a
              href={detectedUrl}
              target="_blank"
              rel="noopener noreferrer"
              title="Abrir enlace en una pestaña nueva"
              className="inline-flex items-center gap-1.5 rounded-md bg-[#E0EEFF] px-2.5 py-1.5 text-xs font-medium text-[#1D4ED8] transition-colors hover:bg-[#CFE4FF]"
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
            className="ml-auto inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-1.5 text-xs font-medium text-[#78716C] transition-colors hover:bg-[#FEF2F2] hover:text-[#B91C1C] disabled:opacity-50"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Eliminar
          </button>
        </div>
      </li>

      {lightboxOpen && imageUrl && (
        <ImageLightbox
          src={imageUrl}
          caption={trimmedText}
          onClose={() => setLightboxOpen(false)}
        />
      )}
    </>
  )
}
