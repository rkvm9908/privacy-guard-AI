
export default function Settings() {
  return (
    <div className="page-stack">
      <div className="page-heading">
        <div>
          <span className="eyebrow">PREFERENCES</span>
          <h1>Privacy settings</h1>
          <p>Manage your account and privacy preferences.</p>
        </div>
      </div>

      <article className="content-card settings-item">
        <div>
          <h2>Account security</h2>
          <p>Your account authentication is managed securely through Supabase Auth.</p>
        </div>
        <span className="privacy-badge">Supabase Auth</span>
      </article>

      <article className="content-card settings-item">
        <div>
          <h2>Privacy processing</h2>
          <p>Supported PII detection and redaction will be configurable here.</p>
        </div>
        <span className="privacy-badge">Privacy-first</span>
      </article>

      <article className="content-card settings-item">
        <div>
          <h2>Chat history</h2>
          <p>Only permitted sanitized conversation content will be stored.</p>
        </div>
        <span className="privacy-badge">Protected</span>
      </article>
    </div>
  )
}
