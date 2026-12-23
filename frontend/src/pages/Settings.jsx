import { useAuth } from '../context/useAuth'

function SettingRow({ icon, title, description, status, index }) {
  return (
    <div className="settings-feature-row">
      <span className="settings-feature-index">{index}</span>
      <span className="settings-feature-icon" aria-hidden="true">{icon}</span>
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
    <div className="page-stack settings-page settings-redesign">
      <div className="page-heading settings-hero-heading">
        <div>
          <span className="eyebrow"><i /> CONTROL CENTRE</span>
          <h1>Privacy & settings</h1>
          <p>Your account, access and privacy controls — organised in one place.</p>
        </div>
        <div className="settings-heading-mark"><span>PG</span><i>✳</i></div>
      </div>

      <article className="settings-profile-card settings-profile-redesign">
        <div className="settings-profile-avatar" aria-hidden="true">{initial}</div>
        <div className="settings-profile-copy">
          <span className="eyebrow">SIGNED-IN ACCOUNT</span>
          <h2>{email}</h2>
          <p>Authentication and session management are handled by Supabase.</p>
        </div>
        <span className="privacy-badge"><i /> Authenticated</span>
      </article>

      <section className="settings-section settings-feature-section account-feature-section">
        <div className="settings-section-heading settings-feature-heading">
          <div className="settings-section-symbol">⌘</div>
          <div>
            <span className="eyebrow">01 / ACCOUNT & ACCESS</span>
            <h2>Account security</h2>
            <p>Understand how your identity and active session are managed.</p>
          </div>
          <span className="settings-section-count">02 CONTROLS</span>
        </div>
        <article className="content-card settings-card settings-feature-card">
          <SettingRow index="01" icon="◎" title="Supabase authentication" description="Your configured sign-in provider securely manages account identity." status="Connected" />
          <SettingRow index="02" icon="⌑" title="Session management" description="Your active session is restored and monitored by the authentication provider." status="Managed" />
        </article>
      </section>

      <section className="settings-section settings-feature-section privacy-feature-section">
        <div className="settings-section-heading settings-feature-heading">
          <div className="settings-section-symbol">✳</div>
          <div>
            <span className="eyebrow">02 / DATA & PRIVACY</span>
            <h2>Privacy controls</h2>
            <p>A transparent view of the safeguards planned for your data.</p>
          </div>
          <span className="settings-section-count">03 SAFEGUARDS</span>
        </div>
        <article className="content-card settings-card settings-feature-card">
          <SettingRow index="01" icon="◎" title="PII detection" description="Supported personal information can be inspected before external AI processing." status="In progress" />
          <SettingRow index="02" icon="✳" title="Automatic redaction" description="Detected values must be replaced before a prompt can reach the AI provider." status="In progress" />
          <SettingRow index="03" icon="◷" title="Conversation retention" description="History should contain only permitted sanitized content, subject to the retention policy." status="Not available" />
        </article>
      </section>

      <div className="settings-notice settings-notice-redesign" role="note">
        <span aria-hidden="true">ⓘ</span>
        <p><strong>Privacy reminder</strong> Automated PII detection can produce false positives and may miss sensitive details. Do not enter real personal, financial, medical, or confidential information in this demo.</p>
      </div>
    </div>
  )
}
