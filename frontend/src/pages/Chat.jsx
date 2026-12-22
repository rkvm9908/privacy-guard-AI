
import { useState } from 'react'

export default function Chat() {
  const [message, setMessage] = useState('')

  return (
    <div className="page-stack">
      <div className="page-heading">
        <div>
          <span className="eyebrow">AI WORKSPACE</span>
          <h1>Private AI Chat</h1>
          <p>Your message will be checked for sensitive information before AI processing.</p>
        </div>
        <span className="privacy-badge">◈ Privacy-first</span>
      </div>

      <section className="chat-panel">
        <div className="chat-intro">
          <div className="chat-symbol">✧</div>
          <h2>How can I help you today?</h2>
          <p>Start a conversation. PrivacyGuard will inspect and redact supported PII before sending a sanitized prompt to Gemini.</p>
        </div>

        <div className="chat-notice">
          <strong>Privacy protection pipeline</strong>
          <span>PII Detection → Redaction → Validation → AI Processing</span>
        </div>

        <form className="chat-composer" onSubmit={(event) => event.preventDefault()}>
          <textarea
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            placeholder="Type your message here..."
            rows={4}
          />
          <div className="composer-footer">
            <span>Do not enter real personal or confidential information.</span>
            <button className="primary-button" type="submit" disabled={!message.trim()}>
              Send message →
            </button>
          </div>
        </form>
        <p className="implementation-note">Chat processing will be connected in the AI integration phase.</p>
      </section>
    </div>
  )
}
