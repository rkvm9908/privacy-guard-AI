import { Link } from 'react-router-dom'

const stats = [
  { label: 'Messages processed', value: '—', note: 'Activity will appear here', icon: '↗', tone: 'violet', index: '01' },
  { label: 'PII items detected', value: '—', note: 'Across analyzed messages', icon: '◎', tone: 'cyan', index: '02' },
  { label: 'Items redacted', value: '—', note: 'Sensitive values replaced', icon: '✳', tone: 'blue', index: '03' },
  { label: 'Privacy insights', value: 'Ready', note: 'Based on detected activity', icon: '◇', tone: 'green', index: '04' },
]

const pipeline = [
  { number: '01', icon: '◎', title: 'PII detection', description: 'Inspect for supported sensitive data.', status: 'DETECTION' },
  { number: '02', icon: '✳', title: 'Data redaction', description: 'Replace detected values with placeholders.', status: 'PROTECTION' },
  { number: '03', icon: '↗', title: 'AI processing', description: 'Send only the sanitized prompt.', status: 'PROCESSING' },
]

export default function Dashboard() {
  return (
    <div className="page-stack dashboard-page dashboard-refresh">
      <div className="dashboard-topline">
        <div className="page-heading dashboard-heading">
          <div>
            <span className="eyebrow"><i /> YOUR PRIVACY OVERVIEW</span>
            <h1>Good to see you.<br /><span>Your privacy, in focus.</span></h1>
            <p>A calmer, clearer view of your AI activity and sensitive-data handling.</p>
          </div>
          <Link to="/chat" className="primary-button dashboard-new-chat"><span>＋</span> New conversation <span className="button-arrow">↗</span></Link>
        </div>
        <div className="dashboard-date-chip"><span className="date-chip-dot" /> PERSONAL WORKSPACE <span className="date-chip-divider" /> PRIVACY OVERVIEW</div>
      </div>

      <section className="dashboard-hero">
        <div className="dashboard-hero-text">
          <span className="hero-overline"><span className="hero-spark">✳</span> THE PRIVATE WAY TO THINK OUT LOUD</span>
          <h2>Ideas deserve<br />a <em>safer space.</em></h2>
          <p>PrivacyGuard checks supported sensitive information and redacts detected values before a sanitized message is sent to the AI provider.</p>
          <div className="hero-actions">
            <Link to="/chat" className="hero-primary-action">Start a secure conversation <span>↗</span></Link>
            <Link to="/settings" className="hero-secondary-action">Explore privacy settings <span>→</span></Link>
          </div>
        </div>
        <div className="dashboard-hero-visual" aria-hidden="true">
          <div className="hero-visual-grid" />
          <div className="hero-ring hero-ring-outer" />
          <div className="hero-ring hero-ring-middle" />
          <div className="hero-ring hero-ring-inner" />
          <div className="hero-shield-wrap">
            <svg viewBox="0 0 120 136" fill="none">
              <path d="M60 7 105 24v34c0 30-19 53-45 68C34 111 15 88 15 58V24L60 7Z" fill="url(#shieldFill)" fillOpacity=".13" stroke="url(#shieldStroke)" strokeWidth="2.2" />
              <path d="M60 20 94 33v25c0 23-14 41-34 53C40 99 26 81 26 58V33l34-13Z" stroke="#C9F36A" strokeOpacity=".32" />
              <path d="m42 66 12 12 25-28" stroke="#D7F89A" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
              <defs>
                <linearGradient id="shieldFill" x1="15" y1="7" x2="105" y2="126"><stop stopColor="#C9F36A" /><stop offset="1" stopColor="#63C9A8" /></linearGradient>
                <linearGradient id="shieldStroke" x1="15" y1="7" x2="105" y2="126"><stop stopColor="#D8F89B" /><stop offset="1" stopColor="#64CBB1" /></linearGradient>
              </defs>
            </svg>
          </div>
          <div className="hero-float-card hero-float-detection"><span className="float-card-icon">◎</span><span><b>Detection layer</b><small>Inspecting sensitive data</small></span><i /></div>
          <div className="hero-float-card hero-float-redaction"><span className="float-card-icon">✳</span><span><b>Redaction layer</b><small>Replace before AI</small></span><i /></div>
          <span className="hero-coordinate hero-coordinate-top">PG / 01</span>
          <span className="hero-coordinate hero-coordinate-bottom">PRIVACY BY DESIGN</span>
        </div>
        <div className="hero-bottom-line"><span>THOUGHTFUL AI, BUILT AROUND PRIVACY</span><span>01 — 03 <b>•</b> DETECT / REDACT / PROCESS</span></div>
      </section>

      <section className="dashboard-metrics-section">
        <div className="dashboard-section-heading">
          <div><span className="eyebrow">YOUR WORKSPACE</span><h2>Privacy at a glance</h2><p>A snapshot of your privacy activity.</p></div>
          <span className="metrics-caption"><i /> LIVE METRICS <b>·</b> AWAITING ACTIVITY</span>
        </div>
        <div className="dashboard-metrics-grid">
          {stats.map((stat) => (
            <article className="dashboard-metric-card" key={stat.label}>
              <div className="metric-card-top"><span className="metric-index">{stat.index} / 04</span><span className={`metric-icon metric-${stat.tone}`}>{stat.icon}</span></div>
              <span className="metric-label">{stat.label}</span>
              <strong className="metric-value">{stat.value}</strong>
              <span className="metric-note">{stat.note}</span>
              <span className="metric-bottom-line" />
            </article>
          ))}
        </div>
        <p className="dashboard-data-footnote"><span>i</span> Activity statistics will populate when the corresponding backend integration is available.</p>
      </section>

      <div className="dashboard-content-grid">
        <article className="dashboard-activity-panel">
          <div className="dashboard-panel-heading">
            <div><span className="eyebrow">YOUR TIMELINE</span><h2>Recent activity</h2><p>Your latest privacy processing events.</p></div>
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
            <h3>Your story starts with a conversation.</h3>
            <p>Once you begin chatting, your sanitized conversations and privacy reports will appear here.</p>
            <Link to="/chat" className="dashboard-empty-action">Start your first conversation <span>→</span></Link>
          </div>
          <div className="activity-panel-footer"><span>ACTIVITY FEED</span><span>NO EVENTS YET</span></div>
        </article>

        <article className="dashboard-pipeline-panel">
          <div className="dashboard-panel-heading">
            <div><span className="eyebrow">BEHIND THE SCENES</span><h2>Privacy pipeline</h2><p>Designed to reduce sensitive-data exposure.</p></div>
            <span className="pipeline-mini-mark">PG<span>.</span></span>
          </div>
          <div className="dashboard-pipeline-list">
            {pipeline.map((step) => (
              <div className="dashboard-pipeline-step" key={step.number}>
                <span className="pipeline-step-number">{step.number}</span>
                <span className="pipeline-step-icon">{step.icon}</span>
                <div className="pipeline-step-copy"><strong>{step.title}</strong><p>{step.description}</p></div>
                <span className="pipeline-step-status">{step.status}</span>
              </div>
            ))}
          </div>
          <div className="pipeline-panel-note"><span>↗</span><p>Detection can miss information or flag non-sensitive text. It is not a guarantee.</p></div>
          <Link to="/settings" className="pipeline-settings-link">Review privacy settings <span>→</span></Link>
        </article>
      </div>

      <section className="dashboard-bottom-banner">
        <div className="bottom-banner-mark">✳</div>
        <div><span>YOUR DATA. YOUR BOUNDARIES.</span><strong>Make privacy part of every prompt.</strong></div>
        <Link to="/chat">Open AI Studio <span>↗</span></Link>
      </section>
    </div>
  )
}
