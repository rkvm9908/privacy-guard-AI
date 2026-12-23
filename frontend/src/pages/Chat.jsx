import { useState } from 'react'
import { sendChatMessage } from '../services/api'
import MessageContent from '../components/MessageContent'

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

function getErrorMessage(error) {
  const detail = error?.response?.data?.detail

  if (typeof detail === 'string' && detail.trim()) return detail
  if (error?.code === 'ECONNABORTED') {
    return 'The request took too long. Please try again; your message was not saved.'
  }
  if (!error?.response && error?.request) {
    return 'Cannot reach the PrivacyGuard backend. Check that the backend is running and VITE_API_BASE_URL is correct.'
  }
  if (error?.message === 'Your session has expired. Please sign in again.') {
    return error.message
  }
  if (error?.message === 'Authentication service is not configured.') {
    return error.message
  }

  return 'The message could not be processed. Please try again.'
}

export default function Chat() {
  const [message, setMessage] = useState('')
  const [messages, setMessages] = useState([])
  const [conversationId, setConversationId] = useState(null)
  const [isSending, setIsSending] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (event) => {
    event.preventDefault()

    const submittedMessage = message.trim()
    if (!submittedMessage || isSending) return

    setError('')
    setIsSending(true)

    try {
      const result = await sendChatMessage({
        message: submittedMessage,
        conversationId,
      })
      const timestamp = Date.now()

      // Display only the sanitized prompt returned by the backend.
      setMessages((current) => [
        ...current,
        {
          id: `${timestamp}-user`,
          role: 'user',
          content: result.sanitized_message,
          privacy: result.privacy,
        },
        {
          id: `${timestamp}-assistant`,
          role: 'assistant',
          content: result.assistant_message,
        },
      ])
      setConversationId(result.conversation_id || null)
      setMessage('')
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setIsSending(false)
    }
  }

  const startNewConversation = () => {
    if (isSending) return

    setMessages([])
    setConversationId(null)
    setMessage('')
    setError('')
  }

  return (
    <div className="page-stack chat-page">
      <div className="page-heading">
        <div>
          <span className="eyebrow">
            <i /> PRIVATE AI WORKSPACE
          </span>
          <h1>What’s on your mind?</h1>
          <p>
            Your message is checked by the PrivacyGuard backend before sanitized
            content is sent to the AI provider.
          </p>
        </div>
        <span className="privacy-badge">
          <i /> Server-side privacy checks
        </span>
      </div>

      <section className="chat-panel">
        <div className="chat-topline">
          <span>
            <i /> {conversationId ? 'SAVED CONVERSATION' : 'NEW CONVERSATION'}
          </span>
          <button
            className="chat-new-button"
            type="button"
            onClick={startNewConversation}
            disabled={isSending || (messages.length === 0 && !conversationId)}
          >
            ＋ New chat
          </button>
        </div>

        {messages.length === 0 ? (
          <div className="chat-intro">
            <div className="chat-symbol">
              <span>✳</span>
              <i />
            </div>
            <span className="chat-welcome-label">A CLEARER WAY TO THINK</span>
            <h2>Let’s think things through.</h2>
            <p>
              Choose a starting point or write your own prompt. Detected
              sensitive values are replaced before AI processing.
            </p>

            <div className="suggestion-grid">
              {suggestions.map((suggestion) => (
                <button
                  type="button"
                  key={suggestion.title}
                  onClick={() => setMessage(suggestion.prompt)}
                  disabled={isSending}
                >
                  <span>{suggestion.icon}</span>
                  <b>{suggestion.title}</b>
                  <small>{suggestion.description}</small>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="chat-thread" aria-live="polite">
            {messages.map((item) => (
              <article
                className={`chat-message chat-message-${item.role}`}
                key={item.id}
              >
                <div className="chat-message-heading">
                  <strong>
                    {item.role === 'user'
                      ? 'You · Sanitized prompt'
                      : 'PrivacyGuard AI'}
                  </strong>
                  {item.role === 'user' && item.privacy && (
                    <span className="chat-privacy-count">
                      {item.privacy.redaction_count} redacted
                    </span>
                  )}
                </div>

                <MessageContent content={item.content} />

                {item.role === 'user' && item.privacy && (
                  <small className="chat-privacy-detail">
                    {item.privacy.detection_count} detected ·{' '}
                    {item.privacy.privacy_check_passed
                      ? 'Privacy check passed'
                      : 'Privacy check not confirmed'}
                  </small>
                )}
              </article>
            ))}

            {isSending && (
              <div className="chat-loading" role="status">
                <span className="chat-loading-dot" />
                Checking privacy and generating a response…
              </div>
            )}
          </div>
        )}

        <div className="chat-notice" role="note">
          <span className="notice-icon">◈</span>
          <div>
            <strong>Privacy comes before AI processing</strong>
            <p>
              Only sanitized prompt content is intended for Gemini. Detection
              can miss information, so use synthetic data in demos and avoid
              entering real personal or confidential information.
            </p>
          </div>
        </div>

        {error && (
          <p className="chat-error" role="alert">
            <strong>Message not sent.</strong> {error}
          </p>
        )}

        <form className="chat-composer" onSubmit={handleSubmit}>
          <textarea
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            placeholder="Write your message..."
            rows={3}
            maxLength={4000}
            aria-label="Write your message"
            aria-describedby="chat-composer-note"
            disabled={isSending}
          />
          <div className="composer-footer">
            <span id="chat-composer-note">
              {message.length}/4000 · Sent to the privacy backend for checking.
            </span>
            <button
              className="primary-button"
              type="submit"
              disabled={!message.trim() || isSending}
            >
              {isSending ? 'Processing…' : 'Send message'} <span>↑</span>
            </button>
          </div>
        </form>

        <p className="implementation-note">
          The chat transcript displays the sanitized prompt returned by the
          backend. Original prompts are not added to the conversation history.
        </p>
      </section>
    </div>
  )
}
