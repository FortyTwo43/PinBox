import { Image as ImageIcon, Pin } from 'lucide-react'
import type { Category, Item } from '../types/database'

interface StickyCategoryCardProps {
  category: Category
  items: Item[]
  isActive: boolean
  onSelect: (category: Category) => void
}

export function StickyCategoryCard({
  category,
  items,
  isActive,
  onSelect,
}: StickyCategoryCardProps) {
  const totalCount = items.length
  const pinnedCount = items.filter((item) => item.is_pinned).length
  const previewItems = items.slice(0, 2)

  return (
    <button
      type="button"
      onClick={() => onSelect(category)}
      aria-pressed={isActive}
      className={`sticky-note group flex min-h-[178px] w-full cursor-pointer flex-col overflow-hidden rounded-sm text-left ${
        isActive ? 'ring-2 ring-[#18181B] ring-offset-2 ring-offset-[#F7F7F5]' : ''
      }`}
    >
      {/* Banda superior sólida + marca de sujeción tipo nota pegada */}
      <div
        className="relative flex h-3 w-full items-center justify-center"
        style={{ backgroundColor: category.color }}
      >
        <span
          className="h-1.5 w-1.5 rounded-full bg-white/80 shadow-xs"
          aria-hidden="true"
        />
      </div>

      <div className="flex flex-1 flex-col justify-between p-4 pb-6">
        <div>
          <div className="flex items-start justify-between gap-2">
            <h2 className="font-display text-lg leading-snug font-semibold text-[#18181B] group-hover:text-black">
              {category.name}
            </h2>
            {pinnedCount > 0 && (
              <span
                title={`${pinnedCount} ${pinnedCount === 1 ? 'fijada' : 'fijadas'}`}
                className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#F4F4F0] px-2 py-0.5 font-mono-data text-[11px] font-medium text-[#3F3F46]"
              >
                <Pin className="h-3 w-3" />
                {pinnedCount}
              </span>
            )}
          </div>

          <div className="mt-3 space-y-1.5">
            {previewItems.length > 0 ? (
              previewItems.map((item) => {
                const text = item.content.trim()
                return (
                  <p
                    key={item.id}
                    className="flex items-center gap-1.5 truncate font-mono-data text-xs text-[#52525B]"
                  >
                    {item.image_path && (
                      <ImageIcon className="h-3.5 w-3.5 shrink-0 text-[#71717A]" aria-hidden="true" />
                    )}
                    <span className="truncate">{text || 'Imagen guardada'}</span>
                  </p>
                )
              })
            ) : (
              <p className="text-xs text-[#A1A1AA]">Sin notas todavía. Haz clic para abrir.</p>
            )}
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between pt-2">
          <span className="font-mono-data text-xs font-medium text-[#71717A]">
            {totalCount} {totalCount === 1 ? 'nota' : 'notas'}
          </span>
          <span className="text-xs font-medium text-[#52525B] opacity-0 transition-opacity group-hover:opacity-100">
            Abrir →
          </span>
        </div>
      </div>

      <div className="sticky-note-dogear" aria-hidden="true" />
    </button>
  )
}
