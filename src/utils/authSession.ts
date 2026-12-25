import type { Session } from '@supabase/supabase-js'

export function isSameSession(prev: Session | null, next: Session | null): boolean {
  if (prev === next) return true
  if (!prev || !next) return false
  return (
    prev.access_token === next.access_token &&
    prev.refresh_token === next.refresh_token &&
    prev.user.id === next.user.id &&
    prev.user.email === next.user.email &&
    prev.user.updated_at === next.user.updated_at
  )
}
