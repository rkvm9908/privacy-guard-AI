import { useState } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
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
    <span className="google-login-brand-mark" aria-hidden="true">
      <svg viewBox="0 0 32 36" fill="none">
        <path d="M16 2.5 28 7.2v8.3c0 8-4.9 13.8-12 17.2C8.9 29.3 4 23.5 4 15.5V7.2L16 2.5Z" stroke="currentColor" strokeWidth="1.7" />
        <path d="m10.5 17.5 3.7 3.7 7.5-8" stroke="#C8F36A" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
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

  if (isAuthenticated) {
    return <Navigate to={destination} replace />
  }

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
    <main className="login-page google-only-login">
      <div className="login-atmosphere" aria-hidden="true">
        <span className="login-orbit login-orbit-one" />
        <span className="login-orbit login-orbit-two" />
        <span className="login-orbit login-orbit-three" />
        <span className="login-glow login-glow-one" />
        <span className="login-glow login-glow-two" />
        <span className="login-particle particle-one" />
        <span className="login-particle particle-two" />
        <span className="login-particle particle-three" />
      </div>

      <section className="google-login-card">
        <Link to="/login" className="google-login-brand" aria-label="PrivacyGuard AI">
          <BrandMark />
          <span>privacyguard<strong>AI</strong></span>
        </Link>

        <div className="google-login-visual" aria-hidden="true">
          <div className="google-login-visual-ring ring-a" />
          <div className="google-login-visual-ring ring-b" />
          <div className="google-login-shield">
            <svg viewBox="0 0 100 112" fill="none">
              <path d="M50 5 88 20v27c0 25-16 44-38 57C28 91 12 72 12 47V20L50 5Z" stroke="currentColor" strokeWidth="2.3" />
              <path d="m32 54 12 12 25-27" stroke="#C8F36A" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <span className="visual-orbit-dot" />
        </div>

        <div className="google-login-heading">
          <span className="login-eyebrow"><i /> PRIVATE BY DESIGN</span>
          <h1>Think freely.<br /><span>Sign in securely.</span></h1>
          <p>Your privacy-focused AI workspace, ready when you are.</p>
        </div>

        {successMessage && <div className="auth-success" role="status">{successMessage}</div>}
        {error && <div className="auth-error" role="alert">{error}</div>}

        <button
          type="button"
          className="google-login-button google-login-button-premium"
          onClick={handleGoogleLogin}
          disabled={oauthLoading}
          aria-busy={oauthLoading}
        >
          {oauthLoading ? (
            <span className="google-button-spinner" aria-hidden="true" />
          ) : (
            <GoogleMark />
          )}
          <span>{oauthLoading ? 'Connecting to Google…' : 'Continue with Google'}</span>
          <span className="google-button-arrow" aria-hidden="true">↗</span>
        </button>

        <div className="google-login-assurance">
          <span className="assurance-shield">✓</span>
          <span>Secure authentication powered by Supabase</span>
        </div>

        <p className="google-login-footnote">
          Automated PII detection can miss sensitive information. Avoid entering real confidential data in this demo.
        </p>
        <div className="google-login-footer"><span>PRIVACYGUARD AI</span><span>BUILT AROUND PRIVACY</span></div>
      </section>
    </main>
  )
}
