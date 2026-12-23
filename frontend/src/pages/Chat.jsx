import { useState } from 'react'
import { analyzePrivacy } from '../services/api'

const suggestions = [
  'Explain how privacy-preserving AI works.',
  'Help me plan a small Python project.',
  'Email john@example.com about my order.',
]

export default function Chat() {
  const [message, setMessage] = useState('')
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const updateMessage = (value) => {
    setMessage(value)
    setResult(null)
    setError('')
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setLoading(true)
    setError('')
    try {
      setResult(await analyzePrivacy(message))
    } catch {
      setError('Privacy check failed. Your text was not sent to any AI.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="page-stack">
      <div className="page-heading">
        <h1>Privacy check</h1>
        <p>See what gets hidden before anything reaches an AI. AI replies are not connected yet.</p>
      </div>

      <div className="chip-row">
        {suggestions.map((text) => (
          <button type="button" className="chip" key={text} disabled={loading} onClick={() => updateMessage(text)}>
            {text}
          </button>
        ))}
      </div>

      <form className="card composer" onSubmit={handleSubmit}>
        <textarea
          value={message}
          onChange={(event) => updateMessage(event.target.value)}
          placeholder="Type test text, not real personal data"
          aria-label="Text to check"
          rows={4}
          maxLength={4000}
          disabled={loading}
        />
        <div className="composer-footer">
          <span>{message.length}/4000</span>
          <button type="submit" className="primary-button" disabled={loading || !message.trim()}>
            {loading ? 'Checking…' : 'Check privacy'}
          </button>
        </div>
      </form>

      {error && <p className="history-api-error" role="alert">{error}</p>}

      {result && (
        <section className="card result" aria-live="polite">
          <h2>{result.redaction_count} detail(s) hidden</h2>
          <p>{result.sanitized_text}</p>
          <small>Automatic detection can miss details.</small>
        </section>
      )}
    </div>
  )
}
