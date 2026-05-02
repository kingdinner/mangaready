import { useState, useEffect } from 'react'
import HeroSection from '../components/HeroSection'
import MangaGrid from '../components/MangaGrid'
import RecommendedSection from '../components/RecommendedSection'
import { useApp } from '../context/AppContext'
import api from '../services/api'

export default function HomePage() {
  const { history, archive } = useApp()
  const [feed, setFeed] = useState({ trendingMangaDex: [], trendingAniList: [], popularJikan: [] })
  const [latest, setLatest] = useState({ data: [], total: 0, offset: 0 })
  const [loadingFeed, setLoadingFeed] = useState(true)
  const [loadingLatest, setLoadingLatest] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [errorFeed, setErrorFeed] = useState(null)
  const [errorLatest, setErrorLatest] = useState(null)

  useEffect(() => {
    let cancelled = false
    setLoadingFeed(true)
    api.getHomeFeed()
      .then(data => { if (!cancelled) { setFeed(data); setLoadingFeed(false) } })
      .catch(err => { if (!cancelled) { setErrorFeed(err.message); setLoadingFeed(false) } })

    api.getLatestUpdates(24, 0)
      .then(data => { if (!cancelled) { setLatest(data); setLoadingLatest(false) } })
      .catch(err => { if (!cancelled) { setErrorLatest(err.message); setLoadingLatest(false) } })

    return () => { cancelled = true }
  }, [])

  const loadMoreLatest = async () => {
    if (loadingMore) return
    setLoadingMore(true)
    try {
      const nextOffset = latest.offset + 24
      const res = await api.getLatestUpdates(24, nextOffset)
      setLatest(prev => ({
        ...res,
        data: [...prev.data, ...res.data],
        offset: nextOffset
      }))
    } catch {}
    finally { setLoadingMore(false) }
  }

  // Featured items = first 8 trending from MangaDex
  const featuredItems = feed.trendingMangaDex.slice(0, 8)
  const hasMoreLatest = latest.data.length < latest.total

  return (
    <div className="page home-page">
      <HeroSection
        featuredItems={featuredItems}
        trendingMDex={feed.trendingMangaDex}
        trendingAL={feed.trendingAniList}
        popularJikan={feed.popularJikan}
        history={history}
        archive={archive}
        loading={loadingFeed}
      />

      {errorFeed && (
        <div className="alert alert--warn">
          ⚠️ Some featured content failed to load. Showing available data.
        </div>
      )}

      <div className="page__section">
        <RecommendedSection />
      </div>

      <div className="page__section">
        <MangaGrid
          title="Latest Updates"
          subtitle="Freshly uploaded chapters"
          items={latest.data}
          loading={loadingLatest}
          error={errorLatest}
          onLoadMore={loadMoreLatest}
          hasMore={hasMoreLatest}
          loadingMore={loadingMore}
          showFilters
          skeletonCount={24}
          emptyMessage="No manga found. Check your connection."
        />
      </div>
    </div>
  )
}
