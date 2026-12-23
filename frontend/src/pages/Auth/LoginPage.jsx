import { useState } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/useAuth'

export default function Login() {
  const { signInWithGoogle, isAuthenticated, isConfigured } = useAuth()
  const location = useLocation()

  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const destination = location.state?.from?.pathname || '/dashboard'

  if (isAuthenticated) {
    return <Navigate to={destination} replace />
  }

  const handleGoogleLogin = async () => {
    setError('')

    if (!isConfigured) {
      setError('Supabase configuration is missing.')
      return
    }

    try {
      setLoading(true)
      await signInWithGoogle()
    } catch (err) {
      setError(err.message || 'Google sign-in failed.')
      setLoading(false)
    }
  }

  return (
    <main className="login-page">

      <div className="login-glow login-glow-one" />
      <div className="login-glow login-glow-two" />

      <div className="login-container">

        {/* LEFT BRANDING PANEL */}

        <section className="login-showcase">

          <Link to="/login" className="login-logo">
            <span className="login-logo-icon">
              <svg viewBox="0 0 24 24" fill="none">
                <path
                  d="M12 2.5L20 6V11.5C20 16.5 16.5 20 12 22C7.5 20 4 16.5 4 11.5V6L12 2.5Z"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinejoin="round"
                />
                <path
                  d="M8.5 12L10.8 14.3L15.8 9.3"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>

            <span>
              PrivacyGuard <strong>AI</strong>
            </span>
          </Link>

          <div className="showcase-content">

            <div className="showcase-badge">
              <span className="live-dot" />
              INTELLIGENT PRIVACY PROTECTION
            </div>

            <h1>
              Your privacy.
              <br />
              <span>Our intelligence.</span>
            </h1>

            <p>
              Experience smarter AI conversations with
              built-in protection for your sensitive information.
              Your data deserves a safer space.
            </p>

            <div className="security-visual">

              <div className="visual-orbit orbit-one" />
              <div className="visual-orbit orbit-two" />

              <div className="visual-shield">
                <svg viewBox="0 0 100 100" fill="none">
                  <path
                    d="M50 7L84 21V45C84 67 69 83 50 93C31 83 16 67 16 45V21L50 7Z"
                    stroke="url(#shieldGradient)"
                    strokeWidth="3"
                  />
                  <path
                    d="M35 50L45 60L66 38"
                    stroke="#72E8D0"
                    strokeWidth="4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <defs>
                    <linearGradient
                      id="shieldGradient"
                      x1="16"
                      y1="7"
                      x2="84"
                      y2="93"
                    >
                      <stop stopColor="#A78BFA" />
                      <stop offset="1" stopColor="#35D9C2" />
                    </linearGradient>
                  </defs>
                </svg>
              </div>

              <div className="visual-label visual-label-top">
                <span className="visual-label-dot" />
                Privacy layer active
              </div>

              <div className="visual-label visual-label-bottom">
                <span>✦</span>
                AI-powered protection
              </div>

            </div>

            <div className="showcase-features">
              <div>
                <span>01</span>
                <p>Detect sensitive data</p>
              </div>

              <div>
                <span>02</span>
                <p>Redact before AI processing</p>
              </div>

              <div>
                <span>03</span>
                <p>Chat with confidence</p>
              </div>
            </div>

          </div>

          <div className="showcase-footer">
            <span>BUILT WITH PRIVACY IN MIND</span>
            <span>© 2026 PrivacyGuard AI</span>
          </div>

        </section>

        {/* RIGHT LOGIN PANEL */}

        <section className="login-form-panel">

          <div className="login-form-content">

            <div className="mobile-login-logo">
              <span className="login-logo-icon">
                <svg viewBox="0 0 24 24" fill="none">
                  <path
                    d="M12 2.5L20 6V11.5C20 16.5 16.5 20 12 22C7.5 20 4 16.5 4 11.5V6L12 2.5Z"
                    stroke="currentColor"
                    strokeWidth="1.7"
                  />
                  <path
                    d="M8.5 12L10.8 14.3L15.8 9.3"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
              PrivacyGuard <strong>AI</strong>
            </div>

            <div className="login-heading">

              <span className="login-eyebrow">
                YOUR SECURE WORKSPACE
              </span>

              <h2>Welcome back.</h2>

              <p>
                Sign in to access your private AI workspace.
              </p>

            </div>

            {error && (
              <div className="auth-error" role="alert">
                {error}
              </div>
            )}

            <div className="google-login-section">

              <button
                type="button"
                className="google-login-button"
                onClick={handleGoogleLogin}
                disabled={loading || !isConfigured}
              >
                <img
                  src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg"
                  alt=""
                  className="google-original-logo"
                />

                <span>
                  {loading
                    ? 'Connecting securely...'
                    : 'Continue with Google'}
                </span>

                {!loading && (
                  <span className="google-arrow">↗</span>
                )}
              </button>

              <div className="login-divider">
                <span />
                <p>SECURE AUTHENTICATION</p>
                <span />
              </div>

              <div className="login-security-info">
                <span className="security-check">✓</span>
                <p>
                  Secure sign-in powered by Google and Supabase.
                </p>
              </div>

            </div>

            <div className="login-bottom">

              <div className="login-trust">
                <span>◈</span>
                Your privacy is always the priority.
              </div>

              <p>
                By continuing, you agree to use PrivacyGuard AI
                responsibly and securely.
              </p>

            </div>

          </div>

        </section>

      </div>

    </main>
  )
}