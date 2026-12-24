
import { useEffect, useRef, useState } from 'react'
import api from '../services/api'
import '../styles/chat.css'

const suggestions = [
  {
    icon: '✦',
    title: 'Explain a concept',
    prompt: 'Explain how privacy-preserving AI works in simple terms.',
  },
  {
    icon: '⌘',
    title: 'Help with coding',
    prompt: 'Help me build a beginner-friendly Python project.',
  },
  {
    icon: '⚡',
    title: 'Explore AI',
    prompt: 'What are the most interesting applications of generative AI?',
  },
]

function Icon({ name, size = 20 }) {
  const paths = {
    send: <><path d="m22 2-7 20-4-9-9-4Z" /><path d="M22 2 11 13" /></>,
    plus: <><path d="M12 5v14" /><path d="M5 12h14" /></>,
    shield: <><path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z" /><path d="m9 12 2 2 4-4" /></>,
    copy: <><rect x="8" y="8" width="13" height="13" rx="2" /><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3" /></>,
    check: <path d="m5 12 4 4L19 6" />,
    sparkles: <><path d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-2-5.8L4 11l6-2.2L12 3Z" /><path d="m19 14 1.2 2.8L23 18l-2.8 1.2L19 22l-1.2-2.8L15 18l2.8-1.2L19 14Z" /></>,
    alert: <><path d="M12 9v4" /><path d="M12 17h.01" /><path d="M10.3 3.9 1.8 18.2A2 2 0 0 0 3.5 21h17a2 2 0 0 0 1.7-2.8L13.7 3.9a2 2 0 0 0-3.4 0Z" /></>,
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  )
}

/*
 * Converts AI Markdown output into readable plain text.
 * This function is used only for displaying assistant messages.
 * Original message content remains unchanged.
 */
function formatAIResponse(content) {
  if (typeof content !== 'string') return ''

  return content
    // Remove code fence markers but preserve code content.
    .replace(/^\s*```[\w+-]*\s*$/gm, '')

    // Remove Markdown headings.
    .replace(/^\s{0,3}#{1,6}\s+/gm, '')

    // Convert Markdown links to their visible text.
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '$1')

    // Remove bold formatting.
    .replace(/\*\*(.*?)\*\*/gs, '$1')
    .replace(/__(.*?)__/gs, '$1')

    // Remove italic formatting.
    .replace(/(?<!\*)\*([^*\n]+)\*(?!\*)/g, '$1')
    .replace(/(?<!_)_([^_\n]+)_(?!_)/g, '$1')

    // Remove strikethrough formatting.
    .replace(/~~(.*?)~~/gs, '$1')

    // Remove unordered list markers.
    .replace(/^\s*[-*+]\s+/gm, '')

    // Remove ordered list markers.
    .replace(/^\s*\d+[.)]\s+/gm, '')

    // Remove blockquote markers.
    .replace(/^\s*>\s?/gm, '')

    // Remove horizontal Markdown separators.
    .replace(/^\s*(?:-{3,}|\*{3,}|_{3,})\s*$/gm, '')

    // Remove excessive blank lines.
    .replace(/\n{3,}/g, '\n\n')

    .trim()
}

function formatError(error) {
  const detail = error?.response?.data?.detail

  if (typeof detail === 'string') return detail

  if (error?.response?.status === 401) {
    return 'Your session has expired. Please sign in again.'
  }

  if (error?.response?.status === 429) {
    return 'AI request limit reached. Please try again later.'
  }

  if (error?.response?.status >= 500) {
    return 'The AI service is temporarily unavailable. Please try again.'
  }

  return 'Something went wrong. Please try again.'
}

export default function Chat() {
  const [messages, setMessages] = useState([])
  const [message, setMessage] = useState('')
  const [conversationId, setConversationId] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [copiedId, setCopiedId] = useState(null)

  const bottomRef = useRef(null)
  const textareaRef = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'end',
    })
  }, [messages, loading])

  const startNewChat = () => {
    if (loading) return

    setMessages([])
    setMessage('')
    setConversationId(null)
    setError('')
    setCopiedId(null)
    textareaRef.current?.focus()
  }

  const sendMessage = async (value = message) => {
    const trimmed = value.trim()
    if (!trimmed || loading) return

    const temporaryId = `user-${crypto.randomUUID()}`

    setMessage('')
    setError('')
    setLoading(true)

    setMessages((previous) => [
      ...previous,
      {
        id: temporaryId,
        role: 'user',
        content: trimmed,
        detectedEntities: [],
      },
    ])

    try {
      const response = await api.post('/api/v1/chat', {
        message: trimmed,
        conversation_id: conversationId,
      })

      const data = response.data

      if (
        typeof data?.sanitized_message !== 'string' ||
        typeof data?.assistant_message !== 'string' ||
        !data.assistant_message.trim() ||
        !Array.isArray(data.detected_entities)
      ) {
        throw new Error('Invalid chat response.')
      }

      if (data.conversation_id) {
        setConversationId(data.conversation_id)
      }

      setMessages((previous) => previous.map((item) => (
        item.id === temporaryId
          ? {
              ...item,
              detectedEntities: data.detected_entities,
            }
          : item
      )))

      setMessages((previous) => [
        ...previous,
        {
          id: `assistant-${crypto.randomUUID()}`,
          role: 'assistant',
          content: data.assistant_message,
          privacy: data.privacy || null,
        },
      ])
    } catch (requestError) {
      setError(
        requestError.message === 'Invalid chat response.'
          ? 'The AI returned an unexpected response. Please try again.'
          : formatError(requestError),
      )
    } finally {
      setLoading(false)
      textareaRef.current?.focus()
    }
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    sendMessage()
  }

  const handleKeyDown = (event) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      sendMessage()
    }
  }

  const copyMessage = async (id, content) => {
    try {
      await navigator.clipboard.writeText(content)
      setCopiedId(id)
      window.setTimeout(() => {
        setCopiedId((current) => current === id ? null : current)
      }, 1800)
    } catch {
      setError('Unable to copy this message. Please try again.')
    }
  }

  return (
    <main className="chat-page">
      <header className="chat-header">
        <div className="chat-heading">
          <div className="chat-heading-icon">
            <Icon name="sparkles" size={23} />
          </div>
          <div>
            <div className="chat-eyebrow">PRIVACYGUARD AI</div>
            <h1>AI Assistant</h1>
            <p>Your conversations, protected by intelligent PII redaction.</p>
          </div>
        </div>

        <button
          type="button"
          className="chat-new-button"
          onClick={startNewChat}
          disabled={loading}
        >
          <Icon name="plus" size={17} />
          <span>New chat</span>
        </button>
      </header>

      <section className="chat-workspace">
        <div className="chat-status-bar">
          <div className="chat-online">
            <span className="chat-status-dot" />
            Gemini AI
            <span className="chat-status-divider" />
            <span className="chat-status-secondary">Ready to assist</span>
          </div>

          <div className="chat-security-label">
            <Icon name="shield" size={15} />
            Privacy pipeline enabled
          </div>
        </div>

        <div className="chat-conversation">
          {messages.length === 0 ? (
            <div className="chat-welcome">
              <div className="chat-welcome-art">
                <div className="chat-art-orbit chat-art-orbit-one" />
                <div className="chat-art-orbit chat-art-orbit-two" />
                <div className="chat-art-glow" />
                <div className="chat-art-shield">
                  <Icon name="shield" size={39} />
                  <span className="chat-art-check">✓</span>
                </div>
                <span className="chat-art-spark chat-spark-one">✦</span>
                <span className="chat-art-spark chat-spark-two">✧</span>
              </div>

              <div className="chat-welcome-label">
                <span className="chat-welcome-dot" />
                YOUR PRIVATE AI WORKSPACE
              </div>

              <h2>What can I help you<br />with today?</h2>

              <p className="chat-welcome-description">
                Ask questions, explore ideas, or get help with your work.
                Your message passes through our privacy pipeline before Gemini
                receives it.
              </p>

              <div className="chat-suggestions">
                {suggestions.map((item) => (
                  <button
                    type="button"
                    className="chat-suggestion"
                    key={item.title}
                    disabled={loading}
                    onClick={() => sendMessage(item.prompt)}
                  >
                    <span className="chat-suggestion-icon">{item.icon}</span>
                    <span className="chat-suggestion-text">
                      <strong>{item.title}</strong>
                      <small>{item.prompt}</small>
                    </span>
                    <span className="chat-suggestion-arrow">↗</span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="chat-message-list">
              {messages.map((item) => (
                <article
                  className={`chat-message chat-message-${item.role}`}
                  key={item.id}
                >
                  <div className="chat-avatar">
                    {item.role === 'assistant' ? (
                      <Icon name="sparkles" size={19} />
                    ) : 'U'}
                  </div>

                  <div className="chat-message-body">
                    <div className="chat-message-meta">
                      <strong>
                        {item.role === 'assistant' ? 'Gemini AI' : 'You'}
                      </strong>
                      {item.role === 'assistant' && (
                        <span className="chat-ai-badge">AI RESPONSE</span>
                      )}
                    </div>

                    <div className="chat-message-content">
                      {item.role === 'assistant'
                        ? formatAIResponse(item.content)
                        : item.content}
                    </div>

                    {item.role === 'user' &&
                      item.detectedEntities?.length > 0 && (
                        <div className="chat-detected-panel">
                          <div className="chat-detected-heading">
                            <Icon name="shield" size={14} />
                            <span>Detected sensitive information</span>
                          </div>

                          <div className="chat-detected-list">
                            {item.detectedEntities.map((entity, index) => (
                              <span
                                className="chat-detected-chip"
                                key={`${entity.placeholder}-${index}`}
                              >
                                <strong>{entity.placeholder}</strong>
                                <small>{entity.entity_type.replaceAll('_', ' ')}</small>
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                    {item.role === 'assistant' && item.privacy && (
                      <div className="chat-privacy-report">
                        <div className="chat-report-heading">
                          <span className="chat-report-icon">
                            <Icon name="shield" size={16} />
                          </span>
                          <strong>Privacy report</strong>
                          <span className="chat-report-passed">
                            {item.privacy.privacy_check_passed ? 'Passed' : 'Review'}
                          </span>
                        </div>

                        <div className="chat-report-stats">
                          <div>
                            <strong>{item.privacy.detection_count ?? 0}</strong>
                            <span>Detected</span>
                          </div>
                          <div>
                            <strong>{item.privacy.redaction_count ?? 0}</strong>
                            <span>Redacted</span>
                          </div>
                        </div>

                        <p>
                          Only the sanitized message was eligible to be sent
                          to Gemini. Automated detection may miss sensitive
                          information.
                        </p>
                      </div>
                    )}

                    <div className="chat-message-actions">
                      <button
                        type="button"
                        onClick={() => copyMessage(item.id, item.content)}
                        aria-label="Copy message"
                        title="Copy message"
                      >
                        <Icon
                          name={copiedId === item.id ? 'check' : 'copy'}
                          size={15}
                        />
                        {copiedId === item.id ? 'Copied' : 'Copy'}
                      </button>
                    </div>
                  </div>
                </article>
              ))}

              {loading && (
                <div className="chat-message chat-message-assistant">
                  <div className="chat-avatar">
                    <Icon name="sparkles" size={19} />
                  </div>
                  <div className="chat-message-body">
                    <div className="chat-message-meta">
                      <strong>Gemini AI</strong>
                      <span className="chat-ai-badge">THINKING</span>
                    </div>
                    <div className="chat-typing">
                      <span />
                      <span />
                      <span />
                      <small>Preparing your response...</small>
                    </div>
                  </div>
                </div>
              )}

              <div ref={bottomRef} />
            </div>
          )}
        </div>

        {error && (
          <div className="chat-error" role="alert">
            <Icon name="alert" size={18} />
            <span>{error}</span>
            <button type="button" onClick={() => setError('')}>
              Dismiss
            </button>
          </div>
        )}

        <div className="chat-composer-area">
          <form className="chat-composer" onSubmit={handleSubmit}>
            <textarea
              ref={textareaRef}
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Message Gemini... Ask anything"
              aria-label="Message Gemini"
              rows={2}
              maxLength={4000}
              disabled={loading}
            />

            <div className="chat-composer-bottom">
              <div className="chat-composer-hint">
                <span>↵</span> Enter to send
                <span className="chat-hint-divider">·</span>
                Shift + Enter for new line
              </div>

              <div className="chat-composer-right">
                <span className="chat-character-count">
                  {message.length}/4000
                </span>

                <button
                  type="submit"
                  className="chat-send-button"
                  disabled={loading || !message.trim()}
                  aria-label="Send message"
                  title="Send message"
                >
                  {loading ? (
                    <span className="chat-send-spinner" />
                  ) : (
                    <Icon name="send" size={18} />
                  )}
                </button>
              </div>
            </div>
          </form>

          <div className="chat-disclaimer">
            <Icon name="shield" size={13} />
            Use synthetic data for testing. Automated PII detection is not
            guaranteed to catch every sensitive detail.
          </div>
        </div>
      </section>
    </main>
  )
}
