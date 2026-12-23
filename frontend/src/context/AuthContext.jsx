import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/useAuth'

export default function Login() {
  const {
    login,
    signInWithGoogle,
    isAuthenticated,
    isConfigured,
  } = useAuth()

  const navigate = useNavigate()
  const location = useLocation()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [oauthLoading, setOauthLoading] = useState(false)

  const successMessage = location.state?.message

  const requestedPath = location.state?.from?.pathname
  const destination =
    typeof requestedPath === 'string' &&
    requestedPath.startsWith('/') &&
    !requestedPath.startsWith('//')
      ? requestedPath
      : '/dashboard'

  if (isAuthenticated) {
    return <Navigate to={destination} replace />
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
        password
      )

      if (authError) throw authError

      navigate(destination, { replace: true })
    } catch (err) {
      setError(err.message || 'Unable to sign in. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleGoogleLogin = async () => {
    setError('')

    if (!isConfigured) {
      setError('Supabase configuration is missing. Check your frontend .env file.')
      return
    }

    setOauthLoading(true)

    try {
      await signInWithGoogle(destination)
    } catch (err) {
      setError(err.message || 'Google sign-in failed. Please try again.')
      setOauthLoading(false)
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
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="email"
            required
          />

          <label htmlFor="login-password">Password</label>
          <input
            id="login-password"
            type="password"
            placeholder="Enter your password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="current-password"
            required
          />

          <button
            type="submit"
            className="auth-submit"
            disabled={loading || oauthLoading}
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div className="auth-divider">
          <span>OR</span>
        </div>

        <button
          type="button"
          className="google-auth-button"
          onClick={handleGoogleLogin}
          disabled={loading || oauthLoading}
        >
          {oauthLoading ? 'Connecting...' : 'Continue with Google'}
        </button>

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
