import { useState } from 'react'

export default function Chat() {
  const [message, setMessage] = useState('')

  return (
    <div className="page-stack chat-page">
      <div className="page-heading">
        <div>
          <span className="eyebrow"><i /> PRIVATE AI WORKSPACE</span>
          <h1>What’s on your mind?</h1>
          <p>Start with a question. Your message is intended to pass through privacy checks before AI processing.</p>
        </div>
        <span className="privacy-badge"><i /> Privacy layer</span>
      </div>

      <section className="chat-panel">
        <div className="chat-topline"><span><i /> NEW CONVERSATION</span><span>Gemini AI · Provider configured on backend</span></div>
        <div className="chat-intro">
          <div className="chat-symbol"><span>✳</span><i /></div>
          <span className="chat-welcome-label">HELLO, THERE</span>
          <h2>Let’s think things through.</h2>
          <p>Ask a question, explore an idea, or work through a problem. PrivacyGuard is designed to detect and redact supported sensitive details before external AI processing.</p>
          <div className="suggestion-grid">
            <button type="button" onClick={() => setMessage('Explain how privacy-preserving AI works using a simple example.')}> <span>✧</span><b>Learn something</b><small>Explain privacy-preserving AI</small></button>
            <button type="button" onClick={() => setMessage('Help me plan a small Python project with clear milestones.')}> <span>⌘</span><b>Build an idea</b><small>Plan a Python project</small></button>
            <button type="button" onClick={() => setMessage('Give me a step-by-step approach to debug a React component.')}> <span>⌁</span><b>Solve a problem</b><small>Debug a React component</small></button>
          </div>
        </div>

        <div className="chat-notice"><span className="notice-icon">◈</span><div><strong>Your privacy matters</strong><p>Use synthetic examples during this demo. Automated detection may not catch every sensitive detail.</p></div></div>

        <form className="chat-composer" onSubmit={(event) => event.preventDefault()}>
          <textarea value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Message PrivacyGuard AI…" rows={3} aria-label="Write your message" />
          <div className="composer-footer">
            <span>↳ Avoid entering real personal or confidential information.</span>
            <button className="primary-button" type="submit" disabled={!message.trim()}>Send message <span>↑</span></button>
          </div>
        </form>
        <p className="implementation-note">Chat API connection is pending in the implementation plan. Messages are not sent yet.</p>
      </section>
    </div>
  )
}
