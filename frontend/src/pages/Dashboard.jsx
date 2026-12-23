import { Link } from 'react-router-dom'

const actions = [
  ['/chat', 'Privacy check', 'See which details get hidden in your text.'],
  ['/history', 'History', 'Search and manage your saved conversations.'],
  ['/settings', 'Settings', 'View your account and privacy options.'],
]

const steps = ['Detect personal details', 'Replace them with placeholders', 'Send only safe text (coming soon)']

export default function Dashboard() {
  return (
    <div className="page-stack">
      <div className="page-heading">
        <h1>Welcome back</h1>
        <p>Your private AI workspace.</p>
      </div>

      <div className="card-grid">
        {actions.map(([to, title, text]) => (
          <Link to={to} className="card action-card" key={to}>
            <h2>{title} <span aria-hidden="true">→</span></h2>
            <p>{text}</p>
          </Link>
        ))}
      </div>

      <section className="card">
        <h2>How protection works</h2>
        <ol className="steps">
          {steps.map((step) => <li key={step}>{step}</li>)}
        </ol>
      </section>
    </div>
  )
}
