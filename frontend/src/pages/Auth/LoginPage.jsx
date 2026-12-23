import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/useAuth'

export default function Login() {
  const { login, isAuthenticated, isConfigured } = useAuth()

  const navigate = useNavigate()
  const location = useLocation()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const registrationMessage = location.state?.message

  const successMessage = location.state?.message
  const destination = location.state?.from?.pathname || '/dashboard'

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')

    if (!isConfigured) {
      setError('Supabase configuration is missing. Check your frontend .env file.')
      return
    }

    setLoading(true)

    try {
      const { error: authError } = await login(
        email.trim(),
        password,
      )

      if (authError) {
        throw authError
      }

      navigate(destination, { replace: true })
    } catch (err) {
      setError(
        err.message || 'Unable to sign in. Please try again.',
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-card">
        <Link to="/" className="auth-brand">
          <span className="brand-mark">P</span>
          <span>PrivacyGuard <strong>AI</strong></span>
        </Link>

        <div className="auth-heading">
          <span className="auth-eyebrow">WELCOME BACK</span>
          <h1>Sign in to your account</h1>
          <p>Continue your conversations with privacy protection.</p>
        </div>
        {registrationMessage && (
        <div className="success-message">
            {registrationMessage}
        </div>
        )}

        {successMessage && (
          <div className="auth-success" role="status">
            {successMessage}
          </div>
        )}

        {error && (
          <div className="auth-error" role="alert">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="auth-form">
          <label htmlFor="login-email">Email address</label>
          <input
            id="login-email"
            type="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            required
          />

          <label htmlFor="login-password">Password</label>
          <input
            id="login-password"
            type="password"
            placeholder="Enter your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            required
          />

          <button
            type="submit"
            className="auth-submit"
            disabled={loading}
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <p className="auth-switch">
          Don't have an account? <Link to="/register">Create account</Link>
        </p>

        <div className="auth-security-note">
          <span>🔒</span>
          Your account is protected by Supabase Authentication.
        </div>
      </section>
    </main>
  )
}