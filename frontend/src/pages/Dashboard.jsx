import { Link } from 'react-router-dom'

const stats = [
  { label: 'Messages processed', value: '—', note: 'No activity recorded yet', icon: '↗', index: '01' },
  { label: 'PII items detected', value: '—', note: 'Waiting for analyzed messages', icon: '◎', index: '02' },
  { label: 'Items redacted', value: '—', note: 'No redaction reports yet', icon: '✳', index: '03' },
  { label: 'Privacy insights', value: 'Pending', note: 'Available when activity is connected', icon: '◇', index: '04' },
]

const pipeline = [
  { number: '01', icon: '◎', title: 'PII detection', description: 'Identify supported sensitive information.' },
  { number: '02', icon: '✳', title: 'Data redaction', description: 'Replace detected values with placeholders.' },
  { number: '03', icon: '↗', title: 'AI processing', description: 'Process only the sanitized message.' },
]

export default function Dashboard() {
  return (
    <div className="page-stack dashboard-page dashboard-clean">
      <section className="dashboard-welcome">
        <div className="dashboard-welcome-copy">
          <span className="eyebrow"><i /> YOUR PRIVACY OVERVIEW</span>
          <h1>Good to see you.<br /><span>Your privacy, in focus.</span></h1>
          <p>A clear overview of your workspace and privacy activity.</p>
        </div>
        <Link to="/chat" className="primary-button dashboard-new-chat"><span>＋</span> New conversation <span className="button-arrow">↗</span></Link>
      </section>

      <section className="dashboard-metrics-section">
        <div className="dashboard-section-heading">
          <div>
            <span className="eyebrow">YOUR WORKSPACE</span>
            <h2>Privacy at a glance</h2>
            <p>Your activity summary. Metrics appear when the relevant integrations are available.</p>
          </div>
          <span className="metrics-caption"><i /> AWAITING ACTIVITY</span>
        </div>
        <div className="dashboard-metrics-grid">
          {stats.map((stat) => (
            <article className="dashboard-metric-card" key={stat.label}>
              <div className="metric-card-top"><span className="metric-index">{stat.index} / 04</span><span className="metric-icon">{stat.icon}</span></div>
              <span className="metric-label">{stat.label}</span>
              <strong className="metric-value">{stat.value}</strong>
              <span className="metric-note">{stat.note}</span>
              <span className="metric-bottom-line" />
            </article>
          ))}
        </div>
        <p className="dashboard-data-footnote"><span>i</span> Live activity statistics are not connected yet. No processing totals are being reported.</p>
      </section>

      <div className="dashboard-content-grid">
        <article className="dashboard-activity-panel">
          <div className="dashboard-panel-heading">
            <div><span className="eyebrow">YOUR TIMELINE</span><h2>Recent activity</h2><p>Your latest conversations and privacy events.</p></div>
            <Link to="/history" className="dashboard-view-link">View history <span>↗</span></Link>
          </div>
          <div className="dashboard-empty-state">
            <div className="empty-state-art">
              <div className="empty-art-circle empty-art-circle-one" />
              <div className="empty-art-circle empty-art-circle-two" />
              <div className="empty-art-icon">◷</div>
              <span className="empty-art-star">✳</span>
            </div>
            <span className="empty-state-kicker">A FRESH START</span>
            <h3>Your activity will appear here.</h3>
            <p>Open AI Studio to start a conversation. History will appear here when the conversation service is connected.</p>
            <Link to="/chat" className="dashboard-empty-action">Open AI Studio <span>→</span></Link>
          </div>
          <div className="activity-panel-footer"><span>ACTIVITY FEED</span><span>NO EVENTS LOADED</span></div>
        </article>

        <article className="dashboard-pipeline-panel">
          <div className="dashboard-panel-heading">
            <div><span className="eyebrow">PRIVACY WORKFLOW</span><h2>How protection works</h2><p>The intended processing sequence.</p></div>
            <span className="pipeline-mini-mark">PG<span>.</span></span>
          </div>
          <div className="dashboard-pipeline-list">
            {pipeline.map((step) => (
              <div className="dashboard-pipeline-step" key={step.number}>
                <span className="pipeline-step-number">{step.number}</span>
                <span className="pipeline-step-icon">{step.icon}</span>
                <div className="pipeline-step-copy"><strong>{step.title}</strong><p>{step.description}</p></div>
              </div>
            ))}
          </div>
          <div className="pipeline-panel-note"><span>ⓘ</span><p>Detection may miss information or flag non-sensitive text. It is not a guarantee of complete protection.</p></div>
          <Link to="/settings" className="pipeline-settings-link">Review privacy settings <span>→</span></Link>
        </article>
      </div>

      <section className="dashboard-bottom-banner">
        <div className="bottom-banner-mark">✳</div>
        <div><span>YOUR DATA. YOUR BOUNDARIES.</span><strong>Build safer habits with every prompt.</strong></div>
        <Link to="/chat">Open AI Studio <span>↗</span></Link>
      </section>
    </div>
  )
}
