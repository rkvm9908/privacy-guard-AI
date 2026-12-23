import { useAuth } from '../context/useAuth'

function SettingRow({ icon, title, description, status }) {
  return (
    <div className="settings-row">
      <span className="settings-icon">{icon}</span>
      <div className="settings-row-copy"><h3>{title}</h3><p>{description}</p></div>
      <span className="settings-status">{status}</span>
    </div>
  )
}

export default function Settings() {
  const { user } = useAuth()
  const email = user?.email || 'Authenticated Google account'

  return (
    <div className="page-stack settings-page">
      <div className="page-heading"><div><span className="eyebrow"><i /> CONTROL CENTRE</span><h1>Privacy & settings</h1><p>Understand how your account and privacy preferences are handled.</p></div></div>

      <article className="settings-profile-card">
        <div className="settings-profile-avatar">{email.charAt(0).toUpperCase()}</div>
        <div><span className="eyebrow">SIGNED-IN ACCOUNT</span><h2>{email}</h2><p>Authentication managed by Google and Supabase.</p></div>
        <span className="privacy-badge"><i /> Connected</span>
      </article>

      <section className="settings-section">
        <div className="settings-section-heading"><span className="eyebrow">ACCOUNT & ACCESS</span><h2>Account security</h2><p>Your sign-in and session information.</p></div>
        <article className="content-card settings-card">
          <SettingRow icon="◉" title="Google authentication" description="Your Google account is used to sign in to PrivacyGuard AI." status="Enabled" />
          <SettingRow icon="⌑" title="Session management" description="Your authenticated session is managed through Supabase Auth." status="Managed" />
        </article>
      </section>

      <section className="settings-section">
        <div className="settings-section-heading"><span className="eyebrow">DATA & PRIVACY</span><h2>Privacy preferences</h2><p>How the application is designed to handle your information.</p></div>
        <article className="content-card settings-card">
          <SettingRow icon="◎" title="PII detection" description="Supported personal information is inspected before external AI processing." status="Planned" />
          <SettingRow icon="✳" title="Automatic redaction" description="Detected values are replaced with placeholders before AI requests." status="Planned" />
          <SettingRow icon="◷" title="Conversation retention" description="Only permitted sanitized content should be stored in chat history." status="Planned" />
        </article>
      </section>

      <div className="settings-notice"><span>ⓘ</span><p><strong>Important privacy note</strong> Automated PII detection can produce false positives and may miss sensitive details. Do not enter real personal, financial, medical, or confidential information in this demo.</p></div>
    </div>
  )
}
