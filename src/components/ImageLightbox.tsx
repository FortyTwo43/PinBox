import { useEffect } from 'react'
import { ExternalLink, X } from 'lucide-react'

interface ImageLightboxProps {
  src: string
  caption?: string
  onClose: () => void
}

export function ImageLightbox({ src, caption, onClose }: ImageLightboxProps) {
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#18181B]/80 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Vista ampliada de imagen"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="relative flex max-h-[90vh] max-w-4xl flex-col overflow-hidden rounded-xl border border-white/15 bg-[#18181B] shadow-2xl">
        <div className="flex items-center justify-between gap-4 border-b border-white/10 px-4 py-2.5">
          <p className="truncate text-xs text-[#D4D4D8]">
            {caption?.trim() ? caption : 'Imagen guardada en PinBox'}
          </p>
          <div className="flex items-center gap-1.5">
            <a
              href={src}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium text-[#E4E4E7] transition-colors hover:bg-white/10"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Abrir original
            </a>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar imagen"
              className="cursor-pointer rounded-md p-1.5 text-[#D4D4D8] transition-colors hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex items-center justify-center overflow-auto bg-black/40 p-3">
          <img
            src={src}
            alt={caption?.trim() || 'Imagen adjunta'}
            className="max-h-[78vh] w-auto max-w-full rounded-md object-contain"
          />
        </div>
      </div>
    </div>
  )
}
