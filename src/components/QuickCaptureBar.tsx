import { useEffect, useState, type FormEvent } from 'react'
import { Check, Loader2, Plus } from 'lucide-react'
import type { Category } from '../types/database'

interface QuickCaptureBarProps {
  categories: Category[]
  onSave: (content: string, categoryId: string) => Promise<boolean>
}

export function QuickCaptureBar({ categories, onSave }: QuickCaptureBarProps) {
  const [content, setContent] = useState('')
  const [selectedCategoryId, setSelectedCategoryId] = useState('')
  const [saving, setSaving] = useState(false)
  const [savedNotice, setSavedNotice] = useState<string | null>(null)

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

  const activeCategory = categories.find((c) => c.id === selectedCategoryId)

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
            <div className="relative flex min-w-[140px] flex-1 items-center sm:flex-initial">
              <span
                className="pointer-events-none absolute left-2.5 h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: activeCategory?.color ?? '#3b82f6' }}
                aria-hidden="true"
              />
              <select
                value={selectedCategoryId}
                onChange={(e) => setSelectedCategoryId(e.target.value)}
                aria-label="Seleccionar categoría"
                disabled={categories.length === 0}
                className="w-full cursor-pointer appearance-none rounded-lg border border-[#E4E4DE] bg-[#FAFAF8] py-2 pr-7 pl-7 text-xs font-semibold text-[#18181B] transition-colors hover:border-[#C7C7BE] focus:border-[#3b82f6] focus:bg-white disabled:opacity-50"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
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
