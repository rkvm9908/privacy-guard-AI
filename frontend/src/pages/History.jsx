
export default function History() {
  return (
    <div className="page-stack">
      <div className="page-heading">
        <div>
          <span className="eyebrow">YOUR CONVERSATIONS</span>
          <h1>Chat history</h1>
          <p>Review your previously processed conversations.</p>
        </div>
      </div>
      <article className="content-card">
        <div className="empty-state">
          <span>◷</span>
          <strong>No conversations found</strong>
          <p>Your sanitized conversation history will appear here.</p>
        </div>
      </article>
    </div>
  )
}
