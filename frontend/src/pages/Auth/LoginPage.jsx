
import { useState } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/useAuth'

function ShieldIcon({ className = '' }) {
  return (
    <svg className={className} viewBox="0 0 48 48" fill="none" aria-hidden="true">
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
  )
}

function GoogleIcon() {
  return (
    <img
      src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg"
      alt=""
      className="google-original-logo"
      width="20"
      height="20"
    />
  )
}

function LoadingScreen() {
  return (
    <main className="auth-loading-page" aria-live="polite">
      <div className="auth-loading-card">
        <span className="auth-loading-logo">
          <ShieldIcon />
        </span>
        <span className="auth-spinner" />
        <p>Restoring your secure session...</p>
        <span className="auth-loading-caption">PRIVACYGUARD AI</span>
      </div>
    </main>
  )
}

export default function LoginPage() {
  const {
    signInWithGoogle,
    isAuthenticated,
    isConfigured,
    loading: authLoading,
  } = useAuth()

  const location = useLocation()
  const [error, setError] = useState('')
  const [oauthLoading, setOauthLoading] = useState(false)

  const requestedLocation = location.state?.from

  const requestedPath =
    typeof requestedLocation?.pathname === 'string' &&
    requestedLocation.pathname.startsWith('/') &&
    !requestedLocation.pathname.startsWith('//')
      ? `${requestedLocation.pathname}${requestedLocation.search || ''}${requestedLocation.hash || ''}`
      : '/dashboard'

  if (authLoading) {
    return <LoadingScreen />
  }

  if (isAuthenticated) {
    return <Navigate to={requestedPath} replace />
  }

  const handleGoogleLogin = async () => {
    if (oauthLoading) return

    setError('')

    if (!isConfigured) {
      setError(
        'Supabase is not configured. Add the required environment variables and restart the frontend.',
      )
      return
    }

    setOauthLoading(true)

    try {
      await signInWithGoogle(requestedPath)
    } catch (err) {
      setError(
        err?.message || 'Google sign-in could not be started. Please try again.',
      )
      setOauthLoading(false)
    }
  }

  return (
    <main className="login-page">
      <div className="login-noise" aria-hidden="true" />
      <div className="login-orb login-orb-one" aria-hidden="true" />
      <div className="login-orb login-orb-two" aria-hidden="true" />

      <div className="login-shell">
        <section className="login-story">
          <div className="login-brand">
            <span className="login-brand-mark">
              <ShieldIcon />
            </span>
            <span>PrivacyGuard <b>AI</b></span>
          </div>

          <div className="story-main">
            <div className="story-pill">
              <i /> INTELLIGENT PRIVACY LAYER
            </div>

            <h1>
              Think freely.
              <br />
              <span>Share safely.</span>
            </h1>

            <p className="story-description">
              A smarter space for AI conversations, with an additional
              privacy layer designed to detect and redact supported
              sensitive information before external AI processing.
            </p>

            <div className="story-visual" aria-hidden="true">
              <div className="visual-ring visual-ring-one" />
              <div className="visual-ring visual-ring-two" />

              <div className="visual-core">
                <ShieldIcon />
              </div>

              <div className="visual-chip chip-top">
                <i /> PII detection
              </div>

              <div className="visual-chip chip-bottom">
                <span>✦</span> Redaction layer
              </div>

              <div className="visual-spark spark-one">✧</div>
              <div className="visual-spark spark-two">·</div>
            </div>

            <div className="story-steps">
              <div>
                <span>01</span>
                <p>Detect sensitive details</p>
              </div>
              <div>
                <span>02</span>
                <p>Redact before AI processing</p>
              </div>
              <div>
                <span>03</span>
                <p>Review privacy insights</p>
              </div>
            </div>
          </div>

          <div className="story-footer">
            <span>BUILT AROUND PRIVACY</span>
            <span>© 2026 PrivacyGuard AI</span>
          </div>
        </section>

        <section className="login-panel">
          <div className="login-panel-inner">
            <div className="login-mobile-brand">
              <span className="login-brand-mark">
                <ShieldIcon />
              </span>
              <span>PrivacyGuard <b>AI</b></span>
            </div>

            <div className="login-heading">
              <span className="login-eyebrow">YOUR PRIVATE WORKSPACE</span>
              <h2>Welcome back<span>.</span></h2>
              <p>
                Sign in to continue to your privacy-first AI workspace.
              </p>
            </div>

            {error && (
              <div className="auth-error" role="alert">
                <span aria-hidden="true">!</span>
                <p>{error}</p>
              </div>
            )}

            {!isConfigured && (
              <div className="auth-config-notice" role="status">
                <strong>Configuration required</strong>
                <p>
                  Configure your Supabase project URL and publishable key
                  before signing in.
                </p>
              </div>
            )}

            <button
              type="button"
              className="google-login-button"
              onClick={handleGoogleLogin}
              disabled={oauthLoading || !isConfigured}
              aria-busy={oauthLoading}
            >
              {oauthLoading ? (
                <span className="google-button-spinner" aria-hidden="true" />
              ) : (
                <GoogleIcon />
              )}

              <span>
                {oauthLoading
                  ? 'Connecting securely...'
                  : 'Continue with Google'}
              </span>

              <span className="google-button-arrow" aria-hidden="true">
                ↗
              </span>
            </button>

            <div className="login-assurance">
              <span className="assurance-line" />
              <span>SECURE AUTHENTICATION</span>
              <span className="assurance-line" />
            </div>

            <div className="login-security">
              <span className="security-lock" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none">
                  <rect
                    x="4.5"
                    y="10"
                    width="15"
                    height="11"
                    rx="2.5"
                    stroke="currentColor"
                    strokeWidth="1.7"
                  />
                  <path
                    d="M8 10V7a4 4 0 0 1 8 0v3"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                  />
                  <path
                    d="M12 14v3"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
              <p>
                Authentication is handled by Google and Supabase.
                This application does not receive your Google password.
              </p>
            </div>

            <div className="login-disclaimer">
              <span aria-hidden="true">◈</span>
              <p>
                Automated privacy detection may miss sensitive information.
                It does not guarantee complete protection.
              </p>
            </div>

            <p className="login-terms">
              Use synthetic examples while testing. Do not submit real
              personal or confidential information to this demo.
            </p>
          </div>
        </section>
      </div>
    </main>
  )
}
