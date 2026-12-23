
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context/useAuth'

function SessionLoader() {
  return (
    <main className="auth-loading-page" aria-live="polite">
      <div className="auth-loading-card">
        <span className="auth-loading-logo">
          <svg viewBox="0 0 48 48" fill="none" aria-hidden="true">
            <path
              d="M24 4 40 10.5v11.2c0 10.2-6.7 17.2-16 22.3C14.7 38.9 8 31.9 8 21.7V10.5L24 4Z"
              stroke="currentColor"
              strokeWidth="2"
            />
            <path
              d="m16.5 23.5 5 5 10-11"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </span>
        <span className="auth-spinner" />
        <p>Checking your secure session...</p>
        <span className="auth-loading-caption">PRIVACYGUARD AI</span>
      </div>
    </main>
  )
}

export default function ProtectedRoute() {
  const { isAuthenticated, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return <SessionLoader />
  }

  if (!isAuthenticated) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: location }}
      />
    )
  }

  return <Outlet />
}
