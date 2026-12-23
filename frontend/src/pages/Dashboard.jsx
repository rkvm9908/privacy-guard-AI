import { Link } from 'react-router-dom'

const stats = [
  { label: 'Messages processed', value: '—', note: 'Activity will appear here', icon: '↗', tone: 'violet' },
  { label: 'PII items detected', value: '—', note: 'Across analyzed messages', icon: '◎', tone: 'cyan' },
  { label: 'Items redacted', value: '—', note: 'Sensitive values replaced', icon: '✳', tone: 'blue' },
  { label: 'Privacy insights', value: 'Ready', note: 'Based on detected activity', icon: '◇', tone: 'green' },
]

export default function Dashboard() {
  return (
    <div className="page-stack dashboard-page">
      <div className="page-heading">
        <div>
          <span className="eyebrow"><i /> YOUR PRIVACY OVERVIEW</span>
          <h1>Your privacy, at a glance.</h1>
          <p>A clearer view of your AI activity and sensitive-data handling.</p>
        </div>
        <Link to="/chat" className="primary-button"><span>＋</span> New conversation</Link>
      </div>

      <section className="welcome-panel">
        <div className="welcome-copy">
          <span className="welcome-kicker"><span>✦</span> PRIVACY-FIRST AI WORKSPACE</span>
          <h2>Make room for better<br /><em>conversations.</em></h2>
          <p>PrivacyGuard checks supported sensitive information and redacts detected values before a sanitized message is sent to the AI provider.</p>
          <Link to="/chat" className="welcome-action">Start a secure conversation <span>→</span></Link>
        </div>
        <div className="welcome-art" aria-hidden="true">
          <div className="welcome-orbit orbit-a" />
          <div className="welcome-orbit orbit-b" />
          <div className="welcome-shield"><svg viewBox="0 0 100 110" fill="none"><path d="M50 5 88 20v27c0 25-16 44-38 57C28 91 12 72 12 47V20L50 5Z" stroke="url(#wg)" strokeWidth="2.5"/><path d="m32 54 12 12 25-27" stroke="#73E8D2" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/><defs><linearGradient id="wg" x1="12" y1="5" x2="88" y2="104"><stop stopColor="#B5A4FF"/><stop offset="1" stopColor="#42D9C5"/></linearGradient></defs></svg></div>
          <span className="art-tag art-tag-one"><i /> Detection layer</span>
          <span className="art-tag art-tag-two">✧ Data redaction</span>
        </div>
      </section>

      <div className="section-heading">
        <div><span className="eyebrow">LIVE OVERVIEW</span><h2>Privacy activity</h2></div>
        <span className="data-note">Statistics appear after API integration</span>
      </div>

      <div className="stats-grid">
        {stats.map((stat) => (
          <article className="stat-card" key={stat.label}>
            <div className="stat-card-top"><span>{stat.label}</span><span className={`stat-icon ${stat.tone}`}>{stat.icon}</span></div>
            <strong>{stat.value}</strong>
            <small>{stat.note}</small>
          </article>
        ))}
      </div>

      <div className="dashboard-lower">
        <article className="content-card activity-card">
          <div className="card-heading">
            <div><span className="eyebrow">YOUR WORKSPACE</span><h2>Recent activity</h2><p>Your latest privacy processing events.</p></div>
            <Link to="/history">View all <span>→</span></Link>
          </div>
          <div className="empty-state">
            <div className="empty-illustration"><span>◷</span><i /><b /></div>
            <strong>Your activity starts here</strong>
            <p>Once you begin chatting, your sanitized conversations and privacy reports will appear here.</p>
            <Link to="/chat" className="text-action">Start your first conversation →</Link>
          </div>
        </article>

        <article className="content-card pipeline-card">
          <div className="card-heading"><div><span className="eyebrow">HOW IT WORKS</span><h2>Privacy pipeline</h2><p>Designed to reduce sensitive-data exposure.</p></div></div>
          <div className="pipeline-list">
            <div><span className="pipeline-number">01</span><span className="pipeline-icon">◎</span><div><strong>PII detection</strong><p>Inspect for supported sensitive data.</p></div></div>
            <div><span className="pipeline-number">02</span><span className="pipeline-icon">✳</span><div><strong>Data redaction</strong><p>Replace detected values with placeholders.</p></div></div>
            <div><span className="pipeline-number">03</span><span className="pipeline-icon">↗</span><div><strong>AI processing</strong><p>Send only the sanitized prompt.</p></div></div>
          </div>
          <p className="pipeline-footnote">Detection can miss information or flag non-sensitive text. It is not a guarantee.</p>
        </article>
      </div>
    </div>
  )
}
