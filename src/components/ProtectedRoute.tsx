import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <div className="canvas-dot-grid flex min-h-screen items-center justify-center">
        <div className="rounded-lg border border-[#E4E4DE] bg-white px-5 py-3 text-sm text-[#52525B] shadow-xs">
          Cargando tu pizarrón...
        </div>
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" replace />
  }

  return <>{children}</>
}
