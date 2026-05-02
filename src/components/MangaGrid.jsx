import { useState, useCallback, useEffect, useRef } from 'react'
import MangaCard from './MangaCard'
import LoadingSpinner from './LoadingSpinner'

const SORT_OPTIONS = [
  { value: 'default', label: 'Relevance' },
  { value: 'title', label: 'Title A–Z' },
  { value: 'title-desc', label: 'Title Z–A' },
  { value: 'score', label: 'Highest Rated' },
  { value: 'year-desc', label: 'Newest First' },
  { value: 'year-asc', label: 'Oldest First' }
]

const STATUSES = ['All', 'ongoing', 'completed', 'hiatus', 'cancelled']

const sortItems = (items, sort) => {
  const arr = [...items]
  switch (sort) {
    case 'title': return arr.sort((a, b) => (a.title || '').localeCompare(b.title || ''))
    case 'title-desc': return arr.sort((a, b) => (b.title || '').localeCompare(a.title || ''))
    case 'score': return arr.sort((a, b) => (b.score || 0) - (a.score || 0))
    case 'year-desc': return arr.sort((a, b) => (b.year || 0) - (a.year || 0))
    case 'year-asc': return arr.sort((a, b) => (a.year || 0) - (b.year || 0))
    default: return arr
  }
}

// ── Skeleton loader ───────────────────────────────────────────────────────────

const GridSkeleton = ({ count = 12 }) => (
  <div className="manga-grid__grid">
    {Array.from({ length: count }).map((_, i) => (
      <div key={i} className="manga-card manga-card--skeleton">
        <div className="manga-card__cover-wrap skeleton-box" />
        <div className="manga-card__info">
          <div className="skeleton-line" style={{ width: '80%' }} />
          <div className="skeleton-line" style={{ width: '50%', marginTop: 6 }} />
        </div>
      </div>
    ))}
  </div>
)

// ── Empty state ───────────────────────────────────────────────────────────────

const EmptyState = ({ message = 'No manga found', action }) => (
  <div className="manga-grid__empty">
    <span className="manga-grid__empty-icon">📭</span>
    <p className="manga-grid__empty-text">{message}</p>
    {action && (
      <button className="btn btn--primary" onClick={action.onClick}>
        {action.label}
      </button>
    )}
  </div>
)

// ── Main component ────────────────────────────────────────────────────────────

export default function MangaGrid({
  items = [],
  loading = false,
  error = null,
  title,
  subtitle,
  onLoadMore,
  hasMore = false,
  loadingMore = false,
  showFilters = false,
  defaultLayout = 'grid',
  emptyMessage,
  emptyAction,
  skeletonCount = 12
}) {
  const [layout, setLayout] = useState(defaultLayout)
  const [sort, setSort] = useState('default')
  const [statusFilter, setStatusFilter] = useState('All')
  const [showFilterPanel, setShowFilterPanel] = useState(false)
  const loadMoreRef = useRef(null)

  const filtered = items.filter(m =>
    statusFilter === 'All' || m.status === statusFilter
  )
  const sorted = sortItems(filtered, sort)

  // Intersection observer for infinite scroll
  useEffect(() => {
    if (!onLoadMore || !hasMore) return
    const observer = new IntersectionObserver(
      (entries) => { if (entries[0].isIntersecting && !loadingMore) onLoadMore() },
      { rootMargin: '200px' }
    )
    if (loadMoreRef.current) observer.observe(loadMoreRef.current)
    return () => observer.disconnect()
  }, [onLoadMore, hasMore, loadingMore])

  const handleSortChange = useCallback((e) => setSort(e.target.value), [])
  const handleStatusChange = useCallback((status) => setStatusFilter(status), [])

  if (loading && !items.length) return <GridSkeleton count={skeletonCount} />
  if (error) return (
    <div className="manga-grid__error">
      <span>⚠️</span>
      <p>{error}</p>
    </div>
  )

  return (
    <section className="manga-grid">
      {/* Header */}
      {(title || showFilters) && (
        <div className="manga-grid__header">
          <div className="manga-grid__title-wrap">
            {title && <h2 className="manga-grid__title">{title}</h2>}
            {subtitle && <span className="manga-grid__subtitle">{subtitle}</span>}
          </div>

          <div className="manga-grid__controls">
            {/* Layout toggle */}
            <div className="manga-grid__layout-toggle">
              <button
                className={`layout-btn ${layout === 'grid' ? 'active' : ''}`}
                onClick={() => setLayout('grid')}
                title="Grid view"
              >⊞</button>
              <button
                className={`layout-btn ${layout === 'list' ? 'active' : ''}`}
                onClick={() => setLayout('list')}
                title="List view"
              >≡</button>
            </div>

            {/* Sort */}
            {showFilters && (
              <select
                className="manga-grid__sort"
                value={sort}
                onChange={handleSortChange}
              >
                {SORT_OPTIONS.map(o => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            )}

            {/* Filter toggle */}
            {showFilters && (
              <button
                className={`btn btn--ghost btn--sm ${showFilterPanel ? 'btn--active' : ''}`}
                onClick={() => setShowFilterPanel(p => !p)}
              >
                ⚙️ Filters
              </button>
            )}
          </div>
        </div>
      )}

      {/* Filter panel */}
      {showFilters && showFilterPanel && (
        <div className="manga-grid__filter-panel">
          <div className="manga-grid__filter-group">
            <label className="manga-grid__filter-label">Status</label>
            <div className="manga-grid__filter-chips">
              {STATUSES.map(s => (
                <button
                  key={s}
                  className={`chip ${statusFilter === s ? 'chip--active' : ''}`}
                  onClick={() => handleStatusChange(s)}
                >
                  {s === 'All' ? 'All' : s.charAt(0).toUpperCase() + s.slice(1)}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Count info */}
      {items.length > 0 && (
        <div className="manga-grid__count">
          Showing {sorted.length} {filtered.length !== items.length ? `of ${items.length}` : ''} titles
        </div>
      )}

      {/* Grid/List */}
      {sorted.length === 0 ? (
        <EmptyState message={emptyMessage} action={emptyAction} />
      ) : layout === 'grid' ? (
        <div className="manga-grid__grid">
          {sorted.map(manga => (
            <MangaCard key={manga.uniqueKey || manga.id} manga={manga} variant="grid" />
          ))}
        </div>
      ) : (
        <div className="manga-grid__list">
          {sorted.map(manga => (
            <MangaCard key={manga.uniqueKey || manga.id} manga={manga} variant="list" />
          ))}
        </div>
      )}

      {/* Load more / infinite scroll trigger */}
      {(hasMore || loadingMore) && (
        <div ref={loadMoreRef} className="manga-grid__load-more">
          {loadingMore ? (
            <LoadingSpinner size="sm" message="Loading more…" />
          ) : (
            onLoadMore && (
              <button className="btn btn--ghost" onClick={onLoadMore}>
                Load More
              </button>
            )
          )}
        </div>
      )}

      {/* Loading overlay for filter/sort changes */}
      {loading && items.length > 0 && (
        <div className="manga-grid__refresh-overlay">
          <LoadingSpinner size="sm" />
        </div>
      )}
    </section>
  )
}
