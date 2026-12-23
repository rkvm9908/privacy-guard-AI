import { useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import LogoutButton from '../common/LogoutButton'
import { useAuth } from '../../context/useAuth'

const navigation = [
  { name: 'Overview', path: '/dashboard', icon: '◫' },
  { name: 'AI workspace', path: '/chat', icon: '✳' },
  { name: 'Conversations', path: '/history', icon: '◷' },
  { name: 'Settings', path: '/settings', icon: '⚙' },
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
        <path d="M16 3.5 27 8v7.4c0 7-4.6 11.8-11 14.1C9.6 27.2 5 22.4 5 15.4V8l11-4.5Z" stroke="currentColor" strokeWidth="1.8" />
        <path d="m11.5 16 3 3 6.2-6.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  )
}

export default function AppLayout() {
  const [menuOpen, setMenuOpen] = useState(false)
  const location = useLocation()
  const { user } = useAuth()
  const title = pageTitles[location.pathname] || 'Privacy workspace'
  const email = user?.email || 'Signed-in account'
  const initial = email.charAt(0).toUpperCase()

  const closeMenu = () => setMenuOpen(false)

  return (
    <div className="app-shell">
      {menuOpen && <button className="mobile-scrim" aria-label="Close navigation" onClick={closeMenu} />}

      <aside className={`sidebar ${menuOpen ? 'sidebar-open' : ''}`}>
        <div className="brand">
          <BrandMark />
          <div className="brand-copy">
            <h2>PrivacyGuard <span>AI</span></h2>
            <p>Private intelligence workspace</p>
          </div>
          <button className="sidebar-close" onClick={closeMenu} aria-label="Close menu">×</button>
        </div>

        <div className="nav-label">WORKSPACE</div>
        <nav className="navigation" aria-label="Main navigation">
          {navigation.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              onClick={closeMenu}
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            >
              <span className="nav-icon" aria-hidden="true">{item.icon}</span>
              <span>{item.name}</span>
              {item.path === '/chat' && <span className="nav-new">NEW</span>}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="security-card">
            <div className="security-card-icon">✧</div>
            <div>
              <strong>Privacy layer</strong>
              <span><i /> Ready for your next message</span>
            </div>
            <p>Messages are designed to be checked and sanitized before external AI processing.</p>
          </div>
          <div className="profile">
            <div className="avatar">{initial}</div>
            <div className="profile-copy">
              <strong>{email}</strong>
              <span>Google account</span>
            </div>
            <LogoutButton />
          </div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button className="menu-toggle" onClick={() => setMenuOpen(true)} aria-label="Open navigation">
              <span /><span /><span />
            </button>
            <div>
              <span className="topbar-label">PRIVACYGUARD AI <span className="topbar-divider">/</span> WORKSPACE</span>
              <h3>{title}</h3>
            </div>
          </div>
          <div className="topbar-right">
            <span className="topbar-status"><i className="status-dot" /> Workspace active</span>
            <div className="topbar-avatar" title={email}>{initial}</div>
          </div>
        </header>

        <section className="page-content">
          <Outlet />
        </section>
        <footer className="app-footer">
          <span>PrivacyGuard AI</span>
          <span>Privacy-first by design · Detection is not a guarantee</span>
        </footer>
      </main>
    </div>
  )
}
