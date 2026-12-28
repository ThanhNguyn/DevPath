import { Link, NavLink, Outlet } from 'react-router-dom'

const TABS = [
  { to: '/', label: 'Today', end: true },
  { to: '/roadmap', label: 'Roadmap', end: false },
  { to: '/projects', label: 'Projects', end: false },
]

export function AppLayout() {
  return (
    <>
      <div className="app-header-wrap">
        <header className="app-header">
          <Link to="/" className="brand">
            DevPath
          </Link>
          <nav className="nav-tabs" aria-label="Điều hướng chính">
            {TABS.map((tab) => (
              <NavLink key={tab.to} to={tab.to} end={tab.end} className="nav-link">
                {tab.label}
              </NavLink>
            ))}
          </nav>
          <NavLink to="/settings" end className="nav-link">
            Settings
          </NavLink>
        </header>
      </div>
      <main className="app-main">
        <Outlet />
      </main>
    </>
  )
}
