
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/useAuth'

export default function LogoutButton() {
  const { logout } = useAuth()
  const navigate = useNavigate()

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleLogout = async () => {
    if (loading) return

    setLoading(true)
    setError('')

    try {
      await logout()
      navigate('/login', { replace: true })
    } catch (err) {
      setError(err?.message || 'Unable to sign out. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="logout-control">
      <button
        type="button"
        className="logout-button"
        onClick={handleLogout}
        disabled={loading}
        aria-busy={loading}
        aria-label={loading ? 'Signing out' : 'Sign out'}
        title={loading ? 'Signing out' : 'Sign out'}
      >
        {loading ? (
          <>
            <span className="logout-spinner" aria-hidden="true" />
            Signing out...
          </>
        ) : (
          <>
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M10 17l5-5-5-5M15 12H3"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M12 3h5a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-5"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            </svg>
            Sign Out
          </>
        )}
      </button>

      {error && (
        <p className="logout-error" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}
