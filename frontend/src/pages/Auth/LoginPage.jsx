import { useState } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/useAuth'

function ShieldIcon({ className = '' }) {
  return (
    <svg className={className} viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <path d="M24 4 40 10.5v11.2c0 10.2-6.7 17.2-16 22.3C14.7 38.9 8 31.9 8 21.7V10.5L24 4Z" stroke="currentColor" strokeWidth="2" />
      <path d="m16.5 23.5 5 5 10-11" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export default function Login() {
  const { signInWithGoogle, isAuthenticated, isConfigured } = useAuth()
  const location = useLocation()
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const destination = location.state?.from?.pathname || '/dashboard'

  if (isAuthenticated) return <Navigate to={destination} replace />

  const handleGoogleLogin = async () => {
    setError('')
    if (!isConfigured) {
      setError('Supabase configuration is missing. Check your frontend environment variables.')
      return
    }

    try {
      setLoading(true)
      await signInWithGoogle()
    } catch (err) {
      setError(err.message || 'Google sign-in could not be started. Please try again.')
      setLoading(false)
    }
  }

  return (
    <main className="login-page">
      <div className="login-noise" />
      <div className="login-orb login-orb-one" />
      <div className="login-orb login-orb-two" />

      <div className="login-shell">
        <section className="login-story">
          <Link to="/login" className="login-brand">
            <span className="login-brand-mark"><ShieldIcon /></span>
            <span>PrivacyGuard <b>AI</b></span>
          </Link>

          <div className="story-main">
            <div className="story-pill"><i /> INTELLIGENT PRIVACY LAYER</div>
            <h1>Think freely.<br /><span>Share safely.</span></h1>
            <p className="story-description">
              A smarter space for AI conversations, with an additional privacy layer that checks for sensitive information before it reaches an external AI provider.
            </p>

            <div className="story-visual" aria-hidden="true">
              <div className="visual-ring visual-ring-one" />
              <div className="visual-ring visual-ring-two" />
              <div className="visual-core"><ShieldIcon /></div>
              <div className="visual-chip chip-top"><i /> PII detection</div>
              <div className="visual-chip chip-bottom"><span>✦</span> Redaction layer</div>
              <div className="visual-spark spark-one">✧</div>
              <div className="visual-spark spark-two">·</div>
            </div>

            <div className="story-steps">
              <div><span>01</span><p>Detect sensitive details</p></div>
              <div><span>02</span><p>Redact before AI processing</p></div>
              <div><span>03</span><p>Review privacy insights</p></div>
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
              <span className="login-brand-mark"><ShieldIcon /></span>
              <span>PrivacyGuard <b>AI</b></span>
            </div>
            <div className="login-heading">
              <span className="login-eyebrow">YOUR PRIVATE WORKSPACE</span>
              <h2>Welcome back<span>.</span></h2>
              <p>Sign in to continue to your privacy-first AI workspace.</p>
            </div>

            {error && <div className="auth-error" role="alert">{error}</div>}

            <button
              type="button"
              className="google-login-button"
              onClick={handleGoogleLogin}
              disabled={loading || !isConfigured}
            >
              <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="" className="google-original-logo" />
              <span>{loading ? 'Connecting securely…' : 'Continue with Google'}</span>
              <span className="google-button-arrow">↗</span>
            </button>

            <div className="login-assurance">
              <span className="assurance-line" />
              <span>SECURE AUTHENTICATION</span>
              <span className="assurance-line" />
            </div>

            <div className="login-security">
              <span className="security-lock">⌑</span>
              <p>Authentication is securely handled by Google and Supabase. Your password is never shared with this application.</p>
            </div>

            <div className="login-disclaimer">
              <span>◈</span>
              <p>PrivacyGuard helps reduce exposure of supported sensitive data. Automated detection may not identify every sensitive detail.</p>
            </div>

            <p className="login-terms">By continuing, you agree to use this demo responsibly. <Link to="/login">Privacy-first AI</Link></p>
          </div>
        </section>
      </div>
    </main>
  )
}
