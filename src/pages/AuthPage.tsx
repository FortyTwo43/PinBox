import { useEffect, useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { AlertCircle, ArrowLeft, CheckCircle2, Loader2 } from 'lucide-react'
import { BrandMark } from '../components/BrandMark'
import { useAuth } from '../context/AuthContext'

interface AuthPageProps {
  mode: 'login' | 'register'
}

export function AuthPage({ mode }: AuthPageProps) {
  const { user, signIn, signUp } = useAuth()
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [confirmationSent, setConfirmationSent] = useState(false)

  useEffect(() => {
    setError(null)
    setConfirmationSent(false)
  }, [mode])

  if (user) {
    return <Navigate to="/board" replace />
  }

  const isRegister = mode === 'register'

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)

    if (!email.trim() || !password) {
      setError('Ingresa tu correo y contraseña.')
      return
    }

    if (isRegister && password.length < 6) {
      setError('La contraseña debe tener al menos 6 caracteres.')
      return
    }

    setSubmitting(true)
    const result = isRegister ? await signUp(email, password) : await signIn(email, password)
    setSubmitting(false)

    if (result.error) {
      setError(result.error)
      return
    }

    if (result.requiresEmailConfirmation) {
      setConfirmationSent(true)
      return
    }

    navigate('/board', { replace: true })
  }

  return (
    <div className="canvas-dot-grid flex min-h-screen flex-col">
      <header className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between px-4 sm:px-6">
        <Link to="/" aria-label="Volver al inicio">
          <BrandMark size="sm" />
        </Link>
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#52525B] transition-colors hover:text-[#18181B]"
        >
          <ArrowLeft className="h-4 w-4" />
          Volver
        </Link>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-10">
        <div className="sticky-note w-full max-w-md overflow-hidden rounded-sm">
          <div
            className="h-2 w-full"
            style={{ backgroundColor: isRegister ? '#2f855a' : '#3b82f6' }}
          />

          <div className="p-6 pb-8 sm:p-8 sm:pb-10">
            <h1 className="font-display text-2xl font-bold text-[#18181B]">
              {isRegister ? 'Crea tu pizarrón en PinBox' : 'Inicia sesión en PinBox'}
            </h1>
            <p className="mt-1.5 text-sm text-[#52525B]">
              {isRegister
                ? 'Al registrarte crearemos tu primera nota "General" para que guardes datos de inmediato.'
                : 'Accede a tus categorías y notas guardadas desde cualquier dispositivo.'}
            </p>

            {confirmationSent ? (
              <div className="mt-6 rounded-lg border border-[#bbf7d0] bg-[#f0fdf4] p-4 text-sm text-[#166534]">
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
                  <div>
                    <p className="font-semibold">Cuenta creada correctamente</p>
                    <p className="mt-1 text-[#15803d]">
                      Revisa tu correo para confirmar tu cuenta y luego inicia sesión para abrir tu
                      pizarrón.
                    </p>
                    <Link
                      to="/login"
                      className="mt-3 inline-block font-semibold underline underline-offset-2"
                    >
                      Ir a iniciar sesión
                    </Link>
                  </div>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
                <div>
                  <label
                    htmlFor="auth-email"
                    className="mb-1.5 block text-sm font-medium text-[#27272A]"
                  >
                    Correo electrónico
                  </label>
                  <input
                    id="auth-email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="tu@correo.com"
                    className="w-full rounded-lg border border-[#D4D4CC] bg-[#FAFAF8] px-3.5 py-2.5 text-sm text-[#18181B] placeholder:text-[#71717A] transition-colors focus:border-[#3b82f6] focus:bg-white"
                  />
                </div>

                <div>
                  <label
                    htmlFor="auth-password"
                    className="mb-1.5 block text-sm font-medium text-[#27272A]"
                  >
                    Contraseña
                  </label>
                  <input
                    id="auth-password"
                    type="password"
                    autoComplete={isRegister ? 'new-password' : 'current-password'}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={isRegister ? 'Mínimo 6 caracteres' : 'Tu contraseña'}
                    className="w-full rounded-lg border border-[#D4D4CC] bg-[#FAFAF8] px-3.5 py-2.5 text-sm text-[#18181B] placeholder:text-[#71717A] transition-colors focus:border-[#3b82f6] focus:bg-white"
                  />
                </div>

                {error && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-lg border border-[#fecaca] bg-[#fef2f2] px-3.5 py-2.5 text-sm text-[#b91c1c]"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#18181B] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#27272A] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  {isRegister ? 'Crear cuenta' : 'Entrar al pizarrón'}
                </button>
              </form>
            )}

            <p className="mt-6 text-center text-sm text-[#52525B]">
              {isRegister ? (
                <>
                  ¿Ya tienes cuenta?{' '}
                  <Link
                    to="/login"
                    className="font-semibold text-[#18181B] underline decoration-[#A1A19A] underline-offset-4 hover:decoration-[#18181B]"
                  >
                    Inicia sesión
                  </Link>
                </>
              ) : (
                <>
                  ¿Primera vez en PinBox?{' '}
                  <Link
                    to="/register"
                    className="font-semibold text-[#18181B] underline decoration-[#A1A19A] underline-offset-4 hover:decoration-[#18181B]"
                  >
                    Crear cuenta gratis
                  </Link>
                </>
              )}
            </p>
          </div>

          <div className="sticky-note-dogear" aria-hidden="true" />
        </div>
      </main>
    </div>
  )
}
