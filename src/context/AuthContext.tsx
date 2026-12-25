import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Session, User } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'
import { DEFAULT_CATEGORY_COLOR } from '../constants/colors'
import { isSameSession } from '../utils/authSession'

interface AuthResult {
  error: string | null
  requiresEmailConfirmation?: boolean
}

interface AuthContextValue {
  user: User | null
  session: Session | null
  loading: boolean
  signIn: (email: string, password: string) => Promise<AuthResult>
  signUp: (email: string, password: string) => Promise<AuthResult>
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

function translateAuthError(message: string): string {
  const lower = message.toLowerCase()
  if (lower.includes('invalid login credentials')) {
    return 'Correo o contraseña incorrectos. Revisa tus datos e inténtalo de nuevo.'
  }
  if (lower.includes('email not confirmed')) {
    return 'Tu correo aún no está confirmado. Revisa tu bandeja de entrada o desactiva la confirmación de correo en Supabase Auth.'
  }
  if (lower.includes('user already registered')) {
    return 'Ya existe una cuenta registrada con este correo. Intenta iniciar sesión.'
  }
  if (lower.includes('password should be at least')) {
    return 'La contraseña debe tener al menos 6 caracteres.'
  }
  if (lower.includes('rate limit') || lower.includes('too many requests')) {
    return 'Demasiados intentos en poco tiempo. Espera un momento e inténtalo de nuevo.'
  }
  return message
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true

    function applySession(nextSession: Session | null) {
      setSession((prev) => (isSameSession(prev, nextSession) ? prev : nextSession))
      setLoading(false)
    }

    supabase.auth.getSession().then(({ data }) => {
      if (!active) return
      applySession(data.session)
    })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      applySession(nextSession)
    })

    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [])

  async function signIn(email: string, password: string): Promise<AuthResult> {
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    })

    if (error) {
      return { error: translateAuthError(error.message) }
    }
    return { error: null }
  }

  async function signUp(email: string, password: string): Promise<AuthResult> {
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
    })

    if (error) {
      return { error: translateAuthError(error.message) }
    }

    if (data.session && data.user) {
      const { data: existing } = await supabase
        .from('categories')
        .select('id')
        .eq('user_id', data.user.id)
        .limit(1)

      if (!existing || existing.length === 0) {
        await supabase.from('categories').insert({
          user_id: data.user.id,
          name: 'General',
          color: DEFAULT_CATEGORY_COLOR,
        })
      }

      return { error: null, requiresEmailConfirmation: false }
    }

    return { error: null, requiresEmailConfirmation: true }
  }

  async function signOut(): Promise<void> {
    await supabase.auth.signOut()
  }

  return (
    <AuthContext.Provider
      value={{
        user: session?.user ?? null,
        session,
        loading,
        signIn,
        signUp,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth debe usarse dentro de AuthProvider')
  }
  return ctx
}
