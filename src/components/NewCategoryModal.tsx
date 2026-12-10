import { useEffect, useState, type FormEvent } from 'react'
import { Loader2, X } from 'lucide-react'
import { CATEGORY_COLORS, DEFAULT_CATEGORY_COLOR } from '../constants/colors'
import { getPaperPalette } from '../utils/paperTheme'
import { Pushpin } from './Pushpin'

interface NewCategoryModalProps {
  open: boolean
  onClose: () => void
  onCreate: (name: string, color: string) => Promise<string | null>
}

export function NewCategoryModal({ open, onClose, onCreate }: NewCategoryModalProps) {
  const [name, setName] = useState('')
  const [color, setColor] = useState(DEFAULT_CATEGORY_COLOR)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const previewPalette = getPaperPalette(color)

  useEffect(() => {
    if (!open) return
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  if (!open) return null

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) {
      setError('Escribe un nombre para la nota.')
      return
    }

    setSaving(true)
    setError(null)
    const errMsg = await onCreate(trimmed, color)
    setSaving(false)

    if (errMsg) {
      setError(errMsg)
      return
    }

    setName('')
    setColor(DEFAULT_CATEGORY_COLOR)
    onClose()
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C1917]/40 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="new-category-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        className="paper-grain relative w-full max-w-md rounded-[3px] border shadow-2xl transition-colors duration-200"
        style={{
          backgroundColor: previewPalette.paperBg,
          borderColor: previewPalette.borderColor,
        }}
      >
        {/* Chincheta superior del color elegido */}
        <span className="pointer-events-none absolute -top-2.5 left-1/2 z-20 -translate-x-1/2">
          <Pushpin color={previewPalette.pinColor} highlight={previewPalette.pinHighlight} />
        </span>

        <div
          className="h-6 w-full border-b border-black/[0.06] transition-colors duration-200"
          style={{ backgroundColor: previewPalette.adhesiveBg }}
          aria-hidden="true"
        />

        <div className="p-6 pb-8">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2
                id="new-category-title"
                className="font-note text-2xl font-bold text-[#1C1917]"
              >
                {name.trim() || 'Nueva nota'}
              </h2>
              <p className="mt-1 text-sm text-[#44403C]">
                Elige el título y el tono del papel para clavarla en tu pizarra.
              </p>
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

          <form onSubmit={handleSubmit} className="mt-5 space-y-5">
            <div>
              <label
                htmlFor="category-name"
                className="mb-1.5 block text-sm font-semibold text-[#1C1917]"
              >
                Título de la categoría
              </label>
              <input
                id="category-name"
                type="text"
                autoFocus
                maxLength={60}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ej. Datos Bancarios, Clases, Links..."
                className="w-full rounded-lg border border-black/15 bg-white/80 px-3.5 py-2.5 text-sm text-[#1C1917] placeholder:text-[#78716C] focus:border-[#1C1917] focus:bg-white"
              />
            </div>

            <div>
              <span className="mb-2 block text-sm font-semibold text-[#1C1917]">
                Tono del papel y chincheta
              </span>
              <div className="flex flex-wrap items-center gap-2.5">
                {CATEGORY_COLORS.map((swatch) => {
                  const selected = color.toLowerCase() === swatch.hex.toLowerCase()
                  const swatchPaper = getPaperPalette(swatch.hex)
                  return (
                    <button
                      key={swatch.hex}
                      type="button"
                      onClick={() => setColor(swatch.hex)}
                      title={swatch.name}
                      aria-label={`Color ${swatch.name}`}
                      aria-pressed={selected}
                      className={`relative flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-black/15 transition-transform hover:scale-105 ${
                        selected ? 'ring-2 ring-[#1C1917] ring-offset-2' : ''
                      }`}
                      style={{ backgroundColor: swatchPaper.adhesiveBg }}
                    >
                      <span
                        className="h-3 w-3 rounded-full"
                        style={{ backgroundColor: swatch.hex }}
                      />
                    </button>
                  )
                })}

                <label
                  title="Elegir color personalizado"
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-black/15 bg-white/80 px-2.5 py-1 font-mono-data text-xs text-[#1C1917] hover:bg-white"
                >
                  <input
                    type="color"
                    value={color}
                    onChange={(e) => setColor(e.target.value)}
                    className="h-4 w-4 cursor-pointer border-0 bg-transparent p-0"
                  />
                  {color.toUpperCase()}
                </label>
              </div>
            </div>

            {error && (
              <p role="alert" className="text-sm font-medium text-[#B91C1C]">
                {error}
              </p>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="cursor-pointer rounded-lg px-4 py-2 text-sm font-medium text-[#44403C] transition-colors hover:bg-black/[0.06] hover:text-[#1C1917]"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#1C1917] px-4 py-2 text-sm font-semibold text-[#FFFDF7] transition-colors hover:bg-[#292524] disabled:opacity-50"
              >
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                Clavar nota
              </button>
            </div>
          </form>
        </div>

        <div className="paper-curl-corner" aria-hidden="true" />
      </div>
    </div>
  )
}
