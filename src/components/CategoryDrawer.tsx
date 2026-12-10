import { useEffect, useState, type FormEvent } from 'react'
import { Loader2, Plus, Trash2, X } from 'lucide-react'
import type { Category, Item } from '../types/database'
import { ItemRow } from './ItemRow'

interface CategoryDrawerProps {
  category: Category | null
  items: Item[]
  onClose: () => void
  onAddItem: (categoryId: string, content: string) => Promise<boolean>
  onTogglePin: (item: Item) => Promise<void>
  onDeleteItem: (itemId: string) => Promise<void>
  onDeleteCategory: (categoryId: string) => Promise<void>
}

export function CategoryDrawer({
  category,
  items,
  onClose,
  onAddItem,
  onTogglePin,
  onDeleteItem,
  onDeleteCategory,
}: CategoryDrawerProps) {
  const [content, setContent] = useState('')
  const [adding, setAdding] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deletingCategory, setDeletingCategory] = useState(false)

  useEffect(() => {
    setContent('')
    setConfirmDelete(false)
  }, [category?.id])

  useEffect(() => {
    if (!category) return
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [category, onClose])

  if (!category) return null

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!category) return
    const trimmed = content.trim()
    if (!trimmed || adding) return

    setAdding(true)
    const ok = await onAddItem(category.id, trimmed)
    setAdding(false)
    if (ok) {
      setContent('')
    }
  }

  async function handleConfirmDeleteCategory() {
    if (!category || deletingCategory) return
    setDeletingCategory(true)
    await onDeleteCategory(category.id)
    setDeletingCategory(false)
  }

  return (
    <div
      className="fixed inset-0 z-40 flex justify-end bg-[#18181B]/20 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="drawer-category-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <aside className="animate-drawer-in flex h-full w-full max-w-lg flex-col border-l border-[#E4E4DE] bg-[#F7F7F5] shadow-2xl">
        {/* Banda superior con el color de la categoría */}
        <div className="h-2.5 w-full shrink-0" style={{ backgroundColor: category.color }} />

        {/* Cabecera del panel */}
        <header className="flex items-start justify-between gap-4 border-b border-[#E4E4DE] bg-white px-5 py-4">
          <div className="min-w-0">
            <h2
              id="drawer-category-title"
              className="font-display truncate text-xl font-bold text-[#18181B]"
            >
              {category.name}
            </h2>
            <p className="mt-0.5 font-mono-data text-xs text-[#71717A]">
              {items.length} {items.length === 1 ? 'elemento guardado' : 'elementos guardados'}
            </p>
          </div>

          <div className="flex items-center gap-1.5">
            {!confirmDelete && (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                title="Eliminar categoría"
                aria-label="Eliminar categoría"
                className="cursor-pointer rounded-lg p-2 text-[#71717A] transition-colors hover:bg-[#FEF2F2] hover:text-[#B91C1C]"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar panel de categoría"
              className="cursor-pointer rounded-lg p-2 text-[#52525B] transition-colors hover:bg-[#F4F4F0] hover:text-[#18181B]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </header>

        {/* Confirmación de borrado en cascada */}
        {confirmDelete && (
          <div className="border-b border-[#FECACA] bg-[#FEF2F2] px-5 py-3 text-xs text-[#991B1B]">
            <p className="font-semibold">
              ¿Eliminar la categoría &ldquo;{category.name}&rdquo;?
            </p>
            <p className="mt-0.5 text-[#B91C1C]">
              {items.length > 0
                ? `Se borrarán también sus ${items.length} ${items.length === 1 ? 'nota' : 'notas'} de forma permanente.`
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
                className="cursor-pointer rounded-md bg-white px-3 py-1.5 font-medium text-[#3F3F46] ring-1 ring-[#E4E4DE] hover:bg-[#FAFAF8]"
              >
                Cancelar
              </button>
            </div>
          </div>
        )}

        {/* Barra de entrada directa */}
        <form
          onSubmit={handleSubmit}
          className="border-b border-[#E4E4DE] bg-white px-5 py-3.5"
        >
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder={`Agregar directamente a ${category.name}...`}
              aria-label={`Agregar directamente a ${category.name}`}
              className="min-w-0 flex-1 rounded-lg border border-[#D4D4CC] bg-[#FAFAF8] px-3.5 py-2 text-sm text-[#18181B] placeholder:text-[#71717A] transition-colors focus:border-[#3b82f6] focus:bg-white"
            />
            <button
              type="submit"
              disabled={!content.trim() || adding}
              className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg bg-[#18181B] px-3.5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#27272A] disabled:cursor-not-allowed disabled:opacity-45"
            >
              {adding ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
              Agregar
            </button>
          </div>
        </form>

        {/* Lista de elementos ordenados (fijados primero, luego recientes) */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {items.length === 0 ? (
            <div className="mt-8 rounded-xl border border-dashed border-[#D4D4CC] bg-white/80 px-6 py-10 text-center">
              <p className="font-display text-base font-semibold text-[#18181B]">
                Esta nota está vacía
              </p>
              <p className="mt-1.5 text-sm text-[#52525B]">
                Agrega un enlace, dato o recordatorio arriba para guardarlo en{' '}
                <span className="font-semibold text-[#18181B]">{category.name}</span>.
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
