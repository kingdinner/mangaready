import { useState, useEffect, useCallback, useRef } from 'react'
import { useSearchParams, useNavigate } from 'react-router-dom'
import MangaGrid from '../components/MangaGrid'
import { useApp } from '../context/AppContext'
import api from '../services/api'

const CONTENT_RATINGS = ['safe', 'suggestive']
const STATUSES = ['ongoing', 'completed', 'hiatus', 'cancelled']
const DEMO_TAGS = [
  'Action', 'Adventure', 'Comedy', 'Drama', 'Fantasy', 'Horror',
  'Isekai', 'Mecha', 'Mystery', 'Psychological', 'Romance', 'Sci-Fi',
  'Seinen', 'Shounen', 'Slice of Life', 'Sports', 'Supernatural', 'Thriller'
]

export default function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const navigate = useNavigate()
  const { addSearch, searchHistory } = useApp()

  const initialQuery = searchParams.get('q') || ''
  const [inputValue, setInputValue] = useState(initialQuery)
  const [results, setResults] = useState({ data: [], total: 0, offset: 0 })
  const [loading, setLoading] = useState(false)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState(null)
  const [page, setPage] = useState(1)

  // Filters
  const [showFilters, setShowFilters] = useState(false)
  const [statusFilter, setStatusFilter] = useState([])
  const [ratingFilter, setRatingFilter] = useState(['safe', 'suggestive'])
  const [selectedTags, setSelectedTags] = useState([])

  const searchAbortRef = useRef(null)

  const doSearch = useCallback(async (query, pg = 1, append = false) => {
    if (searchAbortRef.current) searchAbortRef.current.abort()
    const controller = new AbortController()
    searchAbortRef.current = controller

    if (!append) setLoading(true)
    else setLoadingMore(true)
    setError(null)

    try {
      const res = await api.search(query, {
        status: statusFilter.length ? statusFilter : undefined,
        contentRating: ratingFilter
      }, pg)

      if (!controller.signal.aborted) {
        if (append) {
          setResults(prev => ({
            ...res,
            data: [...prev.data, ...res.data]
          }))
        } else {
          setResults(res)
        }
      }
    } catch (err) {
      if (!controller.signal.aborted) {
        setError(err.message || 'Search failed. Please try again.')
      }
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false)
        setLoadingMore(false)
      }
    }
  }, [statusFilter, ratingFilter])

  // Trigger search when URL query changes
  useEffect(() => {
    const q = searchParams.get('q') || ''
    setInputValue(q)
    setPage(1)
    doSearch(q, 1, false)
    if (q) addSearch(q)
  }, [searchParams.get('q'), statusFilter, ratingFilter])

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!inputValue.trim()) return
    setSearchParams({ q: inputValue.trim() })
  }

  const handleLoadMore = useCallback(() => {
    const nextPage = page + 1
    setPage(nextPage)
    doSearch(searchParams.get('q') || '', nextPage, true)
  }, [page, searchParams, doSearch])

  const toggleStatus = (s) =>
    setStatusFilter(prev => prev.includes(s) ? prev.filter(x => x !== s) : [...prev, s])

  const toggleRating = (r) =>
    setRatingFilter(prev => prev.includes(r) ? prev.filter(x => x !== r) : [...prev, r])

  const clearFilters = () => {
    setStatusFilter([])
    setRatingFilter(['safe', 'suggestive'])
    setSelectedTags([])
  }

  const hasFilters = statusFilter.length > 0 || ratingFilter.length !== 2 || selectedTags.length > 0
  const query = searchParams.get('q') || ''
  const hasMore = results.data.length < results.total

  return (
    <div className="page search-page">
      <div className="search-page__hero">
        <h1 className="search-page__heading">Search Manga</h1>
        <p className="search-page__sub">Browse thousands of manga from MangaDex, AniList & more</p>

        <form className="search-page__form" onSubmit={handleSubmit}>
          <div className="search-page__input-wrap">
            <span className="search-page__icon">🔍</span>
            <input
              type="text"
              placeholder="Search by title, author, genre…"
              value={inputValue}
              onChange={e => setInputValue(e.target.value)}
              className="search-page__input"
              autoFocus={!query}
            />
            {inputValue && (
              <button type="button" className="search-page__clear" onClick={() => { setInputValue(''); setSearchParams({}) }}>
                ✕
              </button>
            )}
          </div>
          <button type="submit" className="btn btn--primary btn--lg">Search</button>
        </form>

        {/* Recent searches */}
        {!query && searchHistory.length > 0 && (
          <div className="search-page__recent">
            <span className="search-page__recent-label">Recent:</span>
            {searchHistory.slice(0, 6).map((s, i) => (
              <button
                key={i}
                className="chip chip--clickable"
                onClick={() => setSearchParams({ q: s })}
              >
                🕐 {s}
              </button>
            ))}
          </div>
        )}

        {/* Popular tags */}
        {!query && (
          <div className="search-page__tags">
            <span className="search-page__tags-label">Browse genres:</span>
            <div className="search-page__tags-list">
              {DEMO_TAGS.map(tag => (
                <button
                  key={tag}
                  className="tag tag--clickable"
                  onClick={() => setSearchParams({ q: tag })}
                >
                  {tag}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Filter panel */}
      <div className="search-page__controls">
        <div className="search-page__results-info">
          {query && !loading && (
            <span>
              {results.total > 0
                ? `Found ${results.total.toLocaleString()} result${results.total !== 1 ? 's' : ''} for "${query}"`
                : `No results for "${query}"`
              }
            </span>
          )}
        </div>

        <button
          className={`btn btn--ghost btn--sm ${showFilters ? 'btn--active' : ''} ${hasFilters ? 'btn--has-badge' : ''}`}
          onClick={() => setShowFilters(p => !p)}
        >
          ⚙️ Filters {hasFilters && <span className="btn__badge">{statusFilter.length + (ratingFilter.length < 2 ? 1 : 0)}</span>}
        </button>
      </div>

      {showFilters && (
        <div className="search-page__filters">
          <div className="search-page__filter-row">
            <div className="search-page__filter-group">
              <label>Status</label>
              <div className="chip-group">
                {STATUSES.map(s => (
                  <button
                    key={s}
                    className={`chip ${statusFilter.includes(s) ? 'chip--active' : ''}`}
                    onClick={() => toggleStatus(s)}
                  >
                    {s.charAt(0).toUpperCase() + s.slice(1)}
                  </button>
                ))}
              </div>
            </div>

            <div className="search-page__filter-group">
              <label>Content Rating</label>
              <div className="chip-group">
                {CONTENT_RATINGS.map(r => (
                  <button
                    key={r}
                    className={`chip ${ratingFilter.includes(r) ? 'chip--active' : ''}`}
                    onClick={() => toggleRating(r)}
                  >
                    {r.charAt(0).toUpperCase() + r.slice(1)}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {hasFilters && (
            <button className="btn btn--ghost btn--sm" onClick={clearFilters}>
              ✕ Clear all filters
            </button>
          )}
        </div>
      )}

      {/* Results */}
      <MangaGrid
        items={results.data}
        loading={loading}
        error={error}
        showFilters
        onLoadMore={hasMore ? handleLoadMore : undefined}
        hasMore={hasMore}
        loadingMore={loadingMore}
        emptyMessage={query ? `No results found for "${query}". Try different keywords.` : 'Enter a search term to find manga.'}
        emptyAction={query ? {
          label: 'Clear Search',
          onClick: () => { setInputValue(''); setSearchParams({}) }
        } : undefined}
        skeletonCount={20}
      />
    </div>
  )
}
