
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  deleteHistory,
  getHistory,
  listHistory,
} from '../services/api'
import '../styles/history.css'

function Icon({ name }) {
  const paths = {
    history: (
      <>
        <path d="M3 12a9 9 0 1 0 2.6-6.4L3 8" />
        <path d="M3 3v5h5" />
        <path d="M12 7v5l3 2" />
      </>
    ),
    search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></>,
    message: <><path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8z" /></>,
    trash: <><path d="M3 6h18" /><path d="M8 6V4h8v2" /><path d="m19 6-1 14H6L5 6" /><path d="M10 11v5M14 11v5" /></>,
    close: <><path d="m18 6-12 12M6 6l12 12" /></>,
    arrow: <><path d="M5 12h14M13 6l6 6-6 6" /></>,
    shield: <><path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11z" /><path d="m9 12 2 2 4-4" /></>,
    refresh: <><path d="M20 7v5h-5" /><path d="M4 17v-5h5" /><path d="M5.6 9a7 7 0 0 1 11.6-2L20 12M4 12l2.8 5a7 7 0 0 0 11.6-2" /></>,
  }

  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  )
}

function formatDate(value) {
  if (!value) return 'Date unavailable'

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return 'Date unavailable'

  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
}

// Clean Markdown symbols for readable history messages.
function formatHistoryMessage(content) {
  if (typeof content !== 'string') return ''

  return content
    .replace(/\*\*(.*?)\*\*/gs, '$1')
    .replace(/\*([^*\n]+)\*/g, '$1')
    .replace(/__(.*?)__/gs, '$1')
    .replace(/_([^_\n]+)_/g, '$1')
    .replace(/~~(.*?)~~/gs, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

function getErrorMessage(error) {
  const status = error?.response?.status

  if (status === 401) return 'Your session has expired. Please sign in again.'
  if (status === 404) return 'This conversation could not be found.'
  if (status === 429) return 'Too many requests. Please try again shortly.'
  if (status >= 500) return 'The history service is temporarily unavailable.'

  return (
    error?.response?.data?.detail ||
    'Something went wrong. Please try again.'
  )
}

function EmptyState({ searching }) {
  return (
    <div className="history-empty">
      <div className="history-empty-art">
        <span className="history-empty-ring" />
        <span className="history-empty-ring second" />
        <div className="history-empty-icon">
          <Icon name="history" />
        </div>
      </div>

      <h2>{searching ? 'No matching conversations' : 'Your history starts here'}</h2>

      <p>
        {searching
          ? 'Try a different keyword to find your saved conversation.'
          : 'Your saved conversations will appear here when you start chatting.'}
      </p>

      {!searching && (
        <Link to="/chat" className="history-primary-button">
          Start a conversation <Icon name="arrow" />
        </Link>
      )}
    </div>
  )
}

function LoadingState() {
  return (
    <div className="history-loading">
      <span className="history-spinner" />
      <p>Loading your conversations...</p>
    </div>
  )
}

export default function History() {
  const [search, setSearch] = useState('')
  const [conversations, setConversations] = useState([])
  const [total, setTotal] = useState(0)

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)

  const [selected, setSelected] = useState(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [detailError, setDetailError] = useState('')
  const [deletingId, setDeletingId] = useState(null)

  const detailRef = useRef(null)

  useEffect(() => {
    if (!selected || detailLoading || !detailRef.current) return

    const isMobile = window.matchMedia('(max-width: 768px)').matches

    if (isMobile) {
      requestAnimationFrame(() => {
        detailRef.current?.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
        })
      })
    }
  }, [selected, detailLoading])

  useEffect(() => {
    let active = true

    const timer = window.setTimeout(async () => {
      setLoading(true)
      setError('')

      try {
        const result = await listHistory({
          search,
          limit: 20,
          offset: 0,
        })

        if (!active) return

        setConversations(result.conversations || [])
        setTotal(result.total || 0)
      } catch (requestError) {
        if (!active) return

        setConversations([])
        setTotal(0)
        setError(getErrorMessage(requestError))
      } finally {
        if (active) setLoading(false)
      }
    }, 300)

    return () => {
      active = false
      window.clearTimeout(timer)
    }
  }, [search, refreshKey])

  async function openConversation(id) {
    setSelected(null)
    setDetailError('')
    setDetailLoading(true)

    try {
      const result = await getHistory(id)
      setSelected(result)
    } catch (requestError) {
      setDetailError(getErrorMessage(requestError))
    } finally {
      setDetailLoading(false)
    }
  }

  async function removeConversation(conversation) {
    const confirmed = window.confirm(
      `Delete "${conversation.title}" and its saved messages? This cannot be undone.`,
    )

    if (!confirmed) return

    setDeletingId(conversation.id)
    setError('')

    try {
      await deleteHistory(conversation.id)

      if (selected?.id === conversation.id) {
        setSelected(null)
      }

      setRefreshKey((current) => current + 1)
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <main className="history-page">
      <header className="history-header">
        <div className="history-heading">
          <span className="history-eyebrow">
            <span />
            YOUR ACTIVITY
          </span>

          <h1>Conversation <span>history</span></h1>

          <p>Revisit your saved conversations and continue where you left off.</p>
        </div>

        <Link to="/chat" className="history-primary-button">
          <span className="history-plus">＋</span>
          New conversation
        </Link>
      </header>

      <section className="history-overview">
        <div className="history-overview-icon">
          <Icon name="message" />
        </div>

        <div>
          <span>YOUR SAVED ACTIVITY</span>
          <strong>{total} <small>{total === 1 ? 'conversation' : 'conversations'}</small></strong>
        </div>

        <div className="history-overview-decoration">
          <Icon name="shield" />
          <span>Private workspace</span>
        </div>
      </section>

      <section className="history-toolbar">
        <label className="history-search">
          <Icon name="search" />

          <input
            type="search"
            maxLength={100}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search your conversations..."
            aria-label="Search conversations"
          />

          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label="Clear search"
            >
              <Icon name="close" />
            </button>
          )}
        </label>

        <button
          type="button"
          className="history-refresh"
          onClick={() => setRefreshKey((current) => current + 1)}
          disabled={loading}
          aria-label="Refresh history"
          title="Refresh history"
        >
          <Icon name="refresh" />
        </button>
      </section>

      {error && (
        <div className="history-error" role="alert">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setRefreshKey((current) => current + 1)}
          >
            Try again
          </button>
        </div>
      )}

      <section className={`history-layout ${selected || detailLoading || detailError ? 'has-detail' : ''}`}>
        <div className="history-list-panel">
          <div className="history-section-heading">
            <div>
              <h2>Saved conversations</h2>
              <p>Your latest activity appears first.</p>
            </div>

            <span className="history-count">{total}</span>
          </div>

          {loading ? (
            <LoadingState />
          ) : conversations.length === 0 ? (
            <EmptyState searching={Boolean(search.trim())} />
          ) : (
            <div className="history-list">
              {conversations.map((conversation) => (
                <article
                  key={conversation.id}
                  className={`history-item ${selected?.id === conversation.id ? 'active' : ''}`}
                >
                  <button
                    type="button"
                    className="history-item-main"
                    onClick={() => openConversation(conversation.id)}
                  >
                    <span className="history-item-icon">
                      <Icon name="message" />
                    </span>

                    <span className="history-item-copy">
                      <strong>{conversation.title || 'Untitled conversation'}</strong>
                      <small>
                        Updated {formatDate(conversation.updated_at)}
                      </small>
                    </span>

                    <span className="history-item-arrow">
                      <Icon name="arrow" />
                    </span>
                  </button>

                  <button
                    type="button"
                    className="history-delete"
                    disabled={deletingId === conversation.id}
                    onClick={() => removeConversation(conversation)}
                    aria-label={`Delete ${conversation.title}`}
                    title="Delete conversation"
                  >
                    {deletingId === conversation.id ? (
                      <span className="history-delete-loading" />
                    ) : (
                      <Icon name="trash" />
                    )}
                  </button>
                </article>
              ))}
            </div>
          )}

          {!loading && conversations.length > 0 && (
            <p className="history-list-footer">
              Showing {conversations.length} of {total} conversations
            </p>
          )}
        </div>

        {(detailLoading || detailError || selected) && (
          <aside
            className="history-detail"
            ref={detailRef}
            style={{ scrollMarginTop: '90px' }}
          >
            {detailLoading ? (
              <LoadingState />
            ) : detailError ? (
              <div className="history-detail-error">
                <p>{detailError}</p>
                <button type="button" onClick={() => setDetailError('')}>
                  Close
                </button>
              </div>
            ) : selected ? (
              <>
                <div className="history-detail-header">
                  <div>
                    <span className="history-eyebrow">
                      <span />
                      SAVED CONVERSATION
                    </span>
                    <h2>{selected.title || 'Untitled conversation'}</h2>
                    <p>Created {formatDate(selected.created_at)}</p>
                  </div>

                  <button
                    type="button"
                    className="history-detail-close"
                    onClick={() => setSelected(null)}
                    aria-label="Close conversation details"
                  >
                    <Icon name="close" />
                  </button>
                </div>

                <div className="history-detail-messages">
                  {selected.messages?.length ? (
                    selected.messages.map((message) => (
                      <article
                        key={message.id}
                        className={`history-detail-message ${message.role}`}
                      >
                        <div className="history-detail-message-meta">
                          <span>{message.role === 'assistant' ? 'AI ASSISTANT' : 'YOU'}</span>
                          <time dateTime={message.created_at}>
                            {formatDate(message.created_at)}
                          </time>
                        </div>

                        <p>{formatHistoryMessage(message.content)}</p>
                      </article>
                    ))
                  ) : (
                    <p className="history-no-messages">
                      No saved messages are available in this conversation.
                    </p>
                  )}
                </div>

                <Link to="/chat" className="history-continue-button">
                  Start a new chat <Icon name="arrow" />
                </Link>
              </>
            ) : null}
          </aside>
        )}
      </section>

      <footer className="history-privacy-note">
        <Icon name="shield" />
        <p>
          <strong>Privacy reminder</strong>
          Only sanitized conversation content is intended to be stored.
          Automated PII detection may miss sensitive information.
        </p>
      </footer>
    </main>
  )
}
