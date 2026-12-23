import { Link } from 'react-router-dom'
import '../styles/dashboard.css'

const actions = [
  {
    to: '/chat',
    number: '01',
    title: 'Privacy check',
    description: 'Inspect text for personal information before using it with AI.',
    label: 'Open AI Studio',
    icon: 'scan',
    featured: true,
  },
  {
    to: '/history',
    number: '02',
    title: 'Your conversations',
    description: 'Review and manage your previously saved conversations.',
    label: 'View history',
    icon: 'history',
  },
  {
    to: '/settings',
    number: '03',
    title: 'Account settings',
    description: 'View your signed-in account and available preferences.',
    label: 'Manage account',
    icon: 'settings',
  },
]

const workflow = [
  {
    number: '01',
    title: 'Enter your text',
    description: 'Start with the text you want to check in AI Studio.',
    icon: 'edit',
  },
  {
    number: '02',
    title: 'Detect sensitive details',
    description: 'The privacy pipeline identifies personal information.',
    icon: 'scan',
  },
  {
    number: '03',
    title: 'Review the result',
    description: 'Check the processed output before continuing.',
    icon: 'shield',
  },
]

function Icon({ name, size = 22 }) {
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.7,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': true,
  }

  const icons = {
    scan: (
      <>
        <path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3" />
        <rect x="7" y="7" width="10" height="10" rx="2" />
        <path d="M10 12h4M12 10v4" />
      </>
    ),
    history: (
      <>
        <path d="M3.5 11a8.5 8.5 0 1 1 2.4 6" />
        <path d="M3.5 4.5V11H10" />
        <path d="M12 7v5l3.2 2" />
      </>
    ),
    settings: (
      <>
        <circle cx="12" cy="12" r="3" />
        <path d="m19.4 15 .1.1 1.2.9-1.4 2.4-1.4-.6a8 8 0 0 1-1.5.9l-.2 1.5h-2.8l-.2-1.5a8 8 0 0 1-1.5-.9l-1.4.6-1.4-2.4 1.2-.9a7 7 0 0 1 0-1.8l-1.2-.9 1.4-2.4 1.4.6a8 8 0 0 1 1.5-.9l.2-1.5h2.8l.2 1.5a8 8 0 0 1 1.5.9l1.4-.6 1.4 2.4-1.2.9a7 7 0 0 1 0 1.7Z" />
      </>
    ),
    edit: (
      <>
        <path d="M12 20h9" />
        <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z" />
      </>
    ),
    shield: (
      <>
        <path d="M12 2.8 20 6v5.5c0 5-3.3 8.4-8 10.2-4.7-1.8-8-5.2-8-10.2V6l8-3.2Z" />
        <path d="m8.5 12.1 2.2 2.2 4.8-5" />
      </>
    ),
    arrow: <path d="M5 12h14m-6-6 6 6-6 6" />,
    sparkle: (
      <>
        <path d="m12 3 1.9 6.1L20 11l-6.1 1.9L12 19l-1.9-6.1L4 11l6.1-1.9L12 3Z" />
        <path d="m19 16 .7 2.3L22 19l-2.3.7L19 22l-.7-2.3L16 19l2.3-.7L19 16Z" />
      </>
    ),
    check: <path d="m5 12 4 4L19 6" />,
  }

  return <svg {...common}>{icons[name]}</svg>
}

function ActionCard({ action }) {
  return (
    <Link
      to={action.to}
      className={`dashboard-action ${action.featured ? 'is-featured' : ''}`}
    >
      <div className="dashboard-action-top">
        <span className="dashboard-action-icon">
          <Icon name={action.icon} size={23} />
        </span>
        <span className="dashboard-action-number">{action.number}</span>
      </div>

      <div className="dashboard-action-copy">
        <h3>{action.title}</h3>
        <p>{action.description}</p>
      </div>

      <span className="dashboard-action-link">
        {action.label}
        <Icon name="arrow" size={17} />
      </span>
    </Link>
  )
}

export default function Dashboard() {
  return (
    <div className="page-stack dashboard-page">
      <section className="dashboard-hero">
        <div className="dashboard-hero-content">
          <span className="dashboard-eyebrow">
            <span className="dashboard-eyebrow-dot" />
            YOUR PRIVATE WORKSPACE
          </span>

          <h1>
            Your privacy.
            <br />
            <span>Your control.</span>
          </h1>

          <p className="dashboard-hero-description">
            A thoughtful space to check your text, understand sensitive
            information, and manage your AI conversations.
          </p>

          <div className="dashboard-hero-actions">
            <Link to="/chat" className="dashboard-primary-button">
              Open AI Studio
              <Icon name="arrow" size={18} />
            </Link>

            <Link to="/history" className="dashboard-secondary-link">
              View conversations
            </Link>
          </div>

          <div className="dashboard-hero-footnote">
            <Icon name="shield" size={16} />
            <span>Built around privacy-aware AI workflows</span>
          </div>
        </div>

        <div className="dashboard-hero-art" aria-hidden="true">
          <div className="dashboard-art-orbit dashboard-art-orbit-one" />
          <div className="dashboard-art-orbit dashboard-art-orbit-two" />

          <div className="dashboard-art-glow" />

          <div className="dashboard-art-card">
            <div className="dashboard-art-card-top">
              <span className="dashboard-art-shield">
                <Icon name="shield" size={29} />
              </span>
              <span className="dashboard-art-card-label">PRIVACYGUARD AI</span>
              <span className="dashboard-art-status">
                <i />
                WORKSPACE
              </span>
            </div>

            <div className="dashboard-art-heading">
              Privacy starts
              <br />
              with awareness.
            </div>

            <div className="dashboard-art-lines">
              <span />
              <span />
              <span />
            </div>

            <div className="dashboard-art-divider" />

            <div className="dashboard-art-bottom">
              <span className="dashboard-art-check">
                <Icon name="check" size={14} />
              </span>
              <span>Privacy-first thinking</span>
              <Icon name="sparkle" size={17} />
            </div>
          </div>

          <div className="dashboard-floating-tag dashboard-floating-tag-top">
            <Icon name="scan" size={16} />
            <span>Detect</span>
          </div>

          <div className="dashboard-floating-tag dashboard-floating-tag-bottom">
            <Icon name="shield" size={16} />
            <span>Protect your privacy</span>
          </div>

          <span className="dashboard-art-star dashboard-art-star-one">✦</span>
          <span className="dashboard-art-star dashboard-art-star-two">✧</span>
        </div>
      </section>

      <section className="dashboard-section">
        <div className="dashboard-section-heading">
          <div>
            <span className="dashboard-section-kicker">YOUR WORKSPACE</span>
            <h2>Everything in one place</h2>
            <p>Choose where you would like to continue.</p>
          </div>

          <span className="dashboard-section-count">03 TOOLS</span>
        </div>

        <div className="dashboard-action-grid">
          {actions.map((action) => (
            <ActionCard key={action.to} action={action} />
          ))}
        </div>
      </section>

      <section className="dashboard-workflow">
        <div className="dashboard-workflow-heading">
          <div>
            <span className="dashboard-section-kicker">THE PRIVACY WORKFLOW</span>
            <h2>How it works</h2>
            <p>A simple journey from your text to a privacy-aware result.</p>
          </div>

          <span className="dashboard-workflow-mark">
            <Icon name="shield" size={25} />
          </span>
        </div>

        <div className="dashboard-workflow-grid">
          {workflow.map((step, index) => (
            <div className="dashboard-workflow-step" key={step.number}>
              <div className="dashboard-workflow-step-top">
                <span className="dashboard-workflow-icon">
                  <Icon name={step.icon} size={21} />
                </span>
                <span className="dashboard-workflow-number">{step.number}</span>
              </div>

              <h3>{step.title}</h3>
              <p>{step.description}</p>

              {index < workflow.length - 1 && (
                <span className="dashboard-workflow-connector" aria-hidden="true">
                  <Icon name="arrow" size={17} />
                </span>
              )}
            </div>
          ))}
        </div>

        <div className="dashboard-workflow-note">
          <Icon name="shield" size={17} />
          <p>
            Detection results are indicators of identified information, not
            a guarantee that every sensitive detail has been found.
          </p>
        </div>
      </section>

      <section className="dashboard-bottom-banner">
        <div className="dashboard-bottom-icon">
          <Icon name="sparkle" size={23} />
        </div>

        <div className="dashboard-bottom-copy">
          <h2>Ready to check your text?</h2>
          <p>Start a privacy check in your AI workspace.</p>
        </div>

        <Link to="/chat" className="dashboard-bottom-link">
          Get started
          <Icon name="arrow" size={17} />
        </Link>
      </section>
    </div>
  )
}