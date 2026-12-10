import { useEffect, useState, type FormEvent } from 'react'
import { Loader2, X } from 'lucide-react'
import { CATEGORY_COLORS, DEFAULT_CATEGORY_COLOR } from '../constants/colors'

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
      setError('Escribe un nombre para la categoría.')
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#18181B]/30 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="new-category-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="sticky-note w-full max-w-md overflow-hidden rounded-sm">
        <div className="h-2.5 w-full transition-colors" style={{ backgroundColor: color }} />

        <div className="p-6 pb-8">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 id="new-category-title" className="font-display text-xl font-bold text-[#18181B]">
                Nueva categoría
              </h2>
              <p className="mt-1 text-sm text-[#52525B]">
                Aparecerá como una nueva nota pegada en tu pizarrón.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar ventana"
              className="cursor-pointer rounded-lg p-1.5 text-[#71717A] transition-colors hover:bg-[#F4F4F0] hover:text-[#18181B]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="mt-5 space-y-5">
            <div>
              <label
                htmlFor="category-name"
                className="mb-1.5 block text-sm font-medium text-[#27272A]"
              >
                Nombre
              </label>
              <input
                id="category-name"
                type="text"
                autoFocus
                maxLength={60}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ej. Datos Bancarios, Links, Trabajo..."
                className="w-full rounded-lg border border-[#D4D4CC] bg-[#FAFAF8] px-3.5 py-2.5 text-sm text-[#18181B] placeholder:text-[#71717A] focus:border-[#3b82f6] focus:bg-white"
              />
            </div>

            <div>
              <span className="mb-2 block text-sm font-medium text-[#27272A]">
                Color de la nota
              </span>
              <div className="flex flex-wrap items-center gap-2.5">
                {CATEGORY_COLORS.map((swatch) => {
                  const selected = color.toLowerCase() === swatch.hex.toLowerCase()
                  return (
                    <button
                      key={swatch.hex}
                      type="button"
                      onClick={() => setColor(swatch.hex)}
                      title={swatch.name}
                      aria-label={`Color ${swatch.name}`}
                      aria-pressed={selected}
                      className={`h-8 w-8 cursor-pointer rounded-full transition-transform hover:scale-105 ${
                        selected ? 'ring-2 ring-[#18181B] ring-offset-2' : ''
                      }`}
                      style={{ backgroundColor: swatch.hex }}
                    />
                  )
                })}

                <label
                  title="Elegir color personalizado"
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#D4D4CC] bg-[#FAFAF8] px-2.5 py-1 font-mono-data text-xs text-[#3F3F46] hover:border-[#A1A19A]"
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
              <p role="alert" className="text-sm text-[#b91c1c]">
                {error}
              </p>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="cursor-pointer rounded-lg px-4 py-2 text-sm font-medium text-[#52525B] transition-colors hover:bg-[#F4F4F0] hover:text-[#18181B]"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#18181B] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#27272A] disabled:opacity-50"
              >
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                Pegar categoría
              </button>
            </div>
          </form>
        </div>

        <div className="sticky-note-dogear" aria-hidden="true" />
      </div>
    </div>
  )
}
