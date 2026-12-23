
import { NavLink, Outlet } from 'react-router-dom'
import LogoutButton from '../common/LogoutButton'
const navigation = [
  { name: 'Dashboard', path: '/dashboard', icon: '▦' },
  { name: 'AI Chat', path: '/chat', icon: '✧' },
  { name: 'Chat History', path: '/history', icon: '◷' },
  { name: 'Settings', path: '/settings', icon: '⚙' },
]

export default function AppLayout() {
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">P</div>
          <div>
            <h2>PrivacyGuard</h2>
            <span>AI Privacy Workspace</span>
          </div>
        </div>

        <div className="nav-label">WORKSPACE</div>

        <nav className="navigation">
          {navigation.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `nav-link ${isActive ? 'active' : ''}`
              }
            >
              <span className="nav-icon">{item.icon}</span>
              {item.name}
            </NavLink>
          ))}
        </nav>
        <LogoutButton />
        <div className="sidebar-bottom">
          <div className="security-card">
            <span className="security-icon">◈</span>
            <strong>Privacy protected</strong>
            <p>Your data is processed with privacy-first safeguards.</p>
          </div>
          <div className="profile">
            <div className="avatar">U</div>
            <div>
              <strong>My Account</strong>
              <span>Authenticated user</span>
            </div>
          </div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div>
            <span className="topbar-label">PRIVACY WORKSPACE</span>
            <h3>PrivacyGuard AI</h3>
          </div>
          <div className="topbar-status">
            <span className="status-dot" />
            Privacy engine ready
          </div>
        </header>

        <section className="page-content">
          <Outlet />
        </section>
      </main>
    </div>
  )
}
