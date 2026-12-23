
import { useState } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/useAuth'
import '../../styles/login.css'

function GoogleMark() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.4 9.4 0 0 1-4.1 6.2v5.1h6.6c3.9-3.6 6.1-8.8 6.1-15Z"
      />
      <path
        fill="#34A853"
        d="M24 44c5.5 0 10.1-1.8 13.5-4.9l-6.6-5.1c-1.8 1.2-4.1 2-6.9 2-5.3 0-9.8-3.6-11.4-8.4H5.8v5.3A20 20 0 0 0 24 44Z"
      />
      <path
        fill="#FBBC05"
        d="M12.6 27.6a12 12 0 0 1 0-7.2v-5.3H5.8a20 20 0 0 0 0 17.8l6.8-5.3Z"
      />
      <path
        fill="#EA4335"
        d="M24 11.9c3 0 5.7 1 7.8 3.1l5.8-5.8C34.1 5.8 29.5 4 24 4A20 20 0 0 0 5.8 15.1l6.8 5.3C14.2 15.5 18.7 11.9 24 11.9Z"
      />
    </svg>
  )
}

function ShieldIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M12 3 19 6v5c0 4.6-2.9 8-7 10-4.1-2-7-5.4-7-10V6l7-3Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="m9 12 2 2 4-4"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function FloatingCard({ className, children }) {
  return (
    <div className={`lg-float-card ${className}`}>
      {children}
    </div>
  )
}

export default function LoginPage() {
  const {
    signInWithGoogle,
    isAuthenticated,
    isConfigured,
  } = useAuth()

  const location = useLocation()

  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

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

  const handleGoogleLogin = async () => {
    if (loading) return

    setError('')

    if (!isConfigured) {
      setError(
        'Supabase configuration is missing. Please check your environment variables.'
      )
      return
    }

    setLoading(true)

    try {
      const { error: authError } =
        await signInWithGoogle(destination)

      if (authError) throw authError
    } catch (requestError) {
      setError(
        requestError?.message ||
          'Unable to connect with Google. Please try again.'
      )
      setLoading(false)
    }
  }

  return (
    <main className="lg">
      <div className="lg-background">
        <div className="lg-glow lg-glow-one" />
        <div className="lg-glow lg-glow-two" />
        <div className="lg-grid" />
      </div>

      <section className="lg-left">
        <header className="lg-brand">
          <span className="lg-brand-logo">
            <ShieldIcon />
          </span>

          <span>
            PrivacyGuard<span className="lg-brand-highlight">AI</span>
          </span>
        </header>

        <div className="lg-hero">
          <div className="lg-pill">
            <span className="lg-live-dot" />
            INTELLIGENT PRIVACY PROTECTION
          </div>

          <h1>
            Your privacy.
            <br />
            <span>Your control.</span>
          </h1>

          <p className="lg-hero-description">
            Experience AI without exposing what matters.
            Protect your personal information while keeping
            your conversations natural.
          </p>

          <div className="lg-visual">
            <div className="lg-orbit lg-orbit-one" />
            <div className="lg-orbit lg-orbit-two" />

            <div className="lg-core">
              <ShieldIcon />
              <span>PRIVATE</span>
            </div>

            <FloatingCard className="lg-float-one">
              <span className="lg-float-icon">✉</span>
              <div>
                <strong>Email detected</strong>
                <small>Personal information</small>
              </div>
              <span className="lg-check">✓</span>
            </FloatingCard>

            <FloatingCard className="lg-float-two">
              <span className="lg-float-icon">⌕</span>
              <div>
                <strong>Information protected</strong>
                <small>Redaction complete</small>
              </div>
              <span className="lg-check">✓</span>
            </FloatingCard>

            <span className="lg-particle lg-particle-one" />
            <span className="lg-particle lg-particle-two" />
            <span className="lg-particle lg-particle-three" />
          </div>

          <div className="lg-features">
            <div>
              <span className="lg-feature-icon">✦</span>
              <span>Smart PII Detection</span>
            </div>

            <div>
              <span className="lg-feature-icon">◈</span>
              <span>Privacy-first AI</span>
            </div>

            <div>
              <span className="lg-feature-icon">✓</span>
              <span>Secure Access</span>
            </div>
          </div>
        </div>

        <footer className="lg-left-footer">
          Built for safer AI conversations.
        </footer>
      </section>

      <section className="lg-right">
        <div className="lg-mobile-brand">
          <span className="lg-brand-logo">
            <ShieldIcon />
          </span>
          PrivacyGuard<span className="lg-brand-highlight">AI</span>
        </div>

        <div className="lg-login-card">
          <div className="lg-card-top">
            <div className="lg-card-icon">
              <ShieldIcon />
            </div>

            <span className="lg-card-status">
              <span className="lg-live-dot" />
              SECURE LOGIN
            </span>
          </div>

          <div className="lg-heading">
            <span className="lg-eyebrow">WELCOME TO PRIVACYGUARD</span>

            <h2>Let's get you in.</h2>

            <p>
              Sign in securely and access your private AI workspace.
            </p>
          </div>

          {error && (
            <div className="lg-error" role="alert">
              {error}
            </div>
          )}

          <button
            type="button"
            className="lg-google-button"
            onClick={handleGoogleLogin}
            disabled={loading}
            aria-busy={loading}
          >
            {loading ? (
              <>
                <span className="lg-spinner" />
                Connecting...
              </>
            ) : (
              <>
                <GoogleMark />
                <span>Continue with Google</span>
                <span className="lg-button-arrow">→</span>
              </>
            )}
          </button>

          <div className="lg-divider">
            <span />
            <small>YOUR PRIVACY MATTERS</small>
            <span />
          </div>

          <div className="lg-trust">
            <div className="lg-trust-icon">
              <ShieldIcon />
            </div>

            <div>
              <strong>Secure authentication</strong>
              <p>
                Your Google account is used to authenticate
                your access through Supabase.
              </p>
            </div>
          </div>

          <div className="lg-bottom-note">
            By continuing, you agree to use PrivacyGuard AI
            responsibly.
          </div>
        </div>

        <footer className="lg-right-footer">
          <span>PrivacyGuard AI</span>
          <span>·</span>
          <span>Privacy by design</span>
        </footer>
      </section>
    </main>
  )
}
