import { useState, useEffect, useCallback } from 'react'
import { useSearchParams } from 'react-router-dom'
import MangaGrid from '../components/MangaGrid'
import api from '../services/api'

const SORT_MODES = [
  { value: 'popular', label: '🔥 Popular' },
  { value: 'latest', label: '🕐 Latest' },
  { value: 'trending', label: '📈 Trending' },
  { value: 'top-rated', label: '⭐ Top Rated' }
]

const GENRES = [
  'Action', 'Adventure', 'Comedy', 'Drama', 'Fantasy', 'Horror',
  'Isekai', 'Mystery', 'Psychological', 'Romance', 'Sci-Fi',
  'Seinen', 'Shoujo', 'Shounen', 'Slice of Life', 'Sports', 'Supernatural', 'Thriller'
]

export default function BrowsePage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState(null)
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(true)
  const [total, setTotal] = useState(0)

  const sort = searchParams.get('sort') || 'popular'
  const genre = searchParams.get('genre') || ''

  const fetchData = useCallback(async (pg = 1, append = false) => {
    if (!append) setLoading(true)
    else setLoadingMore(true)
    setError(null)

    try {
      let res

      if (genre) {
        // Genre browse — AniList
        res = await api.browseGenre(genre, pg)
        res.data = (res.data || []).filter(Boolean)
      } else if (sort === 'top-rated') {
        res = await api.getTopRated(pg)
        res.data = (res.data || []).filter(Boolean)
      } else if (sort === 'trending') {
        const { getTrendingManga } = await import('../services/anilist')
        const raw = await getTrendingManga(pg, 20)
        res = {
          data: (raw.data || []).filter(Boolean).map(m => ({ ...m, uniqueKey: `al-${m.alId}` })),
          total: raw.pageInfo?.total || 0
        }
      } else if (sort === 'latest') {
        res = await api.getLatestUpdates(20, (pg - 1) * 20)
        res.data = (res.data || []).filter(Boolean)
      } else {
        // popular — MangaDex
        res = await api.getPopular(pg)
        res.data = (res.data || []).filter(Boolean)
      }

      const newItems = res.data || []
      setTotal(res.total || res.pageInfo?.total || newItems.length)
      setHasMore(newItems.length >= 18 && pg < 10)

      if (append) setItems(prev => [...prev, ...newItems])
      else setItems(newItems)
    } catch (err) {
      setError(err.message || 'Failed to load manga.')
    } finally {
      setLoading(false)
      setLoadingMore(false)
    }
  }, [sort, genre])

  useEffect(() => {
    setPage(1)
    setItems([])
    fetchData(1, false)
  }, [sort, genre])

  const handleLoadMore = useCallback(() => {
    const next = page + 1
    setPage(next)
    fetchData(next, true)
  }, [page, fetchData])

  const updateParam = (key, value) => {
    const params = Object.fromEntries(searchParams)
    if (value) params[key] = value
    else delete params[key]
    setSearchParams(params)
  }

  const pageTitle = genre
    ? `${genre} Manga`
    : sort === 'top-rated' ? 'Top Rated'
    : sort === 'trending' ? 'Trending Now'
    : sort === 'latest' ? 'Latest Updates'
    : 'Popular Manga'

  return (
    <div className="page browse-page">
      <div className="page__header">
        <h1 className="page__title">🗂 Browse Manga</h1>
        <p className="page__subtitle">
          {total > 0 ? `${total.toLocaleString()}+ titles available` : 'Explore thousands of manga'}
        </p>
      </div>

      {/* Sort chips */}
      <div className="browse-sort">
        {SORT_MODES.map(m => (
          <button
            key={m.value}
            className={`chip ${sort === m.value && !genre ? 'chip--active' : ''}`}
            onClick={() => { updateParam('sort', m.value); updateParam('genre', '') }}
          >
            {m.label}
          </button>
        ))}
      </div>

      {/* Genre filter */}
      <div className="browse-genres">
        <span className="browse-genres__label">Genre:</span>
        <button
          className={`chip ${!genre ? 'chip--active' : ''}`}
          onClick={() => updateParam('genre', '')}
        >All</button>
        {GENRES.map(g => (
          <button
            key={g}
            className={`chip ${genre === g ? 'chip--active' : ''}`}
            onClick={() => { updateParam('genre', g); updateParam('sort', '') }}
          >
            {g}
          </button>
        ))}
      </div>

      <MangaGrid
        title={pageTitle}
        items={items}
        loading={loading}
        error={error}
        showFilters
        onLoadMore={hasMore ? handleLoadMore : undefined}
        hasMore={hasMore}
        loadingMore={loadingMore}
        skeletonCount={20}
        emptyMessage="No manga found for this filter combination."
      />
    </div>
  )
}
