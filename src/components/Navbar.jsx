import { useState, useRef, useEffect, useCallback } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useApp } from '../context/AppContext'

const NAV_LINKS = [
  { to: '/', label: 'Home', icon: '🏠' },
  { to: '/browse', label: 'Browse', icon: '🔍' },
  { to: '/archive', label: 'Archive', icon: '📚' },
  { to: '/history', label: 'History', icon: '🕐' }
]

const GENRES = ['Action', 'Adventure', 'Comedy', 'Drama', 'Fantasy', 'Horror',
  'Mystery', 'Romance', 'Sci-Fi', 'Slice of Life', 'Sports', 'Supernatural', 'Thriller']

export default function Navbar() {
  const navigate = useNavigate()
  const location = useLocation()
  const { archive, history, theme, toggleTheme, searchHistory, addSearch, clearSearchHistory } = useApp()

  const [query, setQuery] = useState('')
  const [mobileOpen, setMobileOpen] = useState(false)
  const [searchFocused, setSearchFocused] = useState(false)
  const [genreOpen, setGenreOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)

  const searchRef = useRef(null)
  const navRef = useRef(null)

  // Track scroll for glass effect
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Close dropdowns on route change
  useEffect(() => {
    setMobileOpen(false)
    setGenreOpen(false)
    setSearchFocused(false)
  }, [location.pathname])

  // Close on outside click
  useEffect(() => {
    const handler = (e) => {
      if (navRef.current && !navRef.current.contains(e.target)) {
        setSearchFocused(false)
        setGenreOpen(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const handleSearch = useCallback((e) => {
    e.preventDefault()
    if (!query.trim()) return
    addSearch(query.trim())
    navigate(`/search?q=${encodeURIComponent(query.trim())}`)
    setQuery('')
    setSearchFocused(false)
  }, [query, navigate, addSearch])

  const handleSuggestionClick = (term) => {
    addSearch(term)
    navigate(`/search?q=${encodeURIComponent(term)}`)
    setQuery('')
    setSearchFocused(false)
  }

  const isActive = (to) => to === '/' ? location.pathname === '/' : location.pathname.startsWith(to)

  const filteredSuggestions = searchHistory
    .filter(s => !query || s.toLowerCase().includes(query.toLowerCase()))
    .slice(0, 6)

  return (
    <nav ref={navRef} className={`navbar ${scrolled ? 'navbar--scrolled' : ''} ${mobileOpen ? 'navbar--open' : ''}`}>
      <div className="navbar__inner">

        {/* Logo */}
        <Link to="/" className="navbar__logo">
          <span className="navbar__logo-icon">⛩️</span>
          <span className="navbar__logo-text">Manga<span>Ready</span></span>
        </Link>

        {/* Desktop nav links */}
        <div className="navbar__links">
          {NAV_LINKS.map(link => (
            <Link
              key={link.to}
              to={link.to}
              className={`navbar__link ${isActive(link.to) ? 'navbar__link--active' : ''}`}
            >
              {link.label}
              {link.to === '/archive' && archive.length > 0 && (
                <span className="navbar__badge">{archive.length}</span>
              )}
              {link.to === '/history' && history.length > 0 && (
                <span className="navbar__badge navbar__badge--green">{history.length}</span>
              )}
            </Link>
          ))}

          {/* Genre dropdown */}
          <div className="navbar__dropdown">
            <button
              className="navbar__link navbar__link--btn"
              onClick={() => setGenreOpen(p => !p)}
            >
              Genres <span className={`navbar__arrow ${genreOpen ? 'up' : ''}`}>▾</span>
            </button>
            {genreOpen && (
              <div className="navbar__dropdown-menu">
                <div className="navbar__dropdown-grid">
                  {GENRES.map(g => (
                    <Link
                      key={g}
                      to={`/browse?genre=${encodeURIComponent(g)}`}
                      className="navbar__dropdown-item"
                      onClick={() => setGenreOpen(false)}
                    >{g}</Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Search bar */}
        <div className={`navbar__search ${searchFocused ? 'navbar__search--focused' : ''}`}>
          <form onSubmit={handleSearch}>
            <span className="navbar__search-icon">🔍</span>
            <input
              ref={searchRef}
              type="text"
              placeholder="Search manga, author…"
              value={query}
              onChange={e => setQuery(e.target.value)}
              onFocus={() => setSearchFocused(true)}
              className="navbar__search-input"
              autoComplete="off"
            />
            {query && (
              <button type="button" className="navbar__search-clear" onClick={() => setQuery('')}>✕</button>
            )}
          </form>

          {/* Search suggestions dropdown */}
          {searchFocused && (filteredSuggestions.length > 0 || query.length >= 2) && (
            <div className="navbar__suggestions">
              {query.length >= 2 && (
                <button className="navbar__suggestion navbar__suggestion--search" onClick={handleSearch}>
                  <span>🔍</span> Search for "<strong>{query}</strong>"
                </button>
              )}
              {filteredSuggestions.length > 0 && (
                <>
                  <div className="navbar__suggestions-header">
                    <span>Recent</span>
                    <button onClick={clearSearchHistory} className="navbar__suggestions-clear">Clear</button>
                  </div>
                  {filteredSuggestions.map((s, i) => (
                    <button
                      key={i}
                      className="navbar__suggestion"
                      onClick={() => handleSuggestionClick(s)}
                    >
                      <span>🕐</span> {s}
                    </button>
                  ))}
                </>
              )}
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="navbar__actions">
          <button
            className="navbar__action-btn"
            onClick={toggleTheme}
            title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
          >
            {theme === 'dark' ? '☀️' : '🌙'}
          </button>

          {/* Mobile hamburger */}
          <button
            className="navbar__hamburger"
            onClick={() => setMobileOpen(p => !p)}
            aria-label="Menu"
          >
            <span /><span /><span />
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="navbar__mobile-menu">
          <div className="navbar__mobile-search">
            <form onSubmit={(e) => { handleSearch(e); setMobileOpen(false) }}>
              <input
                type="text"
                placeholder="Search manga…"
                value={query}
                onChange={e => setQuery(e.target.value)}
                className="navbar__search-input"
                autoFocus
              />
              <button type="submit" className="btn btn--primary">Go</button>
            </form>
          </div>

          <div className="navbar__mobile-links">
            {NAV_LINKS.map(link => (
              <Link
                key={link.to}
                to={link.to}
                className={`navbar__mobile-link ${isActive(link.to) ? 'active' : ''}`}
              >
                <span>{link.icon}</span> {link.label}
                {link.to === '/archive' && archive.length > 0 && (
                  <span className="navbar__badge ml-auto">{archive.length}</span>
                )}
              </Link>
            ))}
          </div>

          <div className="navbar__mobile-genres">
            <p className="navbar__mobile-genres-title">Genres</p>
            <div className="navbar__mobile-genre-grid">
              {GENRES.map(g => (
                <Link
                  key={g}
                  to={`/browse?genre=${encodeURIComponent(g)}`}
                  className="tag tag--clickable"
                >
                  {g}
                </Link>
              ))}
            </div>
          </div>

          <button className="navbar__mobile-theme" onClick={toggleTheme}>
            {theme === 'dark' ? '☀️ Switch to Light Mode' : '🌙 Switch to Dark Mode'}
          </button>
        </div>
      )}
    </nav>
  )
}
