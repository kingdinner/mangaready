import { useState, useMemo, useCallback } from 'react'
import { Link } from 'react-router-dom'
import MangaCard from '../components/MangaCard'
import { useApp } from '../context/AppContext'

const STATUS_OPTIONS = ['All', 'ongoing', 'completed', 'hiatus', 'cancelled', 'unknown']
const SORT_OPTIONS = [
  { value: 'added-desc', label: 'Recently Added' },
  { value: 'added-asc', label: 'Oldest Added' },
  { value: 'title', label: 'Title A–Z' },
  { value: 'title-desc', label: 'Title Z–A' }
]

const sortArchive = (items, sort) => {
  const arr = [...items]
  switch (sort) {
    case 'added-asc': return arr.sort((a, b) => new Date(a.addedAt) - new Date(b.addedAt))
    case 'title': return arr.sort((a, b) => (a.title || '').localeCompare(b.title || ''))
    case 'title-desc': return arr.sort((a, b) => (b.title || '').localeCompare(a.title || ''))
    default: return arr.sort((a, b) => new Date(b.addedAt) - new Date(a.addedAt))
  }
}

const formatDate = (iso) => iso ? new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : ''

export default function ArchivePage() {
  const { archive, removeFromArchive, clearArchive, getLastRead, updateArchiveStatus } = useApp()
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [sort, setSort] = useState('added-desc')
  const [layout, setLayout] = useState('grid')
  const [confirmClear, setConfirmClear] = useState(false)

  const filtered = useMemo(() => {
    let items = archive
    if (statusFilter !== 'All') items = items.filter(m => m.status === statusFilter)
    if (search) {
      const q = search.toLowerCase()
      items = items.filter(m =>
        m.title?.toLowerCase().includes(q) ||
        m.author?.toLowerCase().includes(q)
      )
    }
    return sortArchive(items, sort)
  }, [archive, statusFilter, search, sort])

  const handleClearAll = useCallback(() => {
    if (confirmClear) {
      clearArchive?.() || archive.forEach(m => removeFromArchive(m.id))
      setConfirmClear(false)
    } else {
      setConfirmClear(true)
      setTimeout(() => setConfirmClear(false), 3000)
    }
  }, [confirmClear, clearArchive, removeFromArchive, archive])

  // Stats
  const stats = useMemo(() => ({
    total: archive.length,
    ongoing: archive.filter(m => m.status === 'ongoing').length,
    completed: archive.filter(m => m.status === 'completed').length,
    reading: archive.filter(m => getLastRead(m.id)).length
  }), [archive, getLastRead])

  if (archive.length === 0) {
    return (
      <div className="page archive-page">
        <div className="page__header">
          <h1 className="page__title">📚 Archive</h1>
          <p className="page__subtitle">Your saved manga collection</p>
        </div>
        <div className="archive-empty">
          <span className="archive-empty__icon">🗂️</span>
          <h2>Your archive is empty</h2>
          <p>Start saving manga to your archive by clicking the bookmark button on any manga card.</p>
          <Link to="/browse" className="btn btn--primary">Browse Manga</Link>
        </div>
      </div>
    )
  }

  return (
    <div className="page archive-page">
      <div className="page__header">
        <div>
          <h1 className="page__title">📚 Archive</h1>
          <p className="page__subtitle">{archive.length} manga saved</p>
        </div>

        {archive.length > 0 && (
          <button
            className={`btn ${confirmClear ? 'btn--danger' : 'btn--ghost'} btn--sm`}
            onClick={handleClearAll}
          >
            {confirmClear ? '⚠️ Click to confirm clear all' : '🗑 Clear All'}
          </button>
        )}
      </div>

      {/* Stats cards */}
      <div className="archive-stats">
        <div className="archive-stat-card">
          <span className="archive-stat-card__num">{stats.total}</span>
          <span className="archive-stat-card__label">Total Saved</span>
        </div>
        <div className="archive-stat-card">
          <span className="archive-stat-card__num" style={{ color: '#22c55e' }}>{stats.ongoing}</span>
          <span className="archive-stat-card__label">Ongoing</span>
        </div>
        <div className="archive-stat-card">
          <span className="archive-stat-card__num" style={{ color: '#3b82f6' }}>{stats.completed}</span>
          <span className="archive-stat-card__label">Completed</span>
        </div>
        <div className="archive-stat-card">
          <span className="archive-stat-card__num" style={{ color: '#f59e0b' }}>{stats.reading}</span>
          <span className="archive-stat-card__label">Started Reading</span>
        </div>
      </div>

      {/* Controls */}
      <div className="archive-controls">
        <div className="archive-search">
          <span>🔍</span>
          <input
            type="text"
            placeholder="Search archive…"
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="archive-search__input"
          />
          {search && <button onClick={() => setSearch('')} className="archive-search__clear">✕</button>}
        </div>

        <div className="archive-controls__right">
          <select
            value={sort}
            onChange={e => setSort(e.target.value)}
            className="archive-sort"
          >
            {SORT_OPTIONS.map(o => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>

          <div className="layout-toggle">
            <button className={`layout-btn ${layout === 'grid' ? 'active' : ''}`} onClick={() => setLayout('grid')}>⊞</button>
            <button className={`layout-btn ${layout === 'list' ? 'active' : ''}`} onClick={() => setLayout('list')}>≡</button>
          </div>
        </div>
      </div>

      {/* Status filter chips */}
      <div className="archive-status-filter">
        {STATUS_OPTIONS.map(s => (
          <button
            key={s}
            className={`chip ${statusFilter === s ? 'chip--active' : ''}`}
            onClick={() => setStatusFilter(s)}
          >
            {s === 'All' ? `All (${archive.length})` : `${s.charAt(0).toUpperCase() + s.slice(1)} (${archive.filter(m => m.status === s).length})`}
          </button>
        ))}
      </div>

      {/* Results count */}
      {filtered.length !== archive.length && (
        <p className="archive-count">Showing {filtered.length} of {archive.length}</p>
      )}

      {/* Grid/List */}
      {filtered.length === 0 ? (
        <div className="archive-empty">
          <span className="archive-empty__icon">🔍</span>
          <p>No manga matches your filters.</p>
          <button className="btn btn--ghost" onClick={() => { setSearch(''); setStatusFilter('All') }}>Clear Filters</button>
        </div>
      ) : layout === 'grid' ? (
        <div className="manga-grid__grid">
          {filtered.map(manga => (
            <div key={manga.id} className="archive-card-wrap">
              <MangaCard
                manga={{
                  ...manga,
                  uniqueKey: `archive-${manga.id}`,
                  tags: [],
                  description: ''
                }}
                variant="grid"
              />
              <div className="archive-card-meta">
                <span className="archive-card-added">Added {formatDate(manga.addedAt)}</span>
                <button
                  className="archive-card-remove"
                  onClick={() => removeFromArchive(manga.id)}
                  title="Remove from archive"
                >
                  ✕
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="archive-list">
          {filtered.map(manga => (
            <div key={manga.id} className="archive-list-item">
              <Link to={`/manga/${manga.source || 'mangadex'}/${manga.id}`} className="archive-list-item__link">
                <img
                  src={manga.cover || '/placeholder.jpg'}
                  alt={manga.title}
                  className="archive-list-item__cover"
                  onError={e => { e.target.src = '/placeholder.jpg' }}
                />
                <div className="archive-list-item__info">
                  <h3 className="archive-list-item__title">{manga.title}</h3>
                  {manga.author && <p className="archive-list-item__author">{manga.author}</p>}
                  <div className="archive-list-item__meta">
                    <span className="archive-list-item__status">{manga.status}</span>
                    {manga.year && <span>{manga.year}</span>}
                    <span className="archive-list-item__added">Added {formatDate(manga.addedAt)}</span>
                  </div>
                  {getLastRead(manga.id) && (
                    <p className="archive-list-item__progress">
                      📖 Last read: Ch. {getLastRead(manga.id).chapterNum}
                    </p>
                  )}
                </div>
              </Link>
              <button
                className="archive-list-item__remove"
                onClick={() => removeFromArchive(manga.id)}
                title="Remove from archive"
              >
                🗑
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
