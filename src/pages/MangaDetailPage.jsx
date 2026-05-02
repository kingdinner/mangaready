import { useState, useEffect, useCallback } from 'react'
import { useParams, useSearchParams, Link, useNavigate } from 'react-router-dom'
import ChapterList from '../components/ChapterList'
import CommentSection from '../components/CommentSection'
import LoadingSpinner, { DetailSkeleton } from '../components/LoadingSpinner'
import MangaCard from '../components/MangaCard'
import { useApp } from '../context/AppContext'
import api from '../services/api'

const STATUS_COLORS = { ongoing: '#22c55e', completed: '#3b82f6', hiatus: '#f59e0b', cancelled: '#ef4444', unknown: '#6b7280' }
const TABS = ['Chapters', 'Comments', 'Info']

export default function MangaDetailPage() {
  const { source, id } = useParams()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { addToArchive, removeFromArchive, isArchived, getLastRead, history } = useApp()

  const [manga, setManga] = useState(null)
  const [chapters, setChapters] = useState({ data: [], total: 0 })
  const [loadingManga, setLoadingManga] = useState(true)
  const [loadingChapters, setLoadingChapters] = useState(false)
  const [loadingMoreChapters, setLoadingMoreChapters] = useState(false)
  const [errorManga, setErrorManga] = useState(null)
  const [errorChapters, setErrorChapters] = useState(null)
  const [activeTab, setActiveTab] = useState('Chapters')
  const [imgError, setImgError] = useState(false)
  const [showFullDesc, setShowFullDesc] = useState(false)
  // For non-MangaDex sources: try to find a matching MangaDex title for chapter reading
  const [mdexMatch, setMdexMatch] = useState(null)       // { id, title }
  const [mdexSearchDone, setMdexSearchDone] = useState(false)

  const archived = manga ? isArchived(manga.id) : false
  const lastRead = manga ? getLastRead(manga.id) : null
  const readCount = manga ? history.filter(h => h.id === manga.id).length : 0

  // Effective MangaDex ID — either the page's own id (native) or matched cross-source
  const mdexId = source === 'mangadex' ? id : mdexMatch?.id

  // Load manga details
  useEffect(() => {
    if (!id || !source) return
    let cancelled = false
    setLoadingManga(true)
    setErrorManga(null)
    setManga(null)
    setMdexMatch(null)
    setMdexSearchDone(false)

    api.getMangaDetail(id, source)
      .then(data => {
        if (!cancelled) {
          setManga(data)
          setLoadingManga(false)
        }
      })
      .catch(err => {
        if (!cancelled) {
          setErrorManga(err.message || 'Failed to load manga details.')
          setLoadingManga(false)
        }
      })
    return () => { cancelled = true }
  }, [id, source])

  // For non-MangaDex sources: auto-search MangaDex for a chapter-readable match
  useEffect(() => {
    if (source === 'mangadex' || !manga?.title) return
    let cancelled = false
    api.search(manga.title, {}, 1)
      .then(res => {
        if (cancelled) return
        const match = res.data.find(m => m.source === 'mangadex')
        setMdexMatch(match ? { id: match.id, title: match.title } : null)
        setMdexSearchDone(true)
      })
      .catch(() => { if (!cancelled) setMdexSearchDone(true) })
    return () => { cancelled = true }
  }, [manga?.title, source])

  // Load chapters whenever we have a valid MangaDex ID
  useEffect(() => {
    if (!mdexId) return
    let cancelled = false
    setLoadingChapters(true)
    setErrorChapters(null)

    api.getChapters(mdexId, 'en', 0)
      .then(data => {
        if (!cancelled) {
          setChapters(data)
          setLoadingChapters(false)
        }
      })
      .catch(err => {
        if (!cancelled) {
          setErrorChapters(err.message)
          setLoadingChapters(false)
        }
      })
    return () => { cancelled = true }
  }, [mdexId])

  const loadMoreChapters = useCallback(async () => {
    if (loadingMoreChapters || !mdexId) return
    setLoadingMoreChapters(true)
    try {
      const nextOffset = chapters.data.length
      const res = await api.getChapters(mdexId, 'en', nextOffset)
      setChapters(prev => ({
        ...res,
        data: [...prev.data, ...res.data]
      }))
    } catch {}
    finally { setLoadingMoreChapters(false) }
  }, [mdexId, chapters.data.length, loadingMoreChapters])

  const handleArchiveToggle = useCallback(() => {
    if (!manga) return
    if (archived) {
      removeFromArchive(manga.id)
    } else {
      addToArchive({
        id: manga.id,
        title: manga.title,
        cover: manga.cover,
        status: manga.status,
        source: manga.source || source,
        author: manga.author,
        year: manga.year
      })
    }
  }, [manga, archived, addToArchive, removeFromArchive, source])

  if (loadingManga) return <div className="page"><DetailSkeleton /></div>

  if (errorManga) {
    const isNotFound = errorManga.includes('404') || errorManga.toLowerCase().includes('not found')
    return (
      <div className="page">
        <div className="error-page">
          <span className="error-page__icon">{isNotFound ? '🔍' : '⚠️'}</span>
          <h2>{isNotFound ? 'Manga Not Found' : 'Failed to Load'}</h2>
          <p>
            {isNotFound
              ? 'This manga could not be found. It may have been removed or the link may be incorrect.'
              : 'Something went wrong while loading this manga. Please try again.'}
          </p>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
            <button className="btn btn--ghost" onClick={() => navigate(-1)}>← Go Back</button>
            <Link to="/" className="btn btn--primary">Home</Link>
            {isNotFound && (
              <Link to="/search" className="btn btn--ghost">Search Instead</Link>
            )}
          </div>
        </div>
      </div>
    )
  }

  if (!manga) return null

  const description = manga.description || 'No description available.'
  const descShort = description.length > 300
  const firstChapter = chapters.data[0]

  return (
    <div className="page detail-page">
      {/* Hero banner */}
      <div
        className="detail-page__banner"
        style={{ backgroundImage: `url(${imgError ? '' : manga.banner || manga.cover})` }}
      >
        <div className="detail-page__banner-overlay" />
      </div>

      <div className="detail-page__body">
        {/* Left: cover + actions */}
        <aside className="detail-page__sidebar">
          <div className="detail-page__cover-wrap">
            <img
              src={imgError ? '/placeholder.jpg' : manga.cover}
              alt={manga.title}
              className="detail-page__cover"
              onError={() => setImgError(true)}
            />
            {readCount > 0 && (
              <div className="detail-page__read-badge">
                ✅ {readCount} chapter{readCount !== 1 ? 's' : ''} read
              </div>
            )}
          </div>

          {/* Action buttons */}
          <div className="detail-page__actions">
            {firstChapter && mdexId ? (
              <Link
                to={`/reader/${mdexId}/${lastRead?.chapterId || firstChapter.id}?source=mangadex`}
                className="btn btn--primary btn--full"
              >
                {lastRead ? `▶ Continue Ch.${lastRead.chapterNum}` : '📖 Start Reading'}
              </Link>
            ) : (
              <div className="detail-page__no-chapters">
                <span>{source !== 'mangadex' && !mdexSearchDone ? '🔍 Looking for chapters…' : '📚 No chapters found'}</span>
              </div>
            )}

            <button
              className={`btn btn--ghost btn--full ${archived ? 'btn--active' : ''}`}
              onClick={handleArchiveToggle}
            >
              {archived ? '🔖 In Archive' : '+ Add to Archive'}
            </button>
          </div>

          {/* Quick stats */}
          <div className="detail-page__quick-stats">
            <div className="quick-stat">
              <span className="quick-stat__label">Status</span>
              <span
                className="quick-stat__value"
                style={{ color: STATUS_COLORS[manga.status] || STATUS_COLORS.unknown }}
              >
                {manga.status || 'Unknown'}
              </span>
            </div>
            {manga.year && (
              <div className="quick-stat">
                <span className="quick-stat__label">Year</span>
                <span className="quick-stat__value">{manga.year}</span>
              </div>
            )}
            {manga.score && (
              <div className="quick-stat">
                <span className="quick-stat__label">Score</span>
                <span className="quick-stat__value">
                  ⭐ {typeof manga.score === 'number' ? (manga.score / 10).toFixed(1) : manga.score}
                </span>
              </div>
            )}
            {(manga.lastChapter || manga.chapters) && (
              <div className="quick-stat">
                <span className="quick-stat__label">Chapters</span>
                <span className="quick-stat__value">{manga.lastChapter || manga.chapters || '?'}</span>
              </div>
            )}
          </div>
        </aside>

        {/* Right: detail content */}
        <main className="detail-page__main">
          {/* Title */}
          <div className="detail-page__title-section">
            <h1 className="detail-page__title">{manga.title}</h1>
            {manga.altTitle && <p className="detail-page__alt-title">{manga.altTitle}</p>}

            <div className="detail-page__meta-row">
              {manga.author && (
                <span className="detail-page__meta-item">
                  ✍️ <Link to={`/search?q=${encodeURIComponent(manga.author)}`}>{manga.author}</Link>
                </span>
              )}
              {manga.artist && manga.artist !== manga.author && (
                <span className="detail-page__meta-item">🎨 {manga.artist}</span>
              )}
            </div>

            {/* Tags */}
            <div className="detail-page__tags">
              {(manga.tags || manga.genres || []).map((tag, i) => (
                <Link
                  key={tag.id || i}
                  to={`/browse?genre=${encodeURIComponent(tag.name)}`}
                  className="tag tag--clickable"
                >
                  {tag.name}
                </Link>
              ))}
            </div>
          </div>

          {/* Description */}
          <div className="detail-page__desc-section">
            <h3 className="detail-page__section-title">Synopsis</h3>
            <div className={`detail-page__desc ${showFullDesc ? 'expanded' : ''}`}>
              <p>{description}</p>
            </div>
            {descShort && (
              <button
                className="link-btn detail-page__desc-toggle"
                onClick={() => setShowFullDesc(p => !p)}
              >
                {showFullDesc ? 'Show less ▲' : 'Read more ▼'}
              </button>
            )}
          </div>

          {/* Tabs */}
          <div className="detail-page__tabs">
            {TABS.map(tab => (
              <button
                key={tab}
                className={`detail-page__tab ${activeTab === tab ? 'active' : ''}`}
                onClick={() => setActiveTab(tab)}
              >
                {tab === 'Chapters' && `📖 Chapters${chapters.data.length ? ` (${chapters.data.length})` : ''}`}
                {tab === 'Comments' && '💬 Comments'}
                {tab === 'Info' && 'ℹ️ Info'}
              </button>
            ))}
          </div>

          {/* Tab content */}
          <div className="detail-page__tab-content">
            {activeTab === 'Chapters' && (
              mdexId ? (
                <>
                  {source !== 'mangadex' && mdexMatch && (
                    <div className="detail-page__mdex-notice">
                      <span>📖</span>
                      <p>Chapters sourced from MangaDex match: <strong>{mdexMatch.title}</strong></p>
                      <Link to={`/manga/mangadex/${mdexMatch.id}`} className="link-btn">View on MangaDex →</Link>
                    </div>
                  )}
                  <ChapterList
                    chapters={chapters.data}
                    mangaId={mdexId}
                    source="mangadex"
                    loading={loadingChapters}
                    error={errorChapters}
                    totalChapters={chapters.total}
                    onLoadMore={loadMoreChapters}
                    hasMore={chapters.data.length < chapters.total}
                    loadingMore={loadingMoreChapters}
                  />
                </>
              ) : !mdexSearchDone && source !== 'mangadex' ? (
                <div className="detail-page__no-chapters">
                  <span className="spinner-sm" />
                  <p>Searching for readable chapters…</p>
                </div>
              ) : (
                <div className="detail-page__no-chapters">
                  <span>😔</span>
                  <p>No readable chapters found for this title. It may not be available on MangaDex yet.</p>
                  <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center', marginTop: 8 }}>
                    <Link to={`/search?q=${encodeURIComponent(manga.title)}`} className="btn btn--primary btn--sm">
                      🔍 Search MangaDex
                    </Link>
                    {manga.siteUrl && (
                      <a href={manga.siteUrl} target="_blank" rel="noopener noreferrer" className="btn btn--ghost btn--sm">
                        🌐 View on AniList
                      </a>
                    )}
                  </div>
                </div>
              )
            )}

            {activeTab === 'Comments' && (
              <CommentSection mangaId={`${source}-${id}`} />
            )}

            {activeTab === 'Info' && (
              <div className="detail-page__info-tab">
                <table className="info-table">
                  <tbody>
                    {manga.title && <tr><td>Title</td><td>{manga.title}</td></tr>}
                    {manga.altTitle && <tr><td>Alt. Title</td><td>{manga.altTitle}</td></tr>}
                    {manga.author && <tr><td>Author</td><td>{manga.author}</td></tr>}
                    {manga.artist && <tr><td>Artist</td><td>{manga.artist}</td></tr>}
                    {manga.status && <tr><td>Status</td><td style={{ color: STATUS_COLORS[manga.status] }}>{manga.status}</td></tr>}
                    {manga.year && <tr><td>Year</td><td>{manga.year}</td></tr>}
                    {manga.contentRating && <tr><td>Rating</td><td>{manga.contentRating}</td></tr>}
                    {manga.source && <tr><td>Source</td><td>{manga.source}</td></tr>}
                    {manga.lastChapter && <tr><td>Last Chapter</td><td>{manga.lastChapter}</td></tr>}
                    {manga.lastVolume && <tr><td>Last Volume</td><td>{manga.lastVolume}</td></tr>}
                    {manga.availableTranslatedLanguages?.length > 0 && (
                      <tr>
                        <td>Languages</td>
                        <td>{manga.availableTranslatedLanguages.join(', ').toUpperCase()}</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Recommendations */}
          {manga.recommendations?.length > 0 && (
            <div className="detail-page__recommendations">
              <h3 className="detail-page__section-title">You Might Also Like</h3>
              <div className="detail-page__recs-grid">
                {manga.recommendations.slice(0, 6).map(rec => (
                  <Link
                    key={rec.id}
                    to={`/manga/${rec.source || 'anilist'}/${rec.alId || rec.id}`}
                    className="rec-card"
                  >
                    <img src={rec.cover} alt={rec.title} onError={e => e.target.style.display = 'none'} />
                    <p>{rec.title}</p>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  )
}
