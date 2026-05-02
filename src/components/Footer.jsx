import { Link } from 'react-router-dom'
import { memo } from 'react'

const FOOTER_LINKS = [
  {
    title: 'Browse',
    links: [
      { to: '/browse?sort=popular', label: 'Popular' },
      { to: '/browse?sort=latest', label: 'Latest Updates' },
      { to: '/browse?sort=trending', label: 'Trending' },
      { to: '/browse?sort=top-rated', label: 'Top Rated' }
    ]
  },
  {
    title: 'Genres',
    links: [
      { to: '/browse?genre=Action', label: 'Action' },
      { to: '/browse?genre=Romance', label: 'Romance' },
      { to: '/browse?genre=Fantasy', label: 'Fantasy' },
      { to: '/browse?genre=Horror', label: 'Horror' },
      { to: '/browse?genre=Isekai', label: 'Isekai' }
    ]
  },
  {
    title: 'My Library',
    links: [
      { to: '/archive', label: '📚 Archive' },
      { to: '/history', label: '🕐 History' },
      { to: '/search', label: '🔍 Search' }
    ]
  },
  {
    title: 'Sources',
    links: [
      { href: 'https://mangadex.org', label: '📖 MangaDex' },
      { href: 'https://anilist.co', label: '🌸 AniList' },
      { href: 'https://myanimelist.net', label: '⭐ MyAnimeList' }
    ]
  }
]

const Footer = memo(() => (
  <footer className="footer">
    <div className="footer__inner">
      <div className="footer__brand">
        <Link to="/" className="navbar__logo">
          <span>⛩️</span>
          <span>Manga<span>Ready</span></span>
        </Link>
        <p className="footer__tagline">
          Your modern manga reading hub. Browse thousands of titles from the best manga APIs.
        </p>
        <div className="footer__badges">
          <span className="footer__badge">📖 MangaDex</span>
          <span className="footer__badge">🌸 AniList</span>
          <span className="footer__badge">⭐ Jikan/MAL</span>
        </div>
      </div>

      <div className="footer__links">
        {FOOTER_LINKS.map(group => (
          <div key={group.title} className="footer__link-group">
            <h4 className="footer__link-title">{group.title}</h4>
            <ul className="footer__link-list">
              {group.links.map(link => (
                <li key={link.label}>
                  {link.href ? (
                    <a href={link.href} target="_blank" rel="noopener noreferrer" className="footer__link">
                      {link.label} ↗
                    </a>
                  ) : (
                    <Link to={link.to} className="footer__link">{link.label}</Link>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>

    <div className="footer__bottom">
      <p className="footer__disclaimer">
        MangaReady does not host any manga content. All manga data is sourced via public APIs from MangaDex, AniList, and Jikan (MyAnimeList). All rights belong to their respective authors and publishers.
      </p>
      <p className="footer__copy">
        © {new Date().getFullYear()} MangaReady · Built with ❤️ for manga fans
      </p>
    </div>
  </footer>
))

Footer.displayName = 'Footer'
export default Footer
