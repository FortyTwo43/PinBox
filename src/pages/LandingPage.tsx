import { useState, type CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Check,
  Copy,
  ExternalLink,
  Image as ImageIcon,
  Pin,
  PinOff,
  Radio,
} from 'lucide-react'
import { BrandMark } from '../components/BrandMark'
import { Pushpin } from '../components/Pushpin'
import { useAuth } from '../context/AuthContext'
import { getNoteTiltDeg, getPaperPalette } from '../utils/paperTheme'

interface DemoItem {
  id: string
  content: string
  isPinned: boolean
  isLink?: boolean
  hasImage?: boolean
  dateLabel: string
}

interface DemoCategory {
  id: string
  name: string
  color: string
  items: DemoItem[]
}

const INITIAL_DEMO_CATEGORIES: DemoCategory[] = [
  {
    id: 'demo-general',
    name: 'General',
    color: '#eab308',
    items: [
      {
        id: 'g1',
        content: 'Wi-Fi estudio: PinBox-Studio-2026',
        isPinned: true,
        dateLabel: 'Hoy, 09:15',
      },
      {
        id: 'g2',
        content: 'Llevar adaptador USB-C y cargador a la reunión del viernes',
        isPinned: false,
        dateLabel: 'Ayer, 18:40',
      },
    ],
  },
  {
    id: 'demo-banco',
    name: 'Datos Bancarios',
    color: '#d95d39',
    items: [
      {
        id: 'b1',
        content: 'CLABE 0121 8000 1948 2201 44',
        isPinned: true,
        dateLabel: '10 dic, 11:20',
      },
      {
        id: 'b2',
        content: 'RFC personal: PINB940512HT4',
        isPinned: false,
        dateLabel: '08 dic, 14:05',
      },
    ],
  },
  {
    id: 'demo-links',
    name: 'Links por leer',
    color: '#3b82f6',
    items: [
      {
        id: 'l1',
        content: 'https://supabase.com/docs/guides/realtime',
        isPinned: true,
        isLink: true,
        dateLabel: 'Hoy, 10:02',
      },
      {
        id: 'l2',
        content: 'https://react.dev/reference/react',
        isPinned: false,
        isLink: true,
        dateLabel: '09 dic, 21:30',
      },
    ],
  },
  {
    id: 'demo-capturas',
    name: 'Capturas',
    color: '#2f855a',
    items: [
      {
        id: 'c1',
        content: 'Comprobante de transferencia renta diciembre',
        isPinned: true,
        hasImage: true,
        dateLabel: 'Hoy, 11:45',
      },
      {
        id: 'c2',
        content: 'Horario de clases actualizado (Ctrl+V)',
        isPinned: false,
        hasImage: true,
        dateLabel: 'Ayer, 16:10',
      },
    ],
  },
]

const CHAOTIC_CHAT_MESSAGES = [
  { text: '0121 8000 1948 2201 44', time: '14 oct' },
  { text: 'https://docs.ejemplo.com/guia-final-v3', time: '29 oct' },
  { text: 'IMG_4829.png (recibo)', time: '12 nov' },
  { text: '¿dónde dejé la clave del Wi-Fi?', time: 'ayer' },
]

export function LandingPage() {
  const { user } = useAuth()
  const [demoCategories, setDemoCategories] = useState<DemoCategory[]>(INITIAL_DEMO_CATEGORIES)
  const [selectedId, setSelectedId] = useState<string>(INITIAL_DEMO_CATEGORIES[1].id)
  const [copiedId, setCopiedId] = useState<string | null>(null)

  const activeCategory =
    demoCategories.find((c) => c.id === selectedId) ?? demoCategories[0]
  const activePalette = getPaperPalette(activeCategory.color)

  const sortedActiveItems = [...activeCategory.items].sort((a, b) =>
    a.isPinned === b.isPinned ? 0 : a.isPinned ? -1 : 1,
  )

  function handleToggleDemoPin(itemId: string) {
    setDemoCategories((prev) =>
      prev.map((cat) => {
        if (cat.id !== activeCategory.id) return cat
        return {
          ...cat,
          items: cat.items.map((item) =>
            item.id === itemId ? { ...item, isPinned: !item.isPinned } : item,
          ),
        }
      }),
    )
  }

  async function handleCopyDemo(item: DemoItem) {
    try {
      await navigator.clipboard.writeText(item.content)
    } catch {
      // Fallback visual aunque el navegador restrinja el portapapeles
    }
    setCopiedId(item.id)
    window.setTimeout(() => setCopiedId(null), 1500)
  }

  return (
    <div className="corkboard-surface flex min-h-screen flex-col">
      {/* Barra superior cálida */}
      <header className="sticky top-0 z-30 border-b border-[#CFC2AA] bg-[#EFE7D8]/92 backdrop-blur-xs">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link to="/" aria-label="Inicio de PinBox">
            <BrandMark />
          </Link>

          <nav className="flex items-center gap-2 sm:gap-3" aria-label="Navegación principal">
            {user ? (
              <Link
                to="/board"
                className="inline-flex items-center gap-2 rounded-lg bg-[#1C1917] px-4 py-2 text-sm font-semibold text-[#FFFDF7] shadow-xs transition-colors hover:bg-[#292524]"
              >
                Abrir mi pizarrón
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-lg px-3.5 py-2 text-sm font-medium text-[#44403C] transition-colors hover:bg-[#FFFDF7]/80 hover:text-[#1C1917]"
                >
                  Iniciar sesión
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#1C1917] px-4 py-2 text-sm font-semibold text-[#FFFDF7] shadow-xs transition-colors hover:bg-[#292524]"
                >
                  Crear cuenta
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-8 pb-16 sm:px-6 lg:pt-10">
        {/* PRIMER VIEWPORT: Manifiesto clavado + Contraste contra el chat propio */}
        <section className="grid items-start gap-6 lg:grid-cols-12">
          {/* Hoja de manifiesto clavada al corcho */}
          <div className="pinned-sheet paper-grain rounded-[3px] p-6 sm:p-8 lg:col-span-8">
            <span className="pointer-events-none absolute -top-2.5 left-6 z-20">
              <Pushpin color="#D95D39" highlight="#FDE4D8" size="md" />
            </span>
            <span className="pointer-events-none absolute -top-2.5 right-6 z-20 hidden sm:inline-block">
              <Pushpin color="#D95D39" highlight="#FDE4D8" size="md" />
            </span>

            <h1 className="font-display max-w-[18ch] text-4xl leading-[1.05] font-bold text-[#1C1917] sm:text-5xl">
              Tu chat contigo mismo no es un sistema.
            </h1>

            <p className="mt-4 max-w-[58ch] text-base leading-relaxed text-[#44403C] sm:text-lg">
              Deja de enterrar cuentas bancarias, enlaces y capturas en tu propio WhatsApp. Con
              PinBox los clavas como notas reales en tu pizarrón sincronizado y los encuentras en un
              segundo.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              {user ? (
                <Link
                  to="/board"
                  className="inline-flex items-center gap-2 rounded-lg bg-[#1C1917] px-5 py-3 text-sm font-semibold text-[#FFFDF7] shadow-xs transition-colors hover:bg-[#292524]"
                >
                  Ir a mi pizarrón
                  <ArrowRight className="h-4 w-4" />
                </Link>
              ) : (
                <>
                  <Link
                    to="/register"
                    className="inline-flex items-center gap-2 rounded-lg bg-[#1C1917] px-5 py-3 text-sm font-semibold text-[#FFFDF7] shadow-xs transition-colors hover:bg-[#292524]"
                  >
                    Crear mi pizarrón gratis
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    to="/login"
                    className="inline-flex items-center gap-2 rounded-lg border border-[#CBBFA8] bg-[#FAF5EB] px-5 py-3 text-sm font-semibold text-[#1C1917] transition-colors hover:border-[#8C7B62] hover:bg-white"
                  >
                    Ya tengo cuenta
                  </Link>
                </>
              )}
            </div>
          </div>

          {/* Tira descartada: El caos del chat propio (Antes) */}
          <aside
            aria-label="El problema del chat propio"
            style={{ '--note-tilt': '1.3deg' } as CSSProperties}
            className="real-sticky-note rounded-[3px] border border-[#C8BEB0] bg-[#EFECE6] p-5 lg:col-span-4"
          >
            <span className="pointer-events-none absolute -top-2.5 left-1/2 z-20 -translate-x-1/2">
              <Pushpin color="#57534E" highlight="#D6D3D1" size="sm" />
            </span>

            <div className="flex items-center justify-between border-b border-black/10 pb-2.5">
              <h2 className="font-note text-base font-bold text-[#44403C] line-through decoration-[#B91C1C]/70 decoration-2">
                Chat contigo mismo (Antes)
              </h2>
              <span className="font-mono-data text-[11px] text-[#78716C]">sin orden</span>
            </div>

            <ul className="mt-3 space-y-2">
              {CHAOTIC_CHAT_MESSAGES.map((msg) => (
                <li
                  key={msg.text}
                  className="flex items-baseline justify-between gap-2 rounded-md border border-black/[0.06] bg-white/70 px-2.5 py-1.5 text-xs text-[#57534E]"
                >
                  <span className="truncate font-mono-data">{msg.text}</span>
                  <span className="shrink-0 font-mono-data text-[10px] text-[#A8A29E]">
                    {msg.time}
                  </span>
                </li>
              ))}
            </ul>

            <p className="mt-3 text-xs font-medium text-[#78716C]">
              Todo mezclado en una sola lista que nadie vuelve a encontrar.
            </p>
          </aside>
        </section>

        {/* PIZARRÓN INTERACTIVO EN VIVO: Notas físicas clicables + Hoja abierta al lado */}
        <section
          aria-label="Prueba interactiva del pizarrón PinBox"
          className="mt-10 scroll-mt-20"
        >
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-display text-xl font-bold text-[#1C1917] sm:text-2xl">
              Pruébalo ahora: haz clic en cualquier nota clavada
            </h2>
            <span className="font-mono-data text-xs text-[#57534E]">
              Demostración interactiva · Fija o copia un elemento
            </span>
          </div>

          <div className="grid items-start gap-6 lg:grid-cols-12">
            {/* 4 Notas físicas reales clicables */}
            <div className="grid gap-5 sm:grid-cols-2 lg:col-span-7">
              {demoCategories.map((cat) => {
                const palette = getPaperPalette(cat.color)
                const tilt = getNoteTiltDeg(cat.id)
                const isSelected = cat.id === activeCategory.id
                const pinnedCount = cat.items.filter((i) => i.isPinned).length

                return (
                  <div key={cat.id} className="relative pt-2.5">
                    <button
                      type="button"
                      onClick={() => setSelectedId(cat.id)}
                      aria-pressed={isSelected}
                      data-active={isSelected}
                      style={
                        {
                          '--note-tilt': `${tilt}deg`,
                          backgroundColor: palette.paperBg,
                          borderColor: palette.borderColor,
                        } as CSSProperties
                      }
                      className={`real-sticky-note paper-grain group flex min-h-[178px] w-full cursor-pointer flex-col rounded-[3px] border text-left ${
                        isSelected ? 'ring-2 ring-[#1C1917] ring-offset-2 ring-offset-[#E6DAC6]' : ''
                      }`}
                    >
                      <span className="pointer-events-none absolute -top-2.5 left-1/2 z-20 -translate-x-1/2">
                        <Pushpin
                          color={palette.pinColor}
                          highlight={palette.pinHighlight}
                          size="md"
                        />
                      </span>

                      <div
                        className="h-5 w-full border-b border-black/[0.06]"
                        style={{ backgroundColor: palette.adhesiveBg }}
                        aria-hidden="true"
                      />

                      <div className="flex flex-1 flex-col justify-between px-4 pt-3 pb-4">
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <span className="font-note text-lg font-bold text-[#1C1917]">
                              {cat.name}
                            </span>
                            {pinnedCount > 0 && (
                              <span
                                style={{ backgroundColor: palette.badgeBg }}
                                className="inline-flex items-center gap-1 rounded-full border border-black/10 px-2 py-0.5 font-mono-data text-[11px] font-medium text-[#1C1917]"
                              >
                                <Pin className="h-3 w-3" />
                                {pinnedCount}
                              </span>
                            )}
                          </div>

                          <div className="mt-2.5 space-y-1.5">
                            {cat.items.slice(0, 2).map((item) => (
                              <p
                                key={item.id}
                                className="flex items-center gap-1.5 truncate border-b border-black/[0.07] pb-1 font-mono-data text-xs text-[#3F3A34]"
                              >
                                {item.hasImage && (
                                  <ImageIcon className="h-3.5 w-3.5 shrink-0 text-[#57534E]" />
                                )}
                                <span className="truncate">{item.content}</span>
                              </p>
                            ))}
                          </div>
                        </div>

                        <div className="mt-3 flex items-center justify-between">
                          <span className="font-mono-data text-xs text-[#44403C]">
                            {cat.items.length} notas
                          </span>
                          <span className="text-xs font-semibold text-[#1C1917]">
                            {isSelected ? 'Abierta →' : 'Abrir'}
                          </span>
                        </div>
                      </div>

                      <div className="paper-curl-corner" aria-hidden="true" />
                    </button>
                  </div>
                )
              })}
            </div>

            {/* Hoja de bloc abierta mostrando el contenido vivo de la nota seleccionada */}
            <div className="pt-2.5 lg:col-span-5">
              <div className="pinned-sheet overflow-hidden rounded-[4px]">
                <div
                  className="h-3 w-full border-b border-black/[0.06]"
                  style={{ backgroundColor: activePalette.adhesiveBg }}
                />

                <div
                  className="paper-grain flex items-center justify-between gap-3 border-b border-black/10 px-5 py-3.5"
                  style={{ backgroundColor: activePalette.paperBg }}
                >
                  <div className="flex items-center gap-2.5">
                    <Pushpin
                      color={activePalette.pinColor}
                      highlight={activePalette.pinHighlight}
                      size="sm"
                    />
                    <div>
                      <h3 className="font-note text-xl font-bold text-[#1C1917]">
                        {activeCategory.name}
                      </h3>
                      <p className="font-mono-data text-[11px] text-[#44403C]">
                        {activeCategory.items.length} elementos · clic para fijar o copiar
                      </p>
                    </div>
                  </div>
                </div>

                <div className="paper-pad-lines p-4">
                  <ul className="space-y-3">
                    {sortedActiveItems.map((item) => (
                      <li
                        key={item.id}
                        style={
                          item.isPinned
                            ? {
                                backgroundColor: activePalette.paperBg,
                                borderColor: activePalette.borderColor,
                              }
                            : undefined
                        }
                        className={`rounded-lg border p-3 transition-colors ${
                          item.isPinned ? '' : 'border-[#E2D8C7] bg-[#FFFDF8]'
                        }`}
                      >
                        {item.isPinned && (
                          <span
                            style={{ backgroundColor: activePalette.badgeBg }}
                            className="mb-1.5 inline-flex items-center gap-1 rounded-full border border-black/10 px-2 py-0.5 text-[11px] font-semibold text-[#1C1917]"
                          >
                            <Pin className="h-3 w-3" style={{ color: activePalette.pinColor }} />
                            Fijada
                          </span>
                        )}

                        <p
                          className={`text-sm text-[#1C1917] ${
                            item.isLink ? 'font-mono-data text-[13px]' : ''
                          }`}
                        >
                          {item.content}
                        </p>

                        {item.hasImage && (
                          <div className="mt-2 flex items-center gap-2 rounded-md border border-[#D8CEBC] bg-[#F8F3E9] px-3 py-2 text-xs text-[#44403C]">
                            <ImageIcon className="h-4 w-4 text-[#57534E]" />
                            <span>Imagen guardada en bucket privado (Supabase Storage)</span>
                          </div>
                        )}

                        <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-black/[0.06] pt-2">
                          <button
                            type="button"
                            onClick={() => handleToggleDemoPin(item.id)}
                            className={`inline-flex cursor-pointer items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                              item.isPinned
                                ? 'bg-[#1C1917] text-[#FFFDF7]'
                                : 'bg-[#F3ECE0] text-[#44403C] hover:bg-[#E7DEC9]'
                            }`}
                          >
                            {item.isPinned ? (
                              <>
                                <PinOff className="h-3.5 w-3.5" />
                                Desfijar
                              </>
                            ) : (
                              <>
                                <Pin className="h-3.5 w-3.5" />
                                Fijar
                              </>
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => void handleCopyDemo(item)}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-md bg-[#F3ECE0] px-2.5 py-1 text-xs font-medium text-[#44403C] transition-colors hover:bg-[#E7DEC9]"
                          >
                            {copiedId === item.id ? (
                              <>
                                <Check className="h-3.5 w-3.5 text-[#166534]" />
                                Copiado
                              </>
                            ) : (
                              <>
                                <Copy className="h-3.5 w-3.5" />
                                Copiar
                              </>
                            )}
                          </button>

                          {item.isLink && (
                            <span className="inline-flex items-center gap-1 rounded-md bg-[#E0EEFF] px-2.5 py-1 text-xs font-medium text-[#1D4ED8]">
                              <ExternalLink className="h-3.5 w-3.5" />
                              Abrir enlace
                            </span>
                          )}

                          <span className="ml-auto font-mono-data text-[10px] text-[#78716C]">
                            {item.dateLabel}
                          </span>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* DOS SUPERPODERES REALES EN HOJA DE ESTUDIO */}
        <section className="mt-14">
          <div className="pinned-sheet paper-grain grid divide-y divide-[#E2D8C7] rounded-[3px] md:grid-cols-2 md:divide-x md:divide-y-0">
            <div className="p-6 sm:p-8">
              <div className="flex items-center gap-2">
                <kbd className="rounded-md border border-[#CBBFA8] bg-[#FAF5EB] px-2 py-1 font-mono-data text-xs font-semibold text-[#1C1917] shadow-2xs">
                  Ctrl
                </kbd>
                <span className="text-xs text-[#78716C]">+</span>
                <kbd className="rounded-md border border-[#CBBFA8] bg-[#FAF5EB] px-2 py-1 font-mono-data text-xs font-semibold text-[#1C1917] shadow-2xs">
                  V
                </kbd>
              </div>
              <h2 className="mt-4 font-display text-2xl font-bold text-[#1C1917]">
                Pega capturas e imágenes sin buscar archivos
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-[#44403C]">
                Toma una captura de pantalla, cambia a PinBox y presiona{' '}
                <span className="font-mono-data font-medium text-[#1C1917]">Ctrl+V</span> en
                cualquier parte del pizarrón. Se guarda de forma privada en Supabase Storage y se
                limpia automáticamente si borras la nota.
              </p>
            </div>

            <div className="p-6 sm:p-8">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C6B89E] bg-[#FAF5EB] px-2.5 py-1 font-mono-data text-xs font-medium text-[#166534]">
                <Radio className="h-3.5 w-3.5 text-[#16A34A]" />
                Sincronización en vivo
              </span>
              <h2 className="mt-4 font-display text-2xl font-bold text-[#1C1917]">
                De tu computadora al celular al instante
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-[#44403C]">
                Cada categoría, nota fijada o captura nueva aparece al momento en todos tus
                dispositivos abiertos, respaldada por autenticación y aislamiento privado por cuenta
                con Row-Level Security.
              </p>
            </div>
          </div>
        </section>

        {/* CIERRE CON ACCIÓN DIRECTA */}
        <section className="mt-12 text-center">
          <div className="inline-block max-w-xl">
            <h2 className="font-note text-3xl font-bold text-[#1C1917]">
              Tu primera nota &ldquo;General&rdquo; ya te espera.
            </h2>
            <p className="mt-2 text-sm text-[#44403C]">
              Crea tu cuenta en segundos y empieza a clavar lo que hoy pierdes en tu chat propio.
            </p>
            <div className="mt-5 flex justify-center gap-3">
              <Link
                to={user ? '/board' : '/register'}
                className="inline-flex items-center gap-2 rounded-lg bg-[#1C1917] px-6 py-3 text-sm font-semibold text-[#FFFDF7] shadow-sm transition-colors hover:bg-[#292524]"
              >
                {user ? 'Volver a mi pizarrón' : 'Empezar gratis ahora'}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#CFC2AA] bg-[#EFE7D8]/85">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-5 text-xs text-[#57534E] sm:px-6">
          <span>PinBox — Pizarrón personal sincronizado</span>
          <span className="font-mono-data">React · Supabase · Realtime · Storage</span>
        </div>
      </footer>
    </div>
  )
}
