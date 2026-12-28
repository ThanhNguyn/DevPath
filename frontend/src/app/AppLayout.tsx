import { useEffect } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { BrandMark } from '../components/BrandMark'

const TABS = [
  { to: '/', label: 'Today', end: true },
  { to: '/roadmap', label: 'Roadmap', end: false },
  { to: '/projects', label: 'Projects', end: false },
]

function ScrollToTopOnNavigate() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    if (!hash) document.documentElement.scrollTop = 0
  }, [pathname, hash])
  return null
}

export function AppLayout() {
  return (
    <>
      <ScrollToTopOnNavigate />
      <header className="site-header">
        <div className="shell site-header-inner">
          <Link to="/" className="brand" aria-label="DevPath — về Today">
            <BrandMark className="brand-mark" />
            <span className="brand-name">DevPath</span>
            <span className="brand-sub">Bản đồ năng lực</span>
          </Link>
          <div className="site-nav-wrap">
            <nav className="site-nav" aria-label="Điều hướng chính">
              {TABS.map((tab) => (
                <NavLink key={tab.to} to={tab.to} end={tab.end} className="nav-link">
                  {tab.label}
                </NavLink>
              ))}
            </nav>
            <span className="nav-divider" aria-hidden="true" />
            <NavLink to="/settings" end className="nav-link">
              Settings
            </NavLink>
          </div>
        </div>
      </header>
      <main className="app-main">
        <Outlet />
      </main>
    </>
  )
}
