import { Link } from 'react-router-dom'

export default function History() {
  return (
    <div className="page-stack history-page">
      <div className="page-heading">
        <div><span className="eyebrow"><i /> YOUR ACTIVITY</span><h1>Conversation history</h1><p>Find and revisit your previously processed conversations.</p></div>
        <Link to="/chat" className="primary-button"><span>＋</span> New conversation</Link>
      </div>

      <section className="history-toolbar">
        <div className="history-search"><span>⌕</span><input type="search" placeholder="Search conversations" aria-label="Search conversations" disabled /><kbd>⌘ K</kbd></div>
        <span className="history-filter">All conversations <span>⌄</span></span>
      </section>

      <article className="content-card history-content">
        <div className="history-empty-art"><div className="history-file file-back" /><div className="history-file file-front"><span>✧</span><i /><i /><i /></div><div className="history-clock">◷</div></div>
        <span className="eyebrow">A FRESH START</span>
        <h2>No conversations yet</h2>
        <p>Your sanitized conversations will be listed here after chat history is connected.</p>
        <Link to="/chat" className="primary-button">Start a conversation <span>→</span></Link>
      </article>
      <p className="history-footnote">Only permitted sanitized conversation content is intended to be stored.</p>
    </div>
  )
}
