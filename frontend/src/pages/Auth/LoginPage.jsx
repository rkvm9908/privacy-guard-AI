import { useState } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/useAuth'
import '../../styles/login.css'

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
    <main className="lg">
      <section className="lg-story">
        <p className="lg-brand">PrivacyGuard AI</p>
        <h1 className="lg-title">Ask freely. Keep the personal parts private.</h1>
        <p className="lg-text">PrivacyGuard is built to hide supported personal details before a message reaches an AI model.</p>
        <div className="lg-demo">
          <small>Example</small>
          <p>Email <span className="lg-redacted">EMAIL_ADDRESS_1</span> or call <span className="lg-redacted">IN_PHONE_NUMBER_1</span> about my order.</p>
        </div>
      </section>

      <section className="lg-access">
        <div className="lg-box">
          <h2 className="lg-heading">Sign in</h2>
          <p className="lg-text">Use your Google account to open your workspace.</p>
          {successMessage && <p role="status">{successMessage}</p>}
          {error && <p className="lg-error" role="alert">{error}</p>}
          <button type="button" className="lg-button" onClick={handleGoogleLogin} disabled={oauthLoading} aria-busy={oauthLoading}>
            <GoogleMark />
            {oauthLoading ? 'Connecting to Google…' : 'Continue with Google'}
          </button>
          <p className="lg-note">Automatic detection can miss details. Don’t enter real sensitive data in this demo.</p>
        </div>
      </section>
    </main>
  )
}
