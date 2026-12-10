import { Link } from 'react-router-dom'
import { ArrowRight, Check, Copy, ExternalLink, Pin } from 'lucide-react'
import { BrandMark } from '../components/BrandMark'
import { useAuth } from '../context/AuthContext'

const PREVIEW_NOTES = [
  {
    name: 'General',
    color: '#3b82f6',
    count: '3 notas',
    pinned: 'Clave Wi-Fi estudio: PinBox-2026',
    secondary: 'Comprar adaptador USB-C antes del viernes',
  },
  {
    name: 'Datos Bancarios',
    color: '#d95d39',
    count: '2 notas',
    pinned: 'CLABE 0121 8000 1948 2201 44',
    secondary: 'RFC personal: PINB940512HT4',
  },
  {
    name: 'Links por leer',
    color: '#2f855a',
    count: '5 notas',
    pinned: 'https://supabase.com/docs/guides/auth',
    secondary: 'https://react.dev/reference/react',
  },
]

export function LandingPage() {
  const { user } = useAuth()

  return (
    <div className="canvas-dot-grid flex min-h-screen flex-col">
      <header className="sticky top-0 z-20 border-b border-[#E4E4DE]/90 bg-[#F7F7F5]/90 backdrop-blur-xs">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link to="/" aria-label="Inicio de PinBox">
            <BrandMark />
          </Link>

          <nav className="flex items-center gap-2 sm:gap-3" aria-label="Navegación principal">
            {user ? (
              <Link
                to="/board"
                className="inline-flex items-center gap-2 rounded-lg bg-[#18181B] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#27272A]"
              >
                Abrir mi pizarrón
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-lg px-3.5 py-2 text-sm font-medium text-[#3F3F46] transition-colors hover:bg-white hover:text-[#18181B]"
                >
                  Iniciar sesión
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#18181B] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#27272A]"
                >
                  Crear cuenta
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-4 py-12 sm:px-6 lg:py-16">
        <section className="grid items-center gap-12 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-6">
            <h1 className="font-display text-4xl leading-[1.08] font-bold text-[#18181B] sm:text-5xl lg:text-[3.4rem]">
              Deja de mandarte mensajes por WhatsApp.
            </h1>

            <p className="mt-5 max-w-[54ch] text-lg leading-relaxed text-[#52525B]">
              PinBox es tu pizarrón personal sincronizado. Suelta enlaces, cuentas bancarias,
              códigos o ideas sueltas en segundos y encuéntralos siempre ordenados en notas pegadas
              por categoría.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              {user ? (
                <Link
                  to="/board"
                  className="inline-flex items-center gap-2 rounded-lg bg-[#18181B] px-5 py-3 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#27272A]"
                >
                  Ir a mi pizarrón
                  <ArrowRight className="h-4 w-4" />
                </Link>
              ) : (
                <>
                  <Link
                    to="/register"
                    className="inline-flex items-center gap-2 rounded-lg bg-[#18181B] px-5 py-3 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#27272A]"
                  >
                    Empezar gratis
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    to="/login"
                    className="inline-flex items-center gap-2 rounded-lg border border-[#D4D4CC] bg-white px-5 py-3 text-sm font-semibold text-[#18181B] transition-colors hover:border-[#A1A19A] hover:bg-[#FAFAF8]"
                  >
                    Ya tengo cuenta
                  </Link>
                </>
              )}
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-[#52525B]">
              <span className="inline-flex items-center gap-1.5">
                <Check className="h-4 w-4 text-[#2f855a]" />
                Categoría General lista al registrarte
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Check className="h-4 w-4 text-[#2f855a]" />
                Datos privados protegidos por cuenta
              </span>
            </div>
          </div>

          {/* Demostración táctil del pizarrón en el primer viewport */}
          <div className="lg:col-span-6" aria-label="Vista previa de notas pegadas en PinBox">
            <div className="rounded-2xl border border-[#E4E4DE] bg-[#FAFAF8]/80 p-4 shadow-xs sm:p-5">
              {/* Barra de captura de ejemplo */}
              <div className="mb-4 flex items-center justify-between gap-2 rounded-lg border border-[#E4E4DE] bg-white px-3.5 py-2.5 text-sm text-[#71717A]">
                <span className="truncate">Suelta un link, dato o nota rápida...</span>
                <span className="inline-flex shrink-0 items-center gap-1.5 rounded-md bg-[#F4F4F0] px-2.5 py-1 text-xs font-medium text-[#18181B]">
                  <span className="h-2 w-2 rounded-full bg-[#3b82f6]" />
                  General
                </span>
              </div>

              <div className="grid gap-3.5 sm:grid-cols-2">
                {PREVIEW_NOTES.map((note, idx) => (
                  <article
                    key={note.name}
                    className={`sticky-note overflow-hidden rounded-sm ${
                      idx === 2 ? 'sm:col-span-2' : ''
                    }`}
                  >
                    <div className="h-2 w-full" style={{ backgroundColor: note.color }} />
                    <div className="p-4 pb-6">
                      <div className="flex items-start justify-between gap-2">
                        <h2 className="font-display text-base font-semibold text-[#18181B]">
                          {note.name}
                        </h2>
                        <span className="font-mono-data text-xs text-[#71717A]">{note.count}</span>
                      </div>

                      <div className="mt-3 space-y-2">
                        <div className="flex items-center justify-between gap-2 rounded-md border border-[#E5E5DF] bg-[#FAFAF8] px-2.5 py-1.5">
                          <span className="font-mono-data truncate text-xs text-[#18181B]">
                            {note.pinned}
                          </span>
                          <span className="inline-flex shrink-0 items-center gap-1 text-[#52525B]">
                            <Pin className="h-3 w-3" />
                            {note.pinned.startsWith('http') ? (
                              <ExternalLink className="h-3 w-3" />
                            ) : (
                              <Copy className="h-3 w-3" />
                            )}
                          </span>
                        </div>
                        <p className="font-mono-data truncate px-1 text-xs text-[#71717A]">
                          {note.secondary}
                        </p>
                      </div>
                    </div>
                    <div className="sticky-note-dogear" aria-hidden="true" />
                  </article>
                ))}
              </div>
              <p className="mt-3 text-right font-mono-data text-[11px] text-[#71717A]">
                Ejemplo ilustrativo del pizarrón
              </p>
            </div>
          </div>
        </section>

        {/* Principios de uso — columnas tipográficas limpias */}
        <section className="mt-16 border-t border-[#E4E4DE] pt-10">
          <div className="grid gap-8 sm:grid-cols-3">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#18181B]">
                Captura sin fricción
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#52525B]">
                Pega un enlace o escribe un dato en la barra superior, elige su categoría y pulsa
                Enter. Más rápido que abrir un chat.
              </p>
            </div>
            <div>
              <h2 className="font-display text-lg font-semibold text-[#18181B]">
                Memoria espacial en tu lienzo
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#52525B]">
                Cada categoría vive como una nota pegada con su propio color. Abre su panel lateral
                sin perder de vista el resto del pizarrón.
              </p>
            </div>
            <div>
              <h2 className="font-display text-lg font-semibold text-[#18181B]">
                Fija, copia o abre al instante
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#52525B]">
                Mantén tus datos frecuentes fijados arriba, copia cualquier texto con un clic y abre
                enlaces directamente desde la nota.
              </p>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#E4E4DE] bg-[#F7F7F5]/80">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-5 text-xs text-[#71717A] sm:px-6">
          <span>PinBox — Pizarrón personal sincronizado</span>
          <span className="font-mono-data">React · Supabase</span>
        </div>
      </footer>
    </div>
  )
}
