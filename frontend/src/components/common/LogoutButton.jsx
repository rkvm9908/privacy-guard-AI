import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/useAuth'

export default function LogoutButton() {
  const { logout } = useAuth()
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleLogout = async () => {
    setLoading(true)
    setError('')

    try {
      await logout()
      navigate('/login', { replace: true })
    } catch (err) {
      setError(err.message || 'Unable to sign out.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <button
        type="button"
        className="logout-button"
        onClick={handleLogout}
        disabled={loading}
      >
        {loading ? 'Signing out...' : 'Sign Out'}
      </button>

      {error && <p className="auth-error">{error}</p>}
    </div>
  )
}