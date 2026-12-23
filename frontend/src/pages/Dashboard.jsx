import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getDashboardStats } from '../services/api'

const pipeline = [
  { number: '01', icon: '◎', title: 'PII detection', description: 'Identify supported sensitive information.' },
  { number: '02', icon: '✳', title: 'Data redaction', description: 'Replace detected values with placeholders.' },
  { number: '03', icon: '↗', title: 'AI processing', description: 'Process only the sanitized message.' },
]

function PrivacyOrbit() {
  return (
    <div className="dashboard-privacy-visual" aria-label="Privacy protection concept illustration">
      <div className="privacy-visual-grid" /><div className="privacy-orbit orbit-outer" /><div className="privacy-orbit orbit-middle" /><div className="privacy-orbit orbit-inner" />
      <span className="privacy-orbit-node node-top" /><span className="privacy-orbit-node node-right" /><span className="privacy-orbit-node node-bottom" /><span className="privacy-orbit-node node-left" />
      <div className="privacy-core">
        <svg viewBox="0 0 100 112" fill="none" aria-hidden="true">
          <path d="M50 5 88 20v27c0 25-16 44-38 57C28 91 12 72 12 47V20L50 5Z" stroke="currentColor" strokeWidth="2.2" />
          <path d="m32 54 12 12 25-27" stroke="#C8F36A" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
      <div className="privacy-float-card detection-card"><span className="privacy-float-icon">◎</span><span><strong>Detection layer</strong><small>Inspect supported data</small></span><i /></div>
      <div className="privacy-float-card redaction-card"><span className="privacy-float-icon">✳</span><span><strong>Redaction layer</strong><small>Replace sensitive values</small></span><i /></div>
      <span className="privacy-visual-caption">PRIVATE BY DESIGN · PG / 01</span>
    </div>
  )
}

function formatActivityDate(value) {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? 'Date unavailable' : date.toLocaleString()
}

function getErrorMessage(error) {
  const detail = error?.response?.data?.detail
  return typeof detail === 'string' && detail.trim() ? detail : 'Dashboard statistics could not be loaded. Please refresh the page.'
}

export default function Dashboard() {
  const [stats, setStats] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    const loadStats = async () => {
      try {
        const result = await getDashboardStats()
        if (active) { setStats(result); setError('') }
      } catch (requestError) {
        if (active) setError(getErrorMessage(requestError))
      } finally {
        if (active) setIsLoading(false)
      }
    }
    loadStats()
    return () => { active = false }
  }, [])

  const categoryEntries = Object.entries(stats?.detections_by_category || {}).sort((a, b) => b[1] - a[1])
  const metricCards = [
    { label: 'Messages processed', value: stats?.total_messages_processed, note: 'Saved user messages', icon: '↗', index: '01' },
    { label: 'PII items detected', value: stats?.total_pii_detected, note: 'Across saved privacy reports', icon: '◎', index: '02' },
    { label: 'Items redacted', value: stats?.total_items_redacted, note: 'Sensitive values replaced', icon: '✳', index: '03' },
    { label: 'PII categories', value: categoryEntries.length, note: 'Distinct detected categories', icon: '◇', index: '04' },
  ]

  return (
    <div className="page-stack dashboard-page dashboard-clean">
      <section className="dashboard-welcome">
        <div className="dashboard-welcome-copy"><span className="eyebrow"><i /> YOUR PRIVACY OVERVIEW</span><h1>Good to see you.<br /><span>Your privacy, in focus.</span></h1><p>A clear overview of your workspace and privacy activity.</p></div>
        <Link to="/chat" className="primary-button dashboard-new-chat"><span>＋</span> New conversation <span className="button-arrow">↗</span></Link>
      </section>

      <section className="dashboard-hero-card">
        <div className="dashboard-hero-copy">
          <span className="hero-kicker"><i>✳</i> THE PRIVATE WAY TO THINK OUT LOUD</span>
          <h2>Ideas deserve<br /><span>a safer space.</span></h2>
          <p>PrivacyGuard is designed to identify supported sensitive information and redact detected values before an AI request is processed.</p>
          <div className="dashboard-hero-actions"><Link to="/chat" className="hero-primary-link">Start a conversation <span>↗</span></Link><Link to="/settings" className="hero-secondary-link">Explore privacy settings <span>→</span></Link></div>
        </div>
        <PrivacyOrbit />
        <div className="dashboard-hero-footer"><span>THOUGHTFUL AI, BUILT AROUND PRIVACY</span><span>DETECT / REDACT / PROCESS</span></div>
      </section>

      <section className="dashboard-metrics-section">
        <div className="dashboard-section-heading">
          <div><span className="eyebrow">YOUR WORKSPACE</span><h2>Privacy at a glance</h2><p>Your activity summary from saved privacy reports.</p></div>
          <span className={`metrics-caption ${error ? 'metrics-caption-error' : ''}`}><i /> {isLoading ? 'LOADING ACTIVITY' : error ? 'DATA UNAVAILABLE' : 'LIVE METRICS'}</span>
        </div>
        <div className="dashboard-metrics-grid">
          {metricCards.map((stat) => (
            <article className={`dashboard-metric-card ${isLoading ? 'is-loading' : ''}`} key={stat.label}>
              <div className="metric-card-top"><span className="metric-index">{stat.index} / 04</span><span className="metric-icon">{stat.icon}</span></div>
              <span className="metric-label">{stat.label}</span>
              <strong className="metric-value">{isLoading || error ? '—' : (stat.value ?? 0).toLocaleString()}</strong>
              <span className="metric-note">{stat.note}</span><span className="metric-bottom-line" />
            </article>
          ))}
        </div>
        <p className="dashboard-data-footnote"><span>i</span>{error || 'Counts include saved messages and reports only. Unsaved chats are not included; detection totals are not a guarantee of complete protection.'}</p>

        <div className="dashboard-category-breakdown">
          <div className="dashboard-category-heading"><strong>Detected categories</strong><span>{categoryEntries.length} categories</span></div>
          {isLoading ? <p className="dashboard-category-empty">Loading category statistics…</p> : error ? <p className="dashboard-category-empty">Category statistics are unavailable.</p> : categoryEntries.length === 0 ? <p className="dashboard-category-empty">No PII categories have been recorded yet.</p> : (
            <div className="dashboard-category-list">
              {categoryEntries.map(([category, count]) => <span className="dashboard-category-chip" key={category}>{category.replaceAll('_', ' ')}<b>{count.toLocaleString()}</b></span>)}
            </div>
          )}
        </div>
      </section>

      <div className="dashboard-content-grid">
        <article className="dashboard-activity-panel">
          <div className="dashboard-panel-heading"><div><span className="eyebrow">YOUR TIMELINE</span><h2>Recent activity</h2><p>Privacy metadata only; message content is not shown here.</p></div><Link to="/history" className="dashboard-view-link">View history <span>↗</span></Link></div>
          {isLoading ? <div className="dashboard-empty-state"><p>Loading recent activity…</p></div> : error ? <div className="dashboard-empty-state"><h3>Activity is unavailable.</h3><p>{error}</p></div> : stats.recent_activity.length === 0 ? (
            <div className="dashboard-empty-state">
              <div className="empty-state-art"><div className="empty-art-circle empty-art-circle-one" /><div className="empty-art-circle empty-art-circle-two" /><div className="empty-art-icon">◷</div><span className="empty-art-star">✳</span></div>
              <span className="empty-state-kicker">A FRESH START</span><h3>Your activity will appear here.</h3><p>Start a conversation to see privacy activity after a message has passed the privacy checks and been saved.</p><Link to="/chat" className="dashboard-empty-action">Open AI Studio <span>→</span></Link>
            </div>
          ) : (
            <div className="dashboard-activity-list">
              {stats.recent_activity.map((activity, index) => (
                <Link
                  to={activity.conversation_id ? `/history?conversation_id=${encodeURIComponent(activity.conversation_id)}` : '/history'}
                  className="dashboard-activity-item"
                  key={`${activity.created_at}-${index}`}
                  aria-label="Open the saved conversation for this privacy activity"
                >
                  <span className="dashboard-activity-marker">✳</span>
                  <div className="dashboard-activity-copy"><strong>Privacy check completed</strong><span>{formatActivityDate(activity.created_at)}</span></div>
                  <div className="dashboard-activity-counts"><b>{activity.detection_count} detected</b><span>{activity.redaction_count} redacted</span></div>
                </Link>
              ))}
            </div>
          )}
          <div className="activity-panel-footer"><span>PRIVACY ACTIVITY</span><span>{isLoading ? 'LOADING' : error ? 'UNAVAILABLE' : `${stats?.recent_activity?.length || 0} RECENT EVENTS`}</span></div>
        </article>

        <article className="dashboard-pipeline-panel">
          <div className="dashboard-panel-heading"><div><span className="eyebrow">PRIVACY WORKFLOW</span><h2>How protection works</h2><p>The intended processing sequence.</p></div><span className="pipeline-mini-mark">PG<span>.</span></span></div>
          <div className="dashboard-pipeline-list">
            {pipeline.map((step) => <div className="dashboard-pipeline-step" key={step.number}><span className="pipeline-step-number">{step.number}</span><span className="pipeline-step-icon">{step.icon}</span><div className="pipeline-step-copy"><strong>{step.title}</strong><p>{step.description}</p></div></div>)}
          </div>
          <div className="pipeline-panel-note"><span>ⓘ</span><p>Detection may miss information or flag non-sensitive text. It is not a guarantee of complete protection.</p></div>
          <Link to="/settings" className="pipeline-settings-link">Review privacy settings <span>→</span></Link>
        </article>
      </div>

      <section className="dashboard-bottom-banner"><div className="bottom-banner-mark">✳</div><div><span>YOUR DATA. YOUR BOUNDARIES.</span><strong>Build safer habits with every prompt.</strong></div><Link to="/chat">Open AI Studio <span>↗</span></Link></section>
    </div>
  )
}