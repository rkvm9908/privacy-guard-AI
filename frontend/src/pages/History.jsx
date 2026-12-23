import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import MessageContent from '../components/MessageContent'
import {
  deleteHistory,
  getHistory,
  listHistory,
} from '../services/api'

const PAGE_SIZE = 20

function formatDate(value) {
  if (!value) return 'Date unavailable'

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return 'Date unavailable'
  }

  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
}

function getErrorMessage(error) {
  const detail = error?.response?.data?.detail

  if (typeof detail === 'string' && detail.trim()) {
    return detail
  }

  if (Array.isArray(detail)) {
    const messages = detail
      .map((item) => {
        if (typeof item === 'string') return item
        return item?.msg || item?.message || ''
      })
      .filter(Boolean)

    if (messages.length) return messages.join(' ')
  }

  if (detail && typeof detail === 'object') {
    const message = detail.message || detail.msg
    if (typeof message === 'string' && message.trim()) return message
  }

  return (
    error?.message ||
    'Something went wrong. Please try again.'
  )
}

function HistoryIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M3.5 12A8.5 8.5 0 1 0 6 6"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      <path
        d="M3.5 5.5V10H8"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M12 7.5V12L15 14"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </svg>
  )
}

function EmptyHistory({ searching = false }) {
  return (
    <div className="history-api-empty">
      <div className="history-api-empty-icon">
        <HistoryIcon />
      </div>

      <h2>{searching ? 'No matching conversations' : 'No conversations yet'}</h2>

      <p>
        {searching
          ? 'Try another search term to find a conversation.'
          : 'Your saved conversations will appear here after you start chatting.'}
      </p>

      {!searching && (
        <Link to="/chat" className="primary-button">
          Start a conversation <span>→</span>
        </Link>
      )}
    </div>
  )
}

export default function History() {
  const [searchParams] = useSearchParams()
  const requestedConversationId = searchParams.get('conversation_id')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(0)
  const [conversations, setConversations] = useState([])
  const [total, setTotal] = useState(0)

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)

  const [selectedConversation, setSelectedConversation] = useState(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [detailError, setDetailError] = useState('')
  const [deletingId, setDeletingId] = useState(null)
  const detailRequestRef = useRef(0)

  const pageCount = Math.ceil(total / PAGE_SIZE)
  const firstItem = total === 0 ? 0 : page * PAGE_SIZE + 1
  const lastItem = Math.min((page + 1) * PAGE_SIZE, total)

  // Search and load conversations from the authenticated backend.
  useEffect(() => {
    let active = true

    const timer = window.setTimeout(async () => {
      setLoading(true)
      setError('')

      try {
        const result = await listHistory({
          search,
          limit: PAGE_SIZE,
          offset: page * PAGE_SIZE,
        })

        if (!active) return

        const nextTotal = Number.isFinite(result.total)
          ? result.total
          : 0

        setConversations(Array.isArray(result.conversations)
          ? result.conversations
          : [])
        setTotal(nextTotal)

        // If the last item on a page was deleted, return to the
        // previous valid page instead of leaving an empty page open.
        const lastValidPage = Math.max(
          0,
          Math.ceil(nextTotal / PAGE_SIZE) - 1,
        )

        if (page > lastValidPage) {
          setPage(lastValidPage)
        }
      } catch (requestError) {
        if (!active) return

        setConversations([])
        setTotal(0)
        setError(getErrorMessage(requestError))
      } finally {
        if (active) {
          setLoading(false)
        }
      }
    }, 300)

    return () => {
      active = false
      window.clearTimeout(timer)
    }
  }, [search, page, refreshKey])

  const handleOpenConversation = useCallback(async (conversationId) => {
    const requestId = detailRequestRef.current + 1
    detailRequestRef.current = requestId

    setSelectedConversation(null)
    setDetailError('')
    setDetailLoading(true)

    try {
      const result = await getHistory(conversationId)

      if (detailRequestRef.current !== requestId) return

      setSelectedConversation(result)
    } catch (requestError) {
      if (detailRequestRef.current !== requestId) return

      setDetailError(getErrorMessage(requestError))
    } finally {
      if (detailRequestRef.current === requestId) {
        setDetailLoading(false)
      }
    }
  }, [])

  useEffect(() => {
    if (
      loading ||
      !requestedConversationId ||
      selectedConversation ||
      !conversations.some((item) => item.id === requestedConversationId)
    ) {
      return undefined
    }

    // Defer the async detail request outside the effect's synchronous
    // execution so opening a deep-linked conversation doesn't cause a
    // cascading state update during the effect itself.
    let cancelled = false
    const task = window.setTimeout(() => {
      if (!cancelled) {
        handleOpenConversation(requestedConversationId)
      }
    }, 0)

    return () => {
      cancelled = true
      window.clearTimeout(task)
    }
  }, [loading, requestedConversationId, conversations, selectedConversation, handleOpenConversation])

  function handleCloseConversation() {
    detailRequestRef.current += 1
    setSelectedConversation(null)
    setDetailError('')
    setDetailLoading(false)
  }

  useEffect(() => {
    const isOpen = detailLoading || Boolean(detailError) || Boolean(selectedConversation)
    if (!isOpen) return undefined

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') handleCloseConversation()
    }

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [detailLoading, detailError, selectedConversation])

  async function handleDeleteConversation(conversationId) {
    const confirmed = window.confirm(
      'Delete this conversation and its saved messages? This action cannot be undone.',
    )

    if (!confirmed) return

    setDeletingId(conversationId)
    setError('')

    try {
      await deleteHistory(conversationId)

      if (selectedConversation?.id === conversationId) {
        handleCloseConversation()
      }

      setRefreshKey((current) => current + 1)
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setDeletingId(null)
    }
  }

  function handleSearchChange(event) {
    setSearch(event.target.value.slice(0, 100))
    setPage(0)
  }

  return (
    <div className="page-stack history-api-page">
      <header className="history-api-heading">
        <div>
          <span className="eyebrow">
            <i />
            YOUR ACTIVITY
          </span>

          <h1>Conversation history</h1>

          <p>
            Revisit and manage your previously saved AI conversations.
          </p>
        </div>

        <Link to="/chat" className="primary-button">
          <span>＋</span>
          New conversation
        </Link>
      </header>

      <section className="history-api-toolbar">
        <label className="history-api-search">
          <span aria-hidden="true">⌕</span>

          <input
            type="search"
            value={search}
            onChange={handleSearchChange}
            maxLength={100}
            placeholder="Search conversations..."
            aria-label="Search conversations"
          />

          {search && (
            <button
              type="button"
              onClick={() => {
                setSearch('')
                setPage(0)
              }}
              aria-label="Clear search"
            >
              ×
            </button>
          )}
        </label>

        <span className="history-api-total" aria-live="polite">
          {total} {total === 1 ? 'conversation' : 'conversations'}
        </span>
      </section>

      {error && (
        <div className="history-api-error" role="alert">
          <span>{error}</span>

          <button
            type="button"
            onClick={() => setRefreshKey((current) => current + 1)}
          >
            Retry
          </button>
        </div>
      )}

      <section className="history-api-content">
        <div className="history-api-list">
          {loading ? (
            <div className="history-api-loading" aria-live="polite">
              <span className="history-api-spinner" />
              <p>Loading your conversations...</p>
            </div>
          ) : conversations.length === 0 ? (
            <EmptyHistory searching={Boolean(search.trim())} />
          ) : (
            conversations.map((conversation) => (
              <article
                className={`history-api-item ${
                  selectedConversation?.id === conversation.id
                    ? 'selected'
                    : ''
                }`}
                key={conversation.id}
              >
                <button
                  type="button"
                  className="history-api-item-main"
                  onClick={() => handleOpenConversation(conversation.id)}
                >
                  <span className="history-api-item-icon">
                    <HistoryIcon />
                  </span>

                  <span className="history-api-item-copy">
                    <strong>{conversation.title}</strong>
                    <small>
                      Updated {formatDate(conversation.updated_at)}
                    </small>
                  </span>
                </button>

                <button
                  type="button"
                  className="history-api-delete"
                  disabled={deletingId === conversation.id}
                  onClick={() => handleDeleteConversation(conversation.id)}
                  aria-label={`Delete ${conversation.title}`}
                  title="Delete conversation"
                >
                  {deletingId === conversation.id ? '…' : <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3m-9 0 1 13h10l1-13M10 11v5m4-5v5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>}
                </button>
              </article>
            ))
          )}

          {!loading && pageCount > 1 && (
            <nav className="history-api-pagination" aria-label="History pages">
              <span>
                Showing {firstItem}–{lastItem} of {total}
              </span>

              <div>
                <button
                  type="button"
                  onClick={() => setPage((current) => Math.max(0, current - 1))}
                  disabled={page === 0}
                >
                  Previous
                </button>

                <span>Page {page + 1} of {pageCount}</span>

                <button
                  type="button"
                  onClick={() => setPage((current) => Math.min(pageCount - 1, current + 1))}
                  disabled={page >= pageCount - 1}
                >
                  Next
                </button>
              </div>
            </nav>
          )}
        </div>

        {(detailLoading || detailError || selectedConversation) && (
          <div
            className="history-modal-backdrop"
            role="presentation"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) handleCloseConversation()
            }}
          >
            <section
              className="history-modal-card"
              role="dialog"
              aria-modal="true"
              aria-labelledby="history-modal-title"
            >
              <header className="history-modal-header">
                <div className="history-api-detail-heading">
                  <div>
                    <span className="eyebrow">SAVED CONVERSATION</span>
                    <h2 id="history-modal-title">{selectedConversation?.title || 'Conversation'}</h2>
                    {selectedConversation?.created_at && (
                      <p>Created {formatDate(selectedConversation.created_at)}</p>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleCloseConversation}
                  aria-label="Close conversation"
                  className="history-api-close history-modal-close"
                  autoFocus
                >
                  ×
                </button>
              </header>

              <div className="history-modal-body">
                {detailLoading ? (
                  <div className="history-api-loading">
                    <span className="history-api-spinner" />
                    <p>Opening conversation...</p>
                  </div>
                ) : detailError ? (
                  <div className="history-api-detail-error" role="alert">
                    {detailError}
                  </div>
                ) : selectedConversation ? (
                  <div className="history-api-messages">
                    {selectedConversation.messages?.length ? (
                      selectedConversation.messages.map((message) => (
                        <article
                          className={`history-api-message ${message.role}`}
                          key={message.id}
                        >
                          <span className="history-api-message-role">
                            {message.role === 'assistant' ? 'AI' : 'YOU'}
                          </span>
                          <MessageContent content={message.content} />
                          <time dateTime={message.created_at}>
                            {formatDate(message.created_at)}
                          </time>
                        </article>
                      ))
                    ) : (
                      <p className="history-api-no-messages">
                        This conversation has no saved messages.
                      </p>
                    )}
                  </div>
                ) : null}
              </div>
              <footer className="history-modal-footer">
                <span>Only sanitized conversation content is shown.</span>
                <button type="button" onClick={handleCloseConversation}>Close conversation</button>
              </footer>
            </section>
          </div>
        )}
      </section>

      <p className="history-api-footnote">
        <span aria-hidden="true">ⓘ</span>
        Only sanitized conversation content is intended to be stored.
        Automated PII detection may miss sensitive information.
      </p>
    </div>
  )
}
