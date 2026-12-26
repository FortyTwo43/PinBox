import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type ClipboardEvent,
  type FormEvent,
} from 'react'
import { ImagePlus, Loader2, Plus, Trash2, X } from 'lucide-react'
import type { Category, Item } from '../types/database'
import { extractImageFromClipboard, formatBytes, validateImageFile } from '../utils/images'
import { getPaperPalette } from '../utils/paperTheme'
import { normalizeMultilineNote } from '../utils/textarea'
import { AutoGrowTextarea } from './AutoGrowTextarea'
import { ItemRow } from './ItemRow'
import { Pushpin } from './Pushpin'

interface CategoryDrawerProps {
  category: Category | null
  items: Item[]
  externalImageFile: File | null
  onExternalImageConsumed: () => void
  onClose: () => void
  onAddItem: (
    categoryId: string,
    content: string,
    imageFile?: File | null,
  ) => Promise<string | null>
  onTogglePin: (item: Item) => Promise<void>
  onDeleteItem: (item: Item) => Promise<void>
  onDeleteCategory: (categoryId: string) => Promise<void>
}

export function CategoryDrawer({
  category,
  items,
  externalImageFile,
  onExternalImageConsumed,
  onClose,
  onAddItem,
  onTogglePin,
  onDeleteItem,
  onDeleteCategory,
}: CategoryDrawerProps) {
  const [content, setContent] = useState('')
  const [attachedImage, setAttachedImage] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [imageError, setImageError] = useState<string | null>(null)
  const [adding, setAdding] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deletingCategory, setDeletingCategory] = useState(false)

  const fileInputRef = useRef<HTMLInputElement>(null)
  const textInputRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    setContent('')
    setAttachedImage(null)
    setImageError(null)
    setConfirmDelete(false)
  }, [category?.id])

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
    if (!category || !externalImageFile) return
    attachFile(externalImageFile)
    onExternalImageConsumed()
    textInputRef.current?.focus()
  }, [category, externalImageFile, onExternalImageConsumed])

  useEffect(() => {
    if (!category) return
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [category, onClose])

  if (!category) return null

  const palette = getPaperPalette(category.color)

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

  const normalizedContent = normalizeMultilineNote(content)
  const canSubmit = Boolean((normalizedContent || attachedImage) && !adding)

  async function submitItem() {
    if (!category || !canSubmit) return

    setAdding(true)
    setImageError(null)
    const errMsg = await onAddItem(category.id, normalizedContent, attachedImage)
    setAdding(false)

    if (errMsg) {
      setImageError(errMsg)
      return
    }

    setContent('')
    setAttachedImage(null)
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    await submitItem()
  }

  async function handleConfirmDeleteCategory() {
    if (!category || deletingCategory) return
    setDeletingCategory(true)
    await onDeleteCategory(category.id)
    setDeletingCategory(false)
  }

  return (
    <div
      className="fixed inset-0 z-40 flex justify-end bg-[#1C1917]/25 backdrop-blur-[1.5px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="drawer-category-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <aside className="animate-drawer-in flex h-full w-full max-w-lg flex-col border-l border-[#D4C7B0] bg-[#FFFDF8] shadow-2xl">
        {/* Banda engomada superior de la hoja */}
        <div
          className="h-3 w-full shrink-0 border-b border-black/[0.06]"
          style={{ backgroundColor: palette.adhesiveBg }}
        />

        {/* Cabecera estilo hoja tintada */}
        <header
          className="paper-grain flex items-start justify-between gap-4 border-b border-black/10 px-5 py-4"
          style={{ backgroundColor: palette.paperBg }}
        >
          <div className="flex min-w-0 items-start gap-3">
            <Pushpin
              color={palette.pinColor}
              highlight={palette.pinHighlight}
              size="sm"
              className="mt-1.5"
            />
            <div className="min-w-0">
              <h2
                id="drawer-category-title"
                className="font-note truncate text-2xl font-bold text-[#1C1917]"
              >
                {category.name}
              </h2>
              <p className="mt-0.5 font-mono-data text-xs text-[#44403C]">
                {items.length} {items.length === 1 ? 'elemento guardado' : 'elementos guardados'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {!confirmDelete && (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                title="Eliminar categoría"
                aria-label="Eliminar categoría"
                className="cursor-pointer rounded-lg p-2 text-[#57534E] transition-colors hover:bg-[#FEF2F2] hover:text-[#B91C1C]"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar panel de categoría"
              className="cursor-pointer rounded-lg p-2 text-[#44403C] transition-colors hover:bg-black/[0.06] hover:text-[#1C1917]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </header>

        {/* Confirmación de borrado en cascada */}
        {confirmDelete && (
          <div className="border-b border-[#FECACA] bg-[#FEF2F2] px-5 py-3 text-xs text-[#991B1B]">
            <p className="font-semibold">
              ¿Eliminar la nota &ldquo;{category.name}&rdquo; del pizarrón?
            </p>
            <p className="mt-0.5 text-[#B91C1C]">
              {items.length > 0
                ? `Se borrarán también sus ${items.length} ${items.length === 1 ? 'elemento' : 'elementos'} de forma permanente.`
                : 'Esta acción no se puede deshacer.'}
            </p>
            <div className="mt-2.5 flex items-center gap-2">
              <button
                type="button"
                onClick={handleConfirmDeleteCategory}
                disabled={deletingCategory}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-[#B91C1C] px-3 py-1.5 font-semibold text-white hover:bg-[#991B1B] disabled:opacity-50"
              >
                {deletingCategory && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Sí, eliminar
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="cursor-pointer rounded-md bg-white px-3 py-1.5 font-medium text-[#44403C] ring-1 ring-[#D8CEBC] hover:bg-[#FAF5EB]"
              >
                Cancelar
              </button>
            </div>
          </div>
        )}

        {/* Barra de entrada directa con soporte de Ctrl+V y archivo (se superpone al crecer sin mover la lista) */}
        <div className="relative z-20 h-[67px] shrink-0">
          <form
            onSubmit={handleSubmit}
            onPaste={handlePaste}
            className="absolute inset-x-0 top-0 border-b border-[#E2D8C7] bg-[#FFFDF8] px-5 py-3.5 shadow-[0_10px_22px_-16px_rgba(42,31,19,0.28)]"
          >
          <div className="flex items-start gap-2">
            <AutoGrowTextarea
              ref={textInputRef}
              value={content}
              maxRows={8}
              onChange={(e) => setContent(e.target.value)}
              onSubmitRequest={() => {
                void submitItem()
              }}
              placeholder={
                attachedImage
                  ? 'Comentario opcional o pulsa Enter...'
                  : `Agregar a ${category.name} (Shift+Enter nueva línea) o pegar imagen...`
              }
              aria-label={`Agregar directamente a ${category.name}`}
              className="min-w-0 flex-1 rounded-lg border border-[#D4C7B0] bg-[#FAF6EE] px-3.5 py-2 text-sm text-[#1C1917] placeholder:text-[#78716C] transition-colors focus:border-[#1C1917] focus:bg-white focus:outline-none"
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
              className="inline-flex shrink-0 cursor-pointer items-center justify-center rounded-lg border border-[#D8CEBC] bg-[#FAF6EE] p-2 text-[#57534E] transition-colors hover:border-[#A89B84] hover:bg-white hover:text-[#1C1917]"
            >
              <ImagePlus className="h-4 w-4" />
            </button>

            <button
              type="submit"
              disabled={!canSubmit}
              className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg bg-[#1C1917] px-3.5 py-2 text-sm font-semibold text-[#FFFDF7] transition-colors hover:bg-[#292524] disabled:cursor-not-allowed disabled:opacity-45"
            >
              {adding ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
              Agregar
            </button>
          </div>

          {attachedImage && previewUrl && (
            <div className="mt-2.5 flex items-center justify-between gap-3 rounded-lg border border-[#E2D8C7] bg-[#F8F3E9] px-2.5 py-2">
              <div className="flex min-w-0 items-center gap-2.5">
                <img
                  src={previewUrl}
                  alt="Vista previa de imagen adjunta"
                  className="h-10 w-10 shrink-0 rounded-md border border-[#D4C7B0] object-cover"
                />
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-[#1C1917]">
                    {attachedImage.name || 'Imagen pegada'}
                  </p>
                  <p className="font-mono-data text-[11px] text-[#57534E]">
                    {formatBytes(attachedImage.size)}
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

          {imageError && (
            <p role="alert" className="mt-2 text-xs font-medium text-[#B91C1C]">
              {imageError}
            </p>
          )}
          </form>
        </div>

        {/* Cuerpo de hoja rayada de bloc con la lista de elementos */}
        <div className="paper-pad-lines flex-1 overflow-y-auto px-5 py-4">
          {items.length === 0 ? (
            <div className="mt-8 rounded-xl border border-dashed border-[#CBBFA8] bg-[#FFFDF8]/90 px-6 py-10 text-center">
              <p className="font-note text-lg font-semibold text-[#1C1917]">
                Esta hoja aún está en blanco
              </p>
              <p className="mt-1.5 text-sm text-[#57534E]">
                Escribe un dato, pega un enlace o usa <span className="font-mono-data">Ctrl+V</span>{' '}
                para guardar una imagen en{' '}
                <span className="font-semibold text-[#1C1917]">{category.name}</span>.
              </p>
            </div>
          ) : (
            <ul className="space-y-3">
              {items.map((item) => (
                <ItemRow
                  key={item.id}
                  item={item}
                  accentColor={category.color}
                  onTogglePin={onTogglePin}
                  onDelete={onDeleteItem}
                />
              ))}
            </ul>
          )}
        </div>
      </aside>
    </div>
  )
}
