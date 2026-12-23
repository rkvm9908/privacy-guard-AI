import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import LogoutButton from '../common/LogoutButton'
import { useAuth } from '../../context/useAuth'

const navigation = [
  {
    label: 'Workspace',
    items: [
      { name: 'Overview', path: '/dashboard', icon: 'overview' },
      { name: 'AI Studio', path: '/chat', icon: 'studio', tag: 'BETA' },
    ],
  },
  {
    label: 'Your data',
    items: [
      { name: 'Conversations', path: '/history', icon: 'history' },
      { name: 'Privacy settings', path: '/settings', icon: 'settings' },
    ],
  },
]

const pageMeta = {
  '/dashboard': { title: 'Overview', section: 'Workspace' },
  '/chat': { title: 'AI Studio', section: 'Workspace' },
  '/history': { title: 'Conversations', section: 'Your data' },
  '/settings': { title: 'Privacy settings', section: 'Your data' },
}

function Icon({ name, size = 19 }) {
  const paths = {
    overview: <><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></>,
    studio: <><path d="m12 2 1.9 6.1L20 10l-6.1 1.9L12 18l-1.9-6.1L4 10l6.1-1.9L12 2Z" /><path d="m19 15 .8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15Z" /></>,
    history: <><path d="M3.5 11a8.5 8.5 0 1 1 2.4 6" /><path d="M3.5 4.5V11H10" /><path d="M12 7v5l3.2 2" /></>,
    settings: <><circle cx="12" cy="12" r="3" /><path d="m19.4 15 .1.1 1.2.9-1.4 2.4-1.4-.6a8 8 0 0 1-1.5.9l-.2 1.5h-2.8l-.2-1.5a8 8 0 0 1-1.5-.9l-1.4.6-1.4-2.4 1.2-.9a7 7 0 0 1 0-1.8l-1.2-.9 1.4-2.4 1.4.6a8 8 0 0 1 1.5-.9l.2-1.5h2.8l.2 1.5a8 8 0 0 1 1.5.9l1.4-.6 1.4 2.4-1.2.9a7 7 0 0 1 0 1.7Z" /></>,
    shield: <><path d="M12 2.8 20 6v5.5c0 5-3.3 8.4-8 10.2-4.7-1.8-8-5.2-8-10.2V6l8-3.2Z" /><path d="m8.5 12.1 2.2 2.2 4.8-5" /></>,
    menu: <><path d="M4 7h16M4 12h16M4 17h16" /></>,
    close: <><path d="m6 6 12 12M18 6 6 18" /></>,
    arrow: <><path d="M5 12h14M13 6l6 6-6 6" /></>,
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  )
}

function Brand() {
  return (
    <div className="sidebar-brand" aria-label="PrivacyGuard AI">
      <span className="brand-symbol"><Icon name="shield" size={22} /></span>
      <span className="brand-name">privacy<span>guard</span><sup>AI</sup></span>
    </div>
  )
}

export default function AppLayout() {
  const [menuOpen, setMenuOpen] = useState(false)
  const location = useLocation()
  const { user } = useAuth()
  const current = pageMeta[location.pathname] || {
    title: 'Workspace',
    section: 'PrivacyGuard',
  }
  const email = user?.email || 'Signed-in account'
  const initial = email.charAt(0).toUpperCase()

  const closeMenu = () => setMenuOpen(false)

  useEffect(() => {
    if (!menuOpen) return undefined

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') closeMenu()
    }

    document.addEventListener('keydown', handleKeyDown)
    document.body.classList.add('navigation-open')

    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.classList.remove('navigation-open')
    }
  }, [menuOpen])

  return (
    <div className="app-shell">
      {menuOpen && (
        <button
          className="sidebar-backdrop"
          type="button"
          aria-label="Close navigation"
          onClick={closeMenu}
        />
      )}

      <aside className={`app-sidebar ${menuOpen ? 'is-open' : ''}`} aria-label="Main navigation">
        <div className="sidebar-top">
          <Brand />
          <button
            className="mobile-sidebar-close"
            type="button"
            onClick={closeMenu}
            aria-label="Close menu"
          >
            <Icon name="close" />
          </button>
        </div>

        <Link to="/dashboard" className="workspace-switcher" onClick={closeMenu} aria-label="Go to dashboard">
          <span className="workspace-avatar"><Icon name="shield" size={16} /></span>
          <span className="workspace-switcher-copy">
            <small>WORKSPACE</small>
            <strong>Personal space</strong>
          </span>
          <span className="workspace-chevron">⌄</span>
        </Link>

        <nav className="sidebar-navigation">
          {navigation.map((group) => (
            <div className="nav-group" key={group.label}>
              <p className="nav-group-label">{group.label}</p>
              {group.items.map((item) => (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end
                  onClick={closeMenu}
                  className={({ isActive }) => `sidebar-link ${isActive ? 'is-active' : ''}`}
                >
                  <span className="sidebar-link-icon"><Icon name={item.icon} /></span>
                  <span className="sidebar-link-label">{item.name}</span>
                  {item.tag && <span className="sidebar-link-tag">{item.tag}</span>}
                  <span className="sidebar-link-indicator" />
                </NavLink>
              ))}
            </div>
          ))}
        </nav>

        <div className="sidebar-spacer" />

        <div className="sidebar-footer-group">
        <div className="sidebar-privacy-card">
          <div className="privacy-card-orb"><Icon name="shield" size={20} /></div>
          <span className="privacy-card-kicker">PRIVACY, FIRST</span>
          <strong>Your data deserves<br />a safer space.</strong>
          <p>Detection and redaction controls are being connected to the backend.</p>
          <span className="privacy-card-status"><i /> Integration in progress</span>
        </div>

        <div className="sidebar-account">
          <Link to="/settings" className="account-profile-link" onClick={closeMenu} aria-label="Open account settings">
            <span className="account-avatar">{initial}</span>
            <span className="account-details">
              <strong title={email}>{email}</strong>
              <span>Personal account · Settings</span>
            </span>
          </Link>
          <LogoutButton />
        </div>

        <div className="sidebar-version">PRIVACYGUARD AI <span>·</span> V1.0</div>
        </div>
      </aside>

      <main className="main-area">
        <header className="app-topbar">
          <div className="topbar-leading">
            <button
              className="mobile-menu-trigger"
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Open navigation"
              aria-expanded={menuOpen}
            >
              <Icon name="menu" size={21} />
            </button>
            <div className="topbar-breadcrumb">
              <span>{current.section}</span>
              <b>/</b>
              <strong>{current.title}</strong>
            </div>
          </div>

          <div className="topbar-trailing">
            <span className="topbar-environment"><i /> Workspace active</span>
            <span className="topbar-divider" />
            <Link to="/settings" className="topbar-user" title="Open account settings" aria-label="Open account settings">{initial}</Link>
          </div>
        </header>

        <section className="page-content">
          <div key={location.pathname} className="page-transition">
            <Outlet />
          </div>
        </section>

        <footer className="app-footer">
          <span>© {new Date().getFullYear()} PrivacyGuard AI</span>
          <span>Designed for thoughtful, privacy-aware AI use.</span>
        </footer>
      </main>
    </div>
  )
}
