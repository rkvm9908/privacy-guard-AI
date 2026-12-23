import { useAuth } from '../context/useAuth'

function SettingRow({ icon, title, description, status }) {
  return (
    <div className="settings-row">
      <span className="settings-icon" aria-hidden="true">{icon}</span>
      <div className="settings-row-copy">
        <h3>{title}</h3>
        <p>{description}</p>
      </div>
      <span className="settings-status">{status}</span>
    </div>
  )
}

export default function Settings() {
  const { user } = useAuth()
  const email = user?.email || 'Authenticated account'
  const initial = email.charAt(0).toUpperCase()

  return (
    <div className="page-stack settings-page">
      <div className="page-heading">
        <div>
          <span className="eyebrow"><i /> CONTROL CENTRE</span>
          <h1>Privacy & settings</h1>
          <p>
            Review your account and understand which privacy controls are
            currently available in this version.
          </p>
        </div>
      </div>

      <article className="settings-profile-card">
        <div className="settings-profile-avatar" aria-hidden="true">{initial}</div>
        <div>
          <span className="eyebrow">SIGNED-IN ACCOUNT</span>
          <h2>{email}</h2>
          <p>Authentication and session management are handled by Supabase.</p>
        </div>
        <span className="privacy-badge"><i /> Authenticated</span>
      </article>

      <section className="settings-section">
        <div className="settings-section-heading">
          <span className="eyebrow">ACCOUNT & ACCESS</span>
          <h2>Account security</h2>
          <p>How your account access is managed.</p>
        </div>

        <article className="content-card settings-card">
          <SettingRow
            icon="◉"
            title="Supabase authentication"
            description="Email/password and configured OAuth sign-in are managed by Supabase Auth."
            status="Connected"
          />
          <SettingRow
            icon="⌑"
            title="Session management"
            description="Your signed-in session is restored and monitored by the authentication provider."
            status="Managed"
          />
        </article>
      </section>

      <section className="settings-section">
        <div className="settings-section-heading">
          <span className="eyebrow">DATA & PRIVACY</span>
          <h2>Privacy controls</h2>
          <p>Planned safeguards for the complete privacy-processing workflow.</p>
        </div>

        <article className="content-card settings-card">
          <SettingRow
            icon="◎"
            title="PII detection"
            description="Supported personal information will be inspected before external AI processing."
            status="In progress"
          />
          <SettingRow
            icon="✳"
            title="Automatic redaction"
            description="Detected values must be replaced before a prompt can reach the AI provider."
            status="In progress"
          />
          <SettingRow
            icon="◷"
            title="Conversation retention"
            description="History should contain only permitted sanitized content, subject to the retention policy."
            status="Not available"
          />
        </article>
      </section>

      <div className="settings-notice" role="note">
        <span aria-hidden="true">ⓘ</span>
        <p>
          <strong>Important privacy note</strong>{' '}
          Automated PII detection can produce false positives and may miss
          sensitive details. Do not enter real personal, financial, medical,
          or confidential information in this demo.
        </p>
      </div>
    </div>
  )
}
