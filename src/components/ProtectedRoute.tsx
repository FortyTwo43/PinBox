import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <div className="corkboard-surface flex min-h-screen items-center justify-center">
        <div className="pinned-sheet rounded-[3px] px-5 py-3 text-sm font-medium text-[#44403C]">
          Abriendo tu pizarrón...
        </div>
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" replace />
  }

  return <>{children}</>
}
