
import { Link } from 'react-router-dom'

const stats = [
  { label: 'Messages processed', value: '0', note: 'Total messages' },
  { label: 'PII items detected', value: '0', note: 'Sensitive items identified' },
  { label: 'Items redacted', value: '0', note: 'Values protected' },
  { label: 'Privacy score', value: '—', note: 'Awaiting activity' },
]

export default function Dashboard() {
  return (
    <div className="page-stack">
      <div className="page-heading">
        <div>
          <span className="eyebrow">OVERVIEW</span>
          <h1>Your privacy dashboard</h1>
          <p>Monitor your AI conversations and privacy activity.</p>
        </div>
        <Link to="/chat" className="primary-button">＋ New conversation</Link>
      </div>

      <div className="welcome-panel">
        <div>
          <span className="eyebrow">PRIVACY-FIRST AI</span>
          <h2>Your conversations deserve privacy.</h2>
          <p>Detect and redact sensitive information before messages reach the external AI provider.</p>
          <Link to="/chat" className="panel-link">Start a secure conversation →</Link>
        </div>
        <div className="shield-art">◈</div>
      </div>

      <div className="stats-grid">
        {stats.map((stat) => (
          <article className="stat-card" key={stat.label}>
            <span>{stat.label}</span>
            <strong>{stat.value}</strong>
            <small>{stat.note}</small>
          </article>
        ))}
      </div>

      <article className="content-card">
        <div className="card-heading">
          <div>
            <h2>Recent activity</h2>
            <p>Your latest privacy processing activity will appear here.</p>
          </div>
          <Link to="/history">View history →</Link>
        </div>
        <div className="empty-state">
          <span>◷</span>
          <strong>No activity yet</strong>
          <p>Start your first conversation to see your privacy reports.</p>
        </div>
      </article>
    </div>
  )
}
