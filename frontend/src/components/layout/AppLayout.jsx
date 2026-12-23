
import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import LogoutButton from '../common/LogoutButton'
import { useAuth } from '../../context/useAuth'

const navigation = [
  { name: 'Overview', path: '/dashboard', icon: 'grid' },
  { name: 'AI workspace', path: '/chat', icon: 'sparkles', badge: 'NEW' },
  { name: 'Conversations', path: '/history', icon: 'clock' },
  { name: 'Settings', path: '/settings', icon: 'settings' },
]

const pageTitles = {
  '/dashboard': 'Overview',
  '/chat': 'AI workspace',
  '/history': 'Conversations',
  '/settings': 'Privacy settings',
}

function BrandMark() {
  return (
    <span className="brand-mark-icon" aria-hidden="true">
      <svg viewBox="0 0 32 32" fill="none">
        <path
          d="M16 3.5 27 8v7.4c0 7-4.6 11.8-11 14.1C9.6 27.2 5 22.4 5 15.4V8l11-4.5Z"
          stroke="currentColor"
          strokeWidth="1.8"
        />
        <path
          d="m11.5 16 3 3 6.2-6.5"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  )
}

function NavIcon({ name }) {
  const common = {
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.7,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
  }

  const icons = {
    grid: (
      <>
        <rect x="3.5" y="3.5" width="7" height="7" rx="1.5" />
        <rect x="13.5" y="3.5" width="7" height="7" rx="1.5" />
        <rect x="3.5" y="13.5" width="7" height="7" rx="1.5" />
        <rect x="13.5" y="13.5" width="7" height="7" rx="1.5" />
      </>
    ),
    sparkles: (
      <>
        <path d="m12 2 1.8 6.2L20 10l-6.2 1.8L12 18l-1.8-6.2L4 10l6.2-1.8L12 2Z" />
        <path d="m19 14 1.1 3.1L23 18l-2.9.9L19 22l-.9-3.1L15 18l3.1-.9L19 14Z" />
      </>
    ),
    clock: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3.5 2" />
      </>
    ),
    settings: (
      <>
        <circle cx="12" cy="12" r="3" />
        <path d="m19.4 15 .1.1 1.2.9-1.4 2.4-1.4-.6a8 8 0 0 1-1.5.9l-.2 1.5h-2.8l-.2-1.5a8 8 0 0 1-1.5-.9l-1.4.6-1.4-2.4 1.2-.9a7 7 0 0 1 0-1.8l-1.2-.9 1.4-2.4 1.4.6a8 8 0 0 1 1.5-.9l.2-1.5h2.8l.2 1.5a8 8 0 0 1 1.5.9l1.4-.6 1.4 2.4-1.2.9a7 7 0 0 1 0 1.7Z" />
      </>
    ),
  }

  return (
    <svg
      className="nav-svg-icon"
      viewBox="0 0 24 24"
      aria-hidden="true"
      {...common}
    >
      {icons[name]}
    </svg>
  )
}

export default function AppLayout() {
  const [menuOpen, setMenuOpen] = useState(false)
  const location = useLocation()
  const { user } = useAuth()

  const title = pageTitles[location.pathname] || 'Privacy workspace'
  const email = user?.email || 'Signed-in account'
  const initial = email.charAt(0).toUpperCase()

  const closeMenu = () => {
    setMenuOpen(false)
  }

  // Close the mobile navigation using the Escape key.
  // Also prevent background scrolling while the drawer is open.
  useEffect(() => {
    if (!menuOpen) return undefined

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setMenuOpen(false)
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    document.body.style.overflow = 'hidden'

    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = ''
    }
  }, [menuOpen])

  return (
    <div className="app-shell">
      {menuOpen && (
        <button
          className="mobile-scrim"
          type="button"
          aria-label="Close navigation"
          onClick={closeMenu}
        />
      )}

      <aside
        id="workspace-sidebar"
        className={`sidebar ${menuOpen ? 'sidebar-open' : ''}`}
        aria-label="Workspace sidebar"
      >
        <div className="brand">
          <BrandMark />

          <div className="brand-copy">
            <h2>
              PrivacyGuard <span>AI</span>
            </h2>
            <p>Private intelligence workspace</p>
          </div>

          <button
            className="sidebar-close"
            type="button"
            onClick={closeMenu}
            aria-label="Close navigation"
          >
            ×
          </button>
        </div>

        <div className="nav-label">WORKSPACE</div>

        <nav className="navigation" aria-label="Main navigation">
          {navigation.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              onClick={closeMenu}
              className={({ isActive }) =>
                `nav-link ${isActive ? 'active' : ''}`
              }
              end
            >
              <span className="nav-icon">
                <NavIcon name={item.icon} />
              </span>

              <span>{item.name}</span>

              {item.badge && (
                <span className="nav-new">{item.badge}</span>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="security-card">
            <div className="security-card-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none">
                <path
                  d="M12 3 20 6v5.5c0 5-3.3 8.4-8 10.1-4.7-1.7-8-5.1-8-10.1V6l8-3Z"
                  stroke="currentColor"
                  strokeWidth="1.7"
                />
                <path
                  d="m8.5 12 2.3 2.3 4.8-5"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>

            <div>
              <strong>Privacy layer</strong>
              <span>
                <i /> Integration status
              </span>
            </div>

            <p>
              Backend privacy processing is being integrated. Use synthetic
              examples while testing this application.
            </p>
          </div>

          <div className="profile">
            <div className="avatar" aria-hidden="true">
              {initial}
            </div>

            <div className="profile-copy">
              <strong title={email}>{email}</strong>
              <span>Google account</span>
            </div>

            <LogoutButton />
          </div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button
              className="menu-toggle"
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Open navigation"
              aria-expanded={menuOpen}
              aria-controls="workspace-sidebar"
            >
              <span />
              <span />
              <span />
            </button>

            <div>
              <span className="topbar-label">
                PRIVACYGUARD AI <span className="topbar-divider">/</span>{' '}
                WORKSPACE
              </span>
              <h3>{title}</h3>
            </div>
          </div>

          <div className="topbar-right">
            <span className="topbar-status">
              <i className="status-dot" />
              Workspace
            </span>

            <div className="topbar-avatar" title={email} aria-label={email}>
              {initial}
            </div>
          </div>
        </header>

        <section className="page-content">
          <Outlet />
        </section>

        <footer className="app-footer">
          <span>PrivacyGuard AI</span>
          <span>
            Privacy-first by design · Detection is not a guarantee
          </span>
        </footer>
      </main>
    </div>
  )
}
