
import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../context/useAuth'
import api from '../services/api'
import '../styles/settings.css'

function Icon({ name }) {
  const paths = {
    shield: <><path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11z" /><path d="m9 12 2 2 4-4" /></>,
    user: <><circle cx="12" cy="8" r="4" /><path d="M5 21a7 7 0 0 1 14 0" /></>,
    clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
    eye: <><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></>,
    lock: <><rect x="4" y="10" width="16" height="11" rx="2" /><path d="M8 10V7a4 4 0 1 1 8 0v3" /></>,
    logout: <><path d="M10 17l5-5-5-5M15 12H3" /><path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6" /></>,
    check: <path d="m5 12 4 4L19 6" />,
    refresh: <><path d="M20 7v5h-5" /><path d="M4 17v-5h5" /><path d="M5.6 9a7 7 0 0 1 11.6-2L20 12M4 12l2.8 5a7 7 0 0 0 11.6-2" /></>,
    info: <><circle cx="12" cy="12" r="10" /><path d="M12 11v5M12 8h.01" /></>,
  }

  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  )
}

function Toggle({ checked, disabled, onChange, label }) {
  return (
    <button
      type="button"
      className={`settings-toggle ${checked ? 'is-on' : ''}`}
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
    >
      <span />
    </button>
  )
}

function PreferenceRow({
  icon,
  title,
  description,
  checked,
  disabled,
  saving,
  onChange,
  label,
}) {
  return (
    <div className="settings-preference">
      <div className="settings-preference-icon">
        <Icon name={icon} />
      </div>

      <div className="settings-preference-copy">
        <h3>{title}</h3>
        <p>{description}</p>
        {saving && <span className="settings-saving">Saving preference...</span>}
      </div>

      <Toggle
        checked={checked}
        disabled={disabled}
        onChange={onChange}
        label={label}
      />
    </div>
  )
}

function formatDate(value) {
  if (!value) return 'Not available'

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return 'Not available'

  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
}

function getErrorMessage(error) {
  const status = error?.response?.status

  if (status === 401) return 'Your session has expired. Please sign in again.'
  if (status === 429) return 'Too many requests. Please try again shortly.'
  if (status >= 500) return 'Settings service is temporarily unavailable.'

  return error?.response?.data?.detail || 'Unable to complete this action.'
}

export default function Settings() {
  const { user, session, logout } = useAuth()

  const [settings, setSettings] = useState(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [saving, setSaving] = useState('')
  const [actionError, setActionError] = useState('')
  const [loggingOut, setLoggingOut] = useState(false)

  const email = user?.email || 'Authenticated account'
  const initial = email.charAt(0).toUpperCase()
  const provider = user?.app_metadata?.provider || 'Google'

const loadSettings = useCallback(async () => {
  setLoading(true)
  setLoadError('')

  try {
    const response = await api.get('/api/v1/settings')

    setSettings({
      save_chat_history: response.data.save_chat_history,
      show_privacy_reports: response.data.show_privacy_reports,
      updated_at: response.data.updated_at,
    })
  } catch (error) {
    setLoadError(getErrorMessage(error))
  } finally {
    setLoading(false)
  }
}, [])

useEffect(() => {
  let cancelled = false

  const timer = setTimeout(() => {
    if (!cancelled) {
      loadSettings()
    }
  }, 0)

  return () => {
    cancelled = true
    clearTimeout(timer)
  }
}, [loadSettings])

  async function updatePreference(key, value) {
    if (!settings || saving) return

    const previousValue = settings[key]

    setSettings((current) => ({
      ...current,
      [key]: value,
    }))
    setSaving(key)
    setActionError('')

    try {
      const response = await api.put('/api/v1/settings', {
        [key]: value,
      })

      setSettings({
        save_chat_history: response.data.save_chat_history,
        show_privacy_reports: response.data.show_privacy_reports,
        updated_at: response.data.updated_at,
      })
    } catch (error) {
      setSettings((current) => ({
        ...current,
        [key]: previousValue,
      }))
      setActionError(getErrorMessage(error))
    } finally {
      setSaving('')
    }
  }

  async function handleLogout() {
    const confirmed = window.confirm('Are you sure you want to sign out?')

    if (!confirmed) return

    setLoggingOut(true)
    setActionError('')

    try {
      await logout()
    } catch (error) {
      setActionError(getErrorMessage(error))
      setLoggingOut(false)
    }
  }

  return (
    <main className="settings-page">
      <header className="settings-header">
        <div>
          <span className="settings-eyebrow">
            <span />
            CONTROL CENTRE
          </span>

          <h1>Privacy & <span>settings</span></h1>

          <p>Manage your account and choose how PrivacyGuard AI handles your activity.</p>
        </div>

        <div className="settings-header-art">
          <span className="settings-art-ring" />
          <span className="settings-art-ring second" />
          <div><Icon name="shield" /></div>
        </div>
      </header>

      {actionError && (
        <div className="settings-alert" role="alert">
          <Icon name="info" />
          <span>{actionError}</span>
          <button type="button" onClick={() => setActionError('')}>×</button>
        </div>
      )}

      <section className="settings-account-card">
        <div className="settings-account-avatar">{initial}</div>

        <div className="settings-account-info">
          <span className="settings-label">SIGNED-IN ACCOUNT</span>
          <h2>{email}</h2>
          <p>Your identity is managed by Supabase authentication.</p>
        </div>

        <span className="settings-connected">
          <i />
          Connected
        </span>
      </section>

      <section className="settings-section">
        <div className="settings-section-heading">
          <div className="settings-section-icon"><Icon name="user" /></div>
          <div>
            <span className="settings-label">01 / ACCOUNT</span>
            <h2>Account information</h2>
            <p>Your current authentication details.</p>
          </div>
        </div>

        <div className="settings-card">
          <div className="settings-info-row">
            <span className="settings-info-icon"><Icon name="user" /></span>
            <div>
              <span>Account email</span>
              <strong>{email}</strong>
            </div>
          </div>

          <div className="settings-info-row">
            <span className="settings-info-icon"><Icon name="lock" /></span>
            <div>
              <span>Sign-in provider</span>
              <strong>{provider.charAt(0).toUpperCase() + provider.slice(1)} OAuth</strong>
            </div>
          </div>

          <div className="settings-info-row">
            <span className="settings-info-icon"><Icon name="clock" /></span>
            <div>
              <span>Current session</span>
              <strong>
                {session?.expires_at
                  ? `Expires ${formatDate(session.expires_at * 1000)}`
                  : 'Managed by Supabase'}
              </strong>
            </div>
          </div>
        </div>
      </section>

      <section className="settings-section">
        <div className="settings-section-heading">
          <div className="settings-section-icon"><Icon name="shield" /></div>
          <div>
            <span className="settings-label">02 / PRIVACY</span>
            <h2>Privacy preferences</h2>
            <p>Control the storage of conversations and visibility of privacy reports.</p>
          </div>
        </div>

        <div className="settings-card settings-preferences-card">
          {loading ? (
            <div className="settings-loading">
              <span className="settings-spinner" />
              Loading your preferences...
            </div>
          ) : loadError ? (
            <div className="settings-load-error">
              <Icon name="info" />
              <p>{loadError}</p>
              <button type="button" onClick={loadSettings}>
                <Icon name="refresh" /> Retry
              </button>
            </div>
          ) : settings ? (
            <>
              <PreferenceRow
                icon="clock"
                title="Save chat history"
                description="When enabled, sanitized conversations are saved so you can revisit them later. Turning this off prevents new chat turns from being saved."
                checked={settings.save_chat_history}
                disabled={Boolean(saving)}
                saving={saving === 'save_chat_history'}
                label="Save chat history"
                onChange={(value) => updatePreference('save_chat_history', value)}
              />

              <div className="settings-preference-divider" />

              <PreferenceRow
                icon="eye"
                title="Show privacy reports"
                description="Choose whether privacy detection summaries are displayed in your chat experience."
                checked={settings.show_privacy_reports}
                disabled={Boolean(saving)}
                saving={saving === 'show_privacy_reports'}
                label="Show privacy reports"
                onChange={(value) => updatePreference('show_privacy_reports', value)}
              />

              <p className="settings-updated">
                Preferences are saved to your account when changed.
                {settings.updated_at && ` Last updated ${formatDate(settings.updated_at)}.`}
              </p>
            </>
          ) : null}
        </div>
      </section>

      <section className="settings-section">
        <div className="settings-section-heading">
          <div className="settings-section-icon"><Icon name="lock" /></div>
          <div>
            <span className="settings-label">03 / SECURITY</span>
            <h2>Session & sign-out</h2>
            <p>End your current authenticated session on this device.</p>
          </div>
        </div>

        <div className="settings-logout-card">
          <div className="settings-logout-copy">
            <strong>Sign out of PrivacyGuard AI</strong>
            <p>You will need to sign in with Google again to access your workspace.</p>
          </div>

          <button
            type="button"
            className="settings-logout-button"
            onClick={handleLogout}
            disabled={loggingOut}
          >
            <Icon name="logout" />
            {loggingOut ? 'Signing out...' : 'Sign out'}
          </button>
        </div>
      </section>

      <footer className="settings-privacy-note">
        <Icon name="shield" />
        <p>
          <strong>A note about privacy</strong>
          Automated PII detection may miss sensitive information. These settings do not guarantee that every sensitive value will be detected or removed.
        </p>
      </footer>
    </main>
  )
}
