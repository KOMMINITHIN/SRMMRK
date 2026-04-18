import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet } from 'react-router-dom'
import { gsap } from 'gsap'
import { useAuth } from '../context/AuthContext.jsx'

export default function AppShell() {
  const { user, profile, signOut } = useAuth()
  const navRef = useRef(null)
  const [menuOpen, setMenuOpen] = useState(false)

  useLayoutEffect(() => {
    if (!navRef.current) {
      return
    }

    gsap.fromTo(
      navRef.current,
      { y: -60, opacity: 0 },
      { y: 0, opacity: 1, duration: 1, ease: 'expo.out' },
    )
  }, [])

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        setMenuOpen(false)
      }
    }

    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [])

  const closeMenu = () => setMenuOpen(false)

  const onLogout = async () => {
    await signOut()
    closeMenu()
  }

  return (
    <div className="page-shell">
      <header className="navbar" ref={navRef}>
        <button
          type="button"
          className="navbar-item menu-toggle"
          onClick={() => setMenuOpen((current) => !current)}
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={menuOpen}
        >
          <div className={menuOpen ? 'hamburger open' : 'hamburger'}>
            <b></b>
            <b></b>
            <b></b>
          </div>
        </button>

        <Link to="/" className="site-logo">
          SRM-MRK
        </Link>

        <div className="navbar-item nav-actions">
          <NavLink to="/" className="ghost-link">
            Browse
          </NavLink>
          {user ? (
            <>
              <NavLink to="/create" className="ghost-link">
                Sell / Rent
              </NavLink>
              <button type="button" className="ghost-link" onClick={signOut}>
                Logout
              </button>
              <span className="profile-pill">{profile?.full_name || user.email}</span>
            </>
          ) : (
            <NavLink to="/login" className="ghost-link">
              Login
            </NavLink>
          )}
        </div>
      </header>

      <div className={menuOpen ? 'drawer-overlay open' : 'drawer-overlay'} onClick={closeMenu}></div>

      <aside className={menuOpen ? 'side-drawer open' : 'side-drawer'}>
        <p className="eyebrow">Navigation</p>

        <NavLink to="/" className="drawer-link" onClick={closeMenu}>
          Browse
        </NavLink>

        <NavLink to="/create" className="drawer-link" onClick={closeMenu}>
          Sell / Rent
        </NavLink>

        <NavLink to="/my-listings" className="drawer-link" onClick={closeMenu}>
          My Listings
        </NavLink>

        <NavLink to="/transactions" className="drawer-link" onClick={closeMenu}>
          Transactions
        </NavLink>

        {user ? (
          <button type="button" className="drawer-link drawer-button" onClick={onLogout}>
            Logout
          </button>
        ) : null}
      </aside>

      <main className="page-content">
        <Outlet />
      </main>
    </div>
  )
}