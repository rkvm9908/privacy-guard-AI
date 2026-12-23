import { useState } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/useAuth'

function GoogleMark() {
  return (
    <svg className="google-original-logo" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#4285F4" d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.4 9.4 0 0 1-4.1 6.2v5.1h6.6c3.9-3.6 6.1-8.8 6.1-15Z" />
      <path fill="#34A853" d="M24 44c5.5 0 10.1-1.8 13.5-4.9l-6.6-5.1c-1.8 1.2-4.1 2-6.9 2-5.3 0-9.8-3.6-11.4-8.4H5.8v5.3A20 20 0 0 0 24 44Z" />
      <path fill="#FBBC05" d="M12.6 27.6a12 12 0 0 1 0-7.2v-5.3H5.8a20 20 0 0 0 0 17.8l6.8-5.3Z" />
      <path fill="#EA4335" d="M24 11.9c3 0 5.7 1 7.8 3.1l5.8-5.8C34.1 5.8 29.5 4 24 4A20 20 0 0 0 5.8 15.1l6.8 5.3C14.2 15.5 18.7 11.9 24 11.9Z" />
    </svg>
  )
}

function BrandMark() {
  return (
    <span className="login-brand-emblem" aria-hidden="true">
      <svg viewBox="0 0 36 40" fill="none">
        <path d="M18 2.5 32 8v9.2c0 9.1-5.7 15.6-14 20.1C9.7 32.8 4 26.3 4 17.2V8l14-5.5Z" stroke="currentColor" strokeWidth="1.8" />
        <path d="m11.5 19 4.3 4.2 8.8-9.2" stroke="#C8F36A" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  )
}

function PrivacyArtwork() {
  return (
    <div className="login-artwork" aria-hidden="true">
      <div className="login-art-grid" />
      <div className="login-art-orbit art-orbit-one" />
      <div className="login-art-orbit art-orbit-two" />
      <div className="login-art-orbit art-orbit-three" />
      <div className="login-art-shield">
        <svg viewBox="0 0 120 136" fill="none">
          <path d="M60 5 108 24v34c0 31-20 54-48 69C32 112 12 89 12 58V24L60 5Z" stroke="currentColor" strokeWidth="2" />
          <path d="m39 65 14 14 29-31" stroke="#C8F36A" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
      <div className="login-art-chip chip-detect">
        <span>◎</span>
        <div>
          <strong>PII detection</strong>
          <small>Identify sensitive data</small>
        </div>
        <i />
      </div>
      <div className="login-art-chip chip-redact">
        <span>✳</span>
        <div>
          <strong>Smart redaction</strong>
          <small>Replace before AI processing</small>
        </div>
        <i />
      </div>
      <span className="login-art-spark spark-a">✳</span>
      <span className="login-art-spark spark-b">✧</span>
      <div className="login-art-caption"><span>01 — PRIVATE BY DESIGN</span><span>DETECT · REDACT · PROTECT</span></div>
    </div>
  )
}

export default function Login() {
  const { signInWithGoogle, isAuthenticated, isConfigured } = useAuth()
  const location = useLocation()
  const [error, setError] = useState('')
  const [oauthLoading, setOauthLoading] = useState(false)

  const successMessage = location.state?.message
  const requestedPath = location.state?.from?.pathname
  const destination =
    typeof requestedPath === 'string' &&
    requestedPath.startsWith('/') &&
    !requestedPath.startsWith('//')
      ? requestedPath
      : '/dashboard'

  if (isAuthenticated) return <Navigate to={destination} replace />

  const handleGoogleLogin = async () => {
    if (oauthLoading) return
    setError('')

    if (!isConfigured) {
      setError('Supabase configuration is missing. Check your frontend environment variables.')
      return
    }

    setOauthLoading(true)
    try {
      const { error: authError } = await signInWithGoogle(destination)
      if (authError) throw authError
    } catch (requestError) {
      setError(requestError?.message || 'Google sign-in could not be started. Please try again.')
      setOauthLoading(false)
    }
  }

  return (
    <main className="login-page login-experience">
      <div className="login-experience-bg" aria-hidden="true">
        <span className="login-bg-glow glow-left" />
        <span className="login-bg-glow glow-right" />
        <span className="login-bg-grain" />
      </div>

      <div className="login-experience-shell">
        <section className="login-story-panel">
          <div className="login-experience-brand">
            <BrandMark />
            <span>privacyguard<small>AI</small></span>
          </div>
          <div className="login-story-copy">
            <span className="login-story-kicker"><i /> YOUR PRIVATE AI WORKSPACE</span>
            <h1>Keep your ideas.<br /><span>Protect your privacy.</span></h1>
            <p>A calmer space to think, create and explore — with privacy-aware workflows at the heart of the experience.</p>
          </div>
          <PrivacyArtwork />
          <div className="login-story-bottom">
            <span>BUILT AROUND YOUR BOUNDARIES</span>
            <span>PRIVACYGUARD AI <b>© 2026</b></span>
          </div>
        </section>

        <section className="login-access-panel">
          <div className="login-access-topline">
            <span>WELCOME BACK</span>
            <span className="login-secure-label"><i /> SECURE ACCESS</span>
          </div>
          <div className="login-access-content">
            <div className="login-access-icon"><BrandMark /></div>
            <span className="login-access-eyebrow">YOUR WORKSPACE AWAITS</span>
            <h2>Sign in to<br /><span>PrivacyGuard.</span></h2>
            <p>Continue with your Google account to access your privacy workspace.</p>

            {successMessage && <div className="auth-success" role="status">{successMessage}</div>}
            {error && <div className="auth-error" role="alert">{error}</div>}

            <button
              type="button"
              className="google-login-button login-google-cta"
              onClick={handleGoogleLogin}
              disabled={oauthLoading}
              aria-busy={oauthLoading}
            >
              {oauthLoading ? <span className="google-button-spinner" aria-hidden="true" /> : <GoogleMark />}
              <span>{oauthLoading ? 'Connecting to Google…' : 'Continue with Google'}</span>
              {!oauthLoading && <span className="login-cta-arrow" aria-hidden="true">↗</span>}
            </button>

            <div className="login-access-divider">
              <span>ONE ACCOUNT. PRIVATE WORKSPACE.</span>
            </div>
            <div className="login-access-benefits">
              <div><span>✓</span><p><strong>Simple sign-in</strong><small>No separate password to remember.</small></p></div>
              <div><span>◇</span><p><strong>Secure authentication</strong><small>Identity handled by Google and Supabase.</small></p></div>
            </div>
          </div>
          <div className="login-access-footer">
            <span>By continuing, you agree to use this workspace responsibly.</span>
            <span>PRIVACY FIRST <b>·</b> ALWAYS</span>
          </div>
        </section>
      </div>
    </main>
  )
}
