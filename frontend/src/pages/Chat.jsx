import { useState } from 'react'

const chatApiReady = false

const suggestions = [
  {
    icon: '✧',
    title: 'Learn something',
    description: 'Explain privacy-preserving AI',
    prompt: 'Explain how privacy-preserving AI works using a simple example.',
  },
  {
    icon: '⌘',
    title: 'Build an idea',
    description: 'Plan a Python project',
    prompt: 'Help me plan a small Python project with clear milestones.',
  },
  {
    icon: '⌁',
    title: 'Solve a problem',
    description: 'Debug a React component',
    prompt: 'Give me a step-by-step approach to debug a React component.',
  },
]

export default function Chat() {
  const [message, setMessage] = useState('')

  const handleSubmit = (event) => {
    event.preventDefault()
    // Chat API is not implemented yet. Keep the draft local and do not
    // imply that a message has been sent or processed.
  }

  return (
    <div className="page-stack chat-page">
      <div className="page-heading">
        <div>
          <span className="eyebrow"><i /> PRIVATE AI WORKSPACE</span>
          <h1>What’s on your mind?</h1>
          <p>
            A focused space for questions, ideas and problem-solving.
            Privacy processing must be connected before messages can be sent.
          </p>
        </div>
        <span className="privacy-badge"><i /> Privacy layer planned</span>
      </div>

      <section className="chat-panel">
        <div className="chat-topline">
          <span><i /> NEW CONVERSATION</span>
          <span>Gemini integration · Backend connection pending</span>
        </div>

        <div className="chat-intro">
          <div className="chat-symbol"><span>✳</span><i /></div>
          <span className="chat-welcome-label">A CLEARER WAY TO THINK</span>
          <h2>Let’s think things through.</h2>
          <p>
            Choose a starting point or write your own prompt. These drafts
            remain in this page until the privacy pipeline and chat endpoint
            are implemented and verified.
          </p>

          <div className="suggestion-grid">
            {suggestions.map((suggestion) => (
              <button
                type="button"
                key={suggestion.title}
                onClick={() => setMessage(suggestion.prompt)}
              >
                <span>{suggestion.icon}</span>
                <b>{suggestion.title}</b>
                <small>{suggestion.description}</small>
              </button>
            ))}
          </div>
        </div>

        <div className="chat-notice" role="note">
          <span className="notice-icon">◈</span>
          <div>
            <strong>Privacy comes before sending</strong>
            <p>
              The chat API is not connected yet. Do not enter real personal,
              financial, medical or confidential information.
            </p>
          </div>
        </div>

        <form className="chat-composer" onSubmit={handleSubmit}>
          <textarea
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            placeholder="Write a draft message..."
            rows={3}
            maxLength={4000}
            aria-label="Write your message"
            aria-describedby="chat-composer-note"
          />
          <div className="composer-footer">
            <span id="chat-composer-note">
              {message.length}/4000 · Draft only; not sent to an AI provider.
            </span>
            <button
              className="primary-button"
              type="submit"
              disabled={!message.trim() || !chatApiReady}
              title="Chat sending will be enabled after the backend privacy pipeline is connected."
            >
              Send message <span>↑</span>
            </button>
          </div>
        </form>

        <p className="implementation-note">
          Sending is disabled until the authenticated chat endpoint, PII
          detection, redaction and response validation are implemented.
        </p>
      </section>
    </div>
  )
}
