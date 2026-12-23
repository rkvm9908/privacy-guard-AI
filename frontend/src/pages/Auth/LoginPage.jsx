import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/useAuth'

function ShieldArtwork() {
  return (
    <svg viewBox="0 0 100 110" fill="none" aria-hidden="true">
      <path
        d="M50 5 88 20v27c0 25-16 44-38 57C28 91 12 72 12 47V20L50 5Z"
        stroke="url(#login-shield-gradient)"
        strokeWidth="2.5"
      />
      <path
        d="m32 54 12 12 25-27"
        stroke="#73E8D2"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <defs>
        <linearGradient id="login-shield-gradient" x1="12" y1="5" x2="88" y2="104">
          <stop stopColor="#B5A4FF" />
          <stop offset="1" stopColor="#42D9C5" />
        </linearGradient>
      </defs>
    </svg>
  )
}

function GoogleMark() {
  return (
    <svg className="google-original-logo" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.4 9.4 0 0 1-4.1 6.2v5.1h6.6c3.9-3.6 6.1-8.8 6.1-15Z" />
      <path fill="#34A853" d="M24 44c5.5 0 10.1-1.8 13.5-4.9l-6.6-5.1c-1.8 1.2-4.1 2-6.9 2-5.3 0-9.8-3.6-11.4-8.4H5.8v5.3A20 20 0 0 0 24 44Z" />
      <path fill="#4A90E2" d="M12.6 27.6a12 12 0 0 1 0-7.2v-5.3H5.8a20 20 0 0 0 0 17.8l6.8-5.3Z" />
      <path fill="#EA4335" d="M24 11.9c3 0 5.7 1 7.8 3.1l5.8-5.8C34.1 5.8 29.5 4 24 4A20 20 0 0 0 5.8 15.1l6.8 5.3C14.2 15.5 18.7 11.9 24 11.9Z" />
    </svg>
  )
}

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
      const { error: authError } = await login(email.trim(), password)
      if (authError) throw authError
      navigate(destination, { replace: true })
    } catch (requestError) {
      setError(requestError.message || 'Unable to sign in. Please try again.')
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
      const { error: authError } = await signInWithGoogle(destination)
      if (authError) throw authError
    } catch (requestError) {
      setError(requestError.message || 'Google sign-in failed. Please try again.')
      setOauthLoading(false)
    }
  }

  return (
    <main className="login-page">
      <div className="login-glow login-glow-one" aria-hidden="true" />
      <div className="login-glow login-glow-two" aria-hidden="true" />

      <section className="login-container">
        <div className="login-showcase">
          <Link to="/" className="login-logo">
            <span className="login-logo-icon"><ShieldArtwork /></span>
            <span>PrivacyGuard <strong>AI</strong></span>
          </Link>

          <div className="showcase-content">
            <span className="showcase-badge">
              <i className="live-dot" />
              PRIVACY-FOCUSED AI WORKSPACE
            </span>

            <h1>
              Think freely.
              <br />
              Share <span>carefully.</span>
            </h1>

            <p>
              A thoughtful workspace designed to identify supported
              sensitive details and reduce unnecessary exposure before
              AI processing.
            </p>

            <div className="security-visual" aria-hidden="true">
              <span className="visual-orbit orbit-one" />
              <span className="visual-orbit orbit-two" />
              <div className="visual-shield"><ShieldArtwork /></div>
              <span className="visual-label visual-label-top">
                <i className="visual-label-dot" />
                Privacy-aware workflow
              </span>
              <span className="visual-label visual-label-bottom">
                <span>✳</span> Sensitive data checks
              </span>
            </div>

            <div className="showcase-features">
              <div><span>01</span><p>PII detection</p></div>
              <div><span>02</span><p>Redaction-first design</p></div>
              <div><span>03</span><p>Safer AI requests</p></div>
            </div>
          </div>

          <footer className="showcase-footer">
            <span>PRIVACYGUARD AI</span>
            <span>BUILT AROUND PRIVACY</span>
          </footer>
        </div>

        <div className="login-form-panel">
          <div className="login-form-content">
            <Link to="/" className="mobile-login-logo">
              <span className="login-logo-icon"><ShieldArtwork /></span>
              <span>PrivacyGuard <strong>AI</strong></span>
            </Link>

            <div className="login-heading">
              <span className="login-eyebrow">WELCOME BACK</span>
              <h2>Sign in</h2>
              <p>Access your workspace and continue where you left off.</p>
            </div>

            {successMessage && (
              <div className="auth-success" role="status">{successMessage}</div>
            )}

            {error && (
              <div className="auth-error" role="alert">{error}</div>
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
                {loading ? 'Signing in...' : 'Sign in to workspace'}
              </button>
            </form>

            <div className="login-divider">
              <span />
              <p>OR CONTINUE WITH</p>
              <span />
            </div>

            <div className="google-login-section">
              <button
                type="button"
                className="google-login-button"
                onClick={handleGoogleLogin}
                disabled={loading || oauthLoading}
              >
                <GoogleMark />
                {oauthLoading ? 'Connecting to Google...' : 'Continue with Google'}
                <span className="google-arrow">↗</span>
              </button>
            </div>

            <div className="login-security-info">
              <span className="security-check">✓</span>
              <p>
                Sign-in is securely managed through Supabase Authentication.
              </p>
            </div>

            <div className="login-bottom">
              <p className="login-trust">
                <span>✳</span>
                New to PrivacyGuard AI?
              </p>
              <Link to="/register" className="text-action">
                Create your account →
              </Link>
              <p>
                Automated PII detection can miss sensitive information.
                Avoid entering real confidential data in this demo.
              </p>
            </div>
          </div>
        </div>
      </section>
    </main>
  )
}
