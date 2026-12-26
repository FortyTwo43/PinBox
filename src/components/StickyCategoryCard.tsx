import { type CSSProperties } from 'react'
import { Image as ImageIcon, Pin } from 'lucide-react'
import type { Category, Item } from '../types/database'
import { getNoteTiltDeg, getPaperPalette } from '../utils/paperTheme'
import { getFirstPreviewLine } from '../utils/textarea'
import { Pushpin } from './Pushpin'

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
  const previewItems = items.slice(0, 3)

  const palette = getPaperPalette(category.color)
  const tilt = getNoteTiltDeg(category.id)

  const noteStyle = {
    '--note-tilt': `${tilt}deg`,
    backgroundColor: palette.paperBg,
    borderColor: palette.borderColor,
  } as CSSProperties

  return (
    <div className="relative pt-2.5">
      <button
        type="button"
        onClick={() => onSelect(category)}
        aria-pressed={isActive}
        data-active={isActive}
        style={noteStyle}
        className={`real-sticky-note paper-grain group flex min-h-[214px] w-full cursor-pointer flex-col rounded-[3px] border text-left ${
          isActive ? 'ring-2 ring-[#1C1917] ring-offset-2 ring-offset-[#E6DAC6]' : ''
        }`}
      >
        {/* Chincheta realista clavada arriba al centro */}
        <span className="pointer-events-none absolute -top-2.5 left-1/2 z-20 -translate-x-1/2">
          <Pushpin color={palette.pinColor} highlight={palette.pinHighlight} size="md" />
        </span>

        {/* Banda engomada superior sutil (típica de un Post-it real) */}
        <div
          className="h-6 w-full shrink-0 border-b border-black/[0.06]"
          style={{ backgroundColor: palette.adhesiveBg }}
          aria-hidden="true"
        />

        <div className="flex flex-1 flex-col justify-between px-4 pt-3.5 pb-5">
          <div>
            <div className="flex items-start justify-between gap-2">
              <h2 className="font-note text-xl leading-tight font-semibold text-[#1C1917]">
                {category.name}
              </h2>

              {pinnedCount > 0 && (
                <span
                  title={`${pinnedCount} ${pinnedCount === 1 ? 'fijada' : 'fijadas'}`}
                  style={{ backgroundColor: palette.badgeBg }}
                  className="inline-flex shrink-0 items-center gap-1 rounded-full border border-black/10 px-2 py-0.5 font-mono-data text-[11px] font-medium text-[#1C1917]"
                >
                  <Pin className="h-3 w-3" />
                  {pinnedCount}
                </span>
              )}
            </div>

            <div className="mt-3 space-y-2">
              {previewItems.length > 0 ? (
                previewItems.map((item) => {
                  const text = getFirstPreviewLine(item.content)
                  return (
                    <p
                      key={item.id}
                      className="flex items-center gap-1.5 truncate border-b border-black/[0.07] pb-1 font-mono-data text-xs text-[#3F3A34]"
                    >
                      {item.image_path && (
                        <ImageIcon
                          className="h-3.5 w-3.5 shrink-0 text-[#57534E]"
                          aria-hidden="true"
                        />
                      )}
                      <span className="truncate">{text || 'Imagen guardada'}</span>
                    </p>
                  )
                })
              ) : (
                <p className="border-b border-dashed border-black/10 pb-2 text-xs italic text-[#57534E]">
                  Hoja libre. Haz clic para escribir o pegar algo.
                </p>
              )}
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between pt-1">
            <span className="font-mono-data text-xs font-medium text-[#44403C]">
              {totalCount} {totalCount === 1 ? 'nota' : 'notas'}
            </span>
            <span className="text-xs font-semibold text-[#1C1917] opacity-0 transition-opacity group-hover:opacity-100">
              Despegar →
            </span>
          </div>
        </div>

        <div className="paper-curl-corner" aria-hidden="true" />
      </button>
    </div>
  )
}
