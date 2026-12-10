import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { Check, ChevronDown, Loader2, Plus } from 'lucide-react'
import type { Category } from '../types/database'

interface QuickCaptureBarProps {
  categories: Category[]
  onSave: (content: string, categoryId: string) => Promise<boolean>
}

export function QuickCaptureBar({ categories, onSave }: QuickCaptureBarProps) {
  const [content, setContent] = useState('')
  const [selectedCategoryId, setSelectedCategoryId] = useState('')
  const [menuOpen, setMenuOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [savedNotice, setSavedNotice] = useState<string | null>(null)

  const dropdownRef = useRef<HTMLDivElement>(null)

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

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const trimmed = content.trim()
    if (!trimmed || !selectedCategoryId || saving) return

    setSaving(true)
    const ok = await onSave(trimmed, selectedCategoryId)
    setSaving(false)

    if (ok) {
      setContent('')
      const catName = activeCategory?.name ?? 'tu pizarrón'
      setSavedNotice(`Guardado en ${catName}`)
      window.setTimeout(() => setSavedNotice(null), 2200)
    }
  }

  return (
    <section
      aria-label="Captura rápida"
      className="sticky top-16 z-20 border-b border-[#E4E4DE] bg-[#F7F7F5]/95 py-4 backdrop-blur-xs"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <form
          onSubmit={handleSubmit}
          className="flex flex-col gap-2.5 rounded-xl border border-[#DDDCD4] bg-white p-2 shadow-xs sm:flex-row sm:items-center"
        >
          <input
            type="text"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Suelta un link, dato o nota rápida..."
            aria-label="Suelta un link, dato o nota rápida"
            className="min-w-0 flex-1 rounded-lg bg-transparent px-3 py-2 text-sm text-[#18181B] placeholder:text-[#71717A] focus:outline-none"
          />

          <div className="flex items-center gap-2 border-t border-[#EFEFEA] pt-2 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-2">
            {/* Selector de categoría personalizado estilo papelería */}
            <div ref={dropdownRef} className="relative min-w-[160px] flex-1 sm:flex-initial">
              <button
                type="button"
                disabled={categories.length === 0}
                onClick={() => setMenuOpen((prev) => !prev)}
                onKeyDown={handleTriggerKeyDown}
                aria-haspopup="listbox"
                aria-expanded={menuOpen}
                aria-label="Seleccionar categoría"
                className={`flex w-full cursor-pointer items-center justify-between gap-2.5 rounded-lg border px-3 py-2 text-xs font-semibold text-[#18181B] transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                  menuOpen
                    ? 'border-[#18181B] bg-white shadow-2xs'
                    : 'border-[#E4E4DE] bg-[#FAFAF8] hover:border-[#C7C7BE] hover:bg-white'
                }`}
              >
                <span className="flex min-w-0 items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full ring-1 ring-black/10"
                    style={{ backgroundColor: activeCategory?.color ?? '#3b82f6' }}
                    aria-hidden="true"
                  />
                  <span className="truncate">{activeCategory?.name ?? 'Sin categoría'}</span>
                </span>
                <ChevronDown
                  className={`h-3.5 w-3.5 shrink-0 text-[#71717A] transition-transform duration-150 ${
                    menuOpen ? 'rotate-180 text-[#18181B]' : ''
                  }`}
                />
              </button>

              {menuOpen && categories.length > 0 && (
                <ul
                  role="listbox"
                  aria-label="Categorías disponibles"
                  className="absolute right-0 left-0 z-30 mt-1.5 max-h-60 overflow-y-auto rounded-xl border border-[#DDDCD4] bg-white p-1.5 shadow-lg sm:left-auto sm:min-w-[210px]"
                >
                  {categories.map((cat) => {
                    const isSelected = cat.id === selectedCategoryId
                    return (
                      <li key={cat.id} role="option" aria-selected={isSelected}>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedCategoryId(cat.id)
                            setMenuOpen(false)
                          }}
                          className={`flex w-full cursor-pointer items-center justify-between gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs transition-colors ${
                            isSelected
                              ? 'bg-[#F4F4F0] font-semibold text-[#18181B]'
                              : 'font-medium text-[#3F3F46] hover:bg-[#FAFAF8] hover:text-[#18181B]'
                          }`}
                        >
                          <span className="flex min-w-0 items-center gap-2.5">
                            <span
                              className="h-2.5 w-2.5 shrink-0 rounded-full ring-1 ring-black/10"
                              style={{ backgroundColor: cat.color }}
                              aria-hidden="true"
                            />
                            <span className="truncate">{cat.name}</span>
                          </span>
                          {isSelected && (
                            <Check className="h-3.5 w-3.5 shrink-0 text-[#18181B]" />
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
              disabled={!content.trim() || !selectedCategoryId || saving}
              className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg bg-[#18181B] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#27272A] disabled:cursor-not-allowed disabled:opacity-45"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Plus className="h-4 w-4" />
              )}
              Guardar
            </button>
          </div>
        </form>

        {savedNotice && (
          <p
            role="status"
            className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-[#2f855a]"
          >
            <Check className="h-3.5 w-3.5" />
            {savedNotice}
          </p>
        )}
      </div>
    </section>
  )
}
