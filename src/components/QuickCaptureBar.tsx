import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type ClipboardEvent,
  type DragEvent,
  type FormEvent,
  type KeyboardEvent,
} from 'react'
import { Check, ChevronDown, ImagePlus, Loader2, Plus, X } from 'lucide-react'
import type { Category } from '../types/database'
import { extractImageFromClipboard, formatBytes, validateImageFile } from '../utils/images'
import { getPaperPalette } from '../utils/paperTheme'
import { normalizeMultilineNote } from '../utils/textarea'
import { AutoGrowTextarea } from './AutoGrowTextarea'

interface QuickCaptureBarProps {
  categories: Category[]
  externalImageFile: File | null
  onExternalImageConsumed: () => void
  onSave: (content: string, categoryId: string, imageFile?: File | null) => Promise<string | null>
}

export function QuickCaptureBar({
  categories,
  externalImageFile,
  onExternalImageConsumed,
  onSave,
}: QuickCaptureBarProps) {
  const [content, setContent] = useState('')
  const [selectedCategoryId, setSelectedCategoryId] = useState('')
  const [menuOpen, setMenuOpen] = useState(false)
  const [attachedImage, setAttachedImage] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [imageError, setImageError] = useState<string | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [saving, setSaving] = useState(false)
  const [savedNotice, setSavedNotice] = useState<string | null>(null)

  const dropdownRef = useRef<HTMLDivElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const textInputRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    if (categories.length === 0) {
      setSelectedCategoryId('')
      return
    }
    const stillExists = categories.some((c) => c.id === selectedCategoryId)
    if (!stillExists) {
      const general = categories.find((c) => c.name.toLowerCase() === 'general')
      setSelectedCategoryId(general?.id ?? categories[0].id)
    }
  }, [categories, selectedCategoryId])

  useEffect(() => {
    if (!attachedImage) {
      setPreviewUrl(null)
      return
    }
    const url = URL.createObjectURL(attachedImage)
    setPreviewUrl(url)
    return () => URL.revokeObjectURL(url)
  }, [attachedImage])

  useEffect(() => {
    if (!externalImageFile) return
    attachFile(externalImageFile)
    onExternalImageConsumed()
    textInputRef.current?.focus()
  }, [externalImageFile, onExternalImageConsumed])

  useEffect(() => {
    if (!menuOpen) return

    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setMenuOpen(false)
      }
    }

    function handleEscape(event: globalThis.KeyboardEvent) {
      if (event.key === 'Escape') {
        setMenuOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    window.addEventListener('keydown', handleEscape)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      window.removeEventListener('keydown', handleEscape)
    }
  }, [menuOpen])

  const activeCategory = categories.find((c) => c.id === selectedCategoryId)
  const activePalette = activeCategory ? getPaperPalette(activeCategory.color) : null

  function attachFile(file: File) {
    const validationError = validateImageFile(file)
    if (validationError) {
      setImageError(validationError)
      return
    }
    setImageError(null)
    setAttachedImage(file)
  }

  function handlePaste(e: ClipboardEvent<HTMLElement>) {
    const file = extractImageFromClipboard(e.clipboardData)
    if (!file) return
    e.preventDefault()
    e.stopPropagation()
    attachFile(file)
  }

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (file) {
      attachFile(file)
    }
    e.target.value = ''
  }

  function handleDragOver(e: DragEvent<HTMLFormElement>) {
    e.preventDefault()
    setIsDragging(true)
  }

  function handleDragLeave() {
    setIsDragging(false)
  }

  function handleDrop(e: DragEvent<HTMLFormElement>) {
    e.preventDefault()
    setIsDragging(false)
    const file = e.dataTransfer.files?.[0]
    if (file) {
      attachFile(file)
    }
  }

  function handleTriggerKeyDown(e: KeyboardEvent<HTMLButtonElement>) {
    if (categories.length === 0) return

    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      if (!menuOpen) {
        setMenuOpen(true)
        return
      }
      const currentIndex = categories.findIndex((c) => c.id === selectedCategoryId)
      const delta = e.key === 'ArrowDown' ? 1 : -1
      const nextIndex = (currentIndex + delta + categories.length) % categories.length
      setSelectedCategoryId(categories[nextIndex].id)
    }
  }

  const normalizedContent = normalizeMultilineNote(content)
  const canSubmit = Boolean((normalizedContent || attachedImage) && selectedCategoryId && !saving)

  async function submitNote() {
    if (!canSubmit) return

    setSaving(true)
    setImageError(null)
    const errMsg = await onSave(normalizedContent, selectedCategoryId, attachedImage)
    setSaving(false)

    if (errMsg) {
      setImageError(errMsg)
      return
    }

    setContent('')
    setAttachedImage(null)
    const catName = activeCategory?.name ?? 'tu pizarrón'
    setSavedNotice(`Guardado en ${catName}`)
    window.setTimeout(() => setSavedNotice(null), 2200)
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    await submitNote()
  }

  return (
    <section
      aria-label="Captura rápida"
      className="sticky top-16 z-30 h-[140px] sm:h-[84px]"
    >
      <div className="absolute inset-x-0 top-0 border-b border-[#CFC2AA] bg-[#E6DAC6]/95 py-3.5 shadow-[0_10px_24px_-16px_rgba(42,31,19,0.3)] backdrop-blur-xs">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <form
            onSubmit={handleSubmit}
            onPaste={handlePaste}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={`rounded-xl border bg-[#FFFDF7] p-2 shadow-[0_6px_18px_-10px_rgba(42,31,19,0.28)] transition-colors ${
              isDragging ? 'border-[#C2410C] ring-2 ring-[#C2410C]/20' : 'border-[#D4C7B0]'
            }`}
          >
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-start">
            <div className="flex min-w-0 flex-1 items-start gap-1.5">
              <AutoGrowTextarea
                ref={textInputRef}
                value={content}
                maxRows={8}
                onChange={(e) => setContent(e.target.value)}
                onSubmitRequest={() => {
                  void submitNote()
                }}
                placeholder={
                  attachedImage
                    ? 'Agrega un comentario opcional o pulsa Enter para guardar...'
                    : 'Suelta un link, dato, nota (Shift+Enter nueva línea) o pega una imagen (Ctrl+V)...'
                }
                aria-label="Suelta un link, dato, nota o pega una imagen"
                className="min-w-0 flex-1 rounded-lg bg-transparent px-3 py-2 text-sm text-[#1C1917] placeholder:text-[#78716C] focus:outline-none"
              />

              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                onChange={handleFileChange}
                className="hidden"
              />

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                title="Adjuntar imagen (o pega con Ctrl+V)"
                aria-label="Adjuntar imagen"
                className="inline-flex shrink-0 cursor-pointer items-center justify-center rounded-lg p-2 text-[#57534E] transition-colors hover:bg-[#F3ECE0] hover:text-[#1C1917]"
              >
                <ImagePlus className="h-4 w-4" />
              </button>
            </div>

            <div className="flex items-center gap-2 border-t border-[#EAE0CF] pt-2 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-2">
              {/* Selector de categoría personalizado en tono de papel real */}
              <div ref={dropdownRef} className="relative min-w-[165px] flex-1 sm:flex-initial">
                <button
                  type="button"
                  disabled={categories.length === 0}
                  onClick={() => setMenuOpen((prev) => !prev)}
                  onKeyDown={handleTriggerKeyDown}
                  aria-haspopup="listbox"
                  aria-expanded={menuOpen}
                  aria-label="Seleccionar categoría"
                  style={
                    activePalette
                      ? {
                          backgroundColor: menuOpen ? '#FFFDF7' : activePalette.paperBg,
                          borderColor: menuOpen ? '#1C1917' : activePalette.borderColor,
                        }
                      : undefined
                  }
                  className="flex w-full cursor-pointer items-center justify-between gap-2.5 rounded-lg border px-3 py-2 text-xs font-semibold text-[#1C1917] transition-colors disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full ring-1 ring-black/15"
                      style={{ backgroundColor: activeCategory?.color ?? '#eab308' }}
                      aria-hidden="true"
                    />
                    <span className="truncate">{activeCategory?.name ?? 'Sin categoría'}</span>
                  </span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 shrink-0 text-[#57534E] transition-transform duration-150 ${
                      menuOpen ? 'rotate-180 text-[#1C1917]' : ''
                    }`}
                  />
                </button>

                {menuOpen && categories.length > 0 && (
                  <ul
                    role="listbox"
                    aria-label="Categorías disponibles"
                    className="absolute right-0 left-0 z-30 mt-1.5 max-h-60 overflow-y-auto rounded-xl border border-[#D4C7B0] bg-[#FFFDF7] p-1.5 shadow-xl sm:left-auto sm:min-w-[220px]"
                  >
                    {categories.map((cat) => {
                      const isSelected = cat.id === selectedCategoryId
                      const catPalette = getPaperPalette(cat.color)
                      return (
                        <li key={cat.id} role="option" aria-selected={isSelected}>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedCategoryId(cat.id)
                              setMenuOpen(false)
                            }}
                            style={isSelected ? { backgroundColor: catPalette.paperBg } : undefined}
                            className={`flex w-full cursor-pointer items-center justify-between gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs transition-colors ${
                              isSelected
                                ? 'font-semibold text-[#1C1917]'
                                : 'font-medium text-[#44403C] hover:bg-[#F5EFE4] hover:text-[#1C1917]'
                            }`}
                          >
                            <span className="flex min-w-0 items-center gap-2.5">
                              <span
                                className="h-2.5 w-2.5 shrink-0 rounded-full ring-1 ring-black/15"
                                style={{ backgroundColor: cat.color }}
                                aria-hidden="true"
                              />
                              <span className="truncate">{cat.name}</span>
                            </span>
                            {isSelected && (
                              <Check className="h-3.5 w-3.5 shrink-0 text-[#1C1917]" />
                            )}
                          </button>
                        </li>
                      )
                    })}
                  </ul>
                )}
              </div>

              <button
                type="submit"
                disabled={!canSubmit}
                className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg bg-[#1C1917] px-4 py-2 text-sm font-semibold text-[#FFFDF7] transition-colors hover:bg-[#292524] disabled:cursor-not-allowed disabled:opacity-45"
              >
                {saving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Plus className="h-4 w-4" />
                )}
                Guardar
              </button>
            </div>
          </div>

          {attachedImage && previewUrl && (
            <div className="mt-2 flex items-center justify-between gap-3 rounded-lg border border-[#E5DAC6] bg-[#F8F3E9] px-2.5 py-2">
              <div className="flex min-w-0 items-center gap-2.5">
                <img
                  src={previewUrl}
                  alt="Vista previa de imagen adjunta"
                  className="h-11 w-11 shrink-0 rounded-md border border-[#D8CEBC] object-cover"
                />
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-[#1C1917]">
                    {attachedImage.name || 'Imagen pegada'}
                  </p>
                  <p className="font-mono-data text-[11px] text-[#57534E]">
                    {formatBytes(attachedImage.size)} · Lista para guardar
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setAttachedImage(null)}
                aria-label="Quitar imagen adjunta"
                className="cursor-pointer rounded-md p-1.5 text-[#57534E] transition-colors hover:bg-black/[0.06] hover:text-[#1C1917]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}
        </form>

        {imageError && (
          <p role="alert" className="mt-2 text-xs font-medium text-[#B91C1C]">
            {imageError}
          </p>
        )}

          {savedNotice && (
            <p
              role="status"
              className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[#166534]"
            >
              <Check className="h-3.5 w-3.5" />
              {savedNotice}
            </p>
          )}
        </div>
      </div>
    </section>
  )
}
