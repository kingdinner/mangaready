import { useState, useEffect, useRef, useCallback, memo } from 'react'
import { Link } from 'react-router-dom'
import MangaCard from './MangaCard'
import LoadingSpinner from './LoadingSpinner'

// ── Featured Carousel ─────────────────────────────────────────────────────────

const FeaturedCarousel = memo(({ items = [] }) => {
  const [current, setCurrent] = useState(0)
  const [transitioning, setTransitioning] = useState(false)
  const timerRef = useRef(null)

  const go = useCallback((idx) => {
    if (transitioning) return
    setTransitioning(true)
    setTimeout(() => {
      setCurrent(idx)
      setTransitioning(false)
    }, 300)
  }, [transitioning])

  const prev = useCallback(() => go((current - 1 + items.length) % items.length), [current, items.length, go])
  const next = useCallback(() => go((current + 1) % items.length), [current, items.length, go])

  // Auto-advance
  useEffect(() => {
    if (items.length <= 1) return
    timerRef.current = setInterval(next, 6000)
    return () => clearInterval(timerRef.current)
  }, [next, items.length])

  const pauseAuto = () => clearInterval(timerRef.current)
  const resumeAuto = () => { timerRef.current = setInterval(next, 6000) }

  if (!items.length) return null

  const active = items[current]

  return (
    <div
      className="hero-carousel"
      onMouseEnter={pauseAuto}
      onMouseLeave={resumeAuto}
    >
      {/* Background */}
      <div
        className={`hero-carousel__bg ${transitioning ? 'fading' : ''}`}
        style={{ backgroundImage: `url(${active.cover})` }}
      />
      <div className="hero-carousel__gradient" />

      {/* Content */}
      <div className={`hero-carousel__content ${transitioning ? 'fading' : ''}`}>
        <div className="hero-carousel__inner">
          <div className="hero-carousel__meta">
            {active.year && <span className="hero-carousel__year">{active.year}</span>}
          </div>

          <h1 className="hero-carousel__title">{active.title}</h1>

          {active.author && (
            <p className="hero-carousel__author">by {active.author}</p>
          )}

          <p className="hero-carousel__desc">
            {(active.description || '').slice(0, 240)}
            {(active.description || '').length > 240 ? '…' : ''}
          </p>

          <div className="hero-carousel__tags">
            {(active.tags || active.genres || []).slice(0, 4).map((t, i) => (
              <span key={t.id || i} className="tag">{t.name}</span>
            ))}
          </div>

          <div className="hero-carousel__actions">
            <Link
              to={`/manga/${active.source}/${active.id}`}
              className="btn btn--primary btn--lg"
            >
              📖 Start Reading
            </Link>
            <Link
              to={`/manga/${active.source}/${active.id}`}
              className="btn btn--glass btn--lg"
            >
              ℹ️ More Info
            </Link>
          </div>
        </div>

        {/* Cover image */}
        <div className="hero-carousel__cover-wrap">
          <img
            src={active.cover}
            alt={active.title}
            className="hero-carousel__cover"
            onError={(e) => { e.target.style.display = 'none' }}
          />
        </div>
      </div>

      {/* Navigation arrows */}
      {items.length > 1 && (
        <>
          <button className="hero-carousel__arrow hero-carousel__arrow--left" onClick={prev}>‹</button>
          <button className="hero-carousel__arrow hero-carousel__arrow--right" onClick={next}>›</button>

          {/* Dots */}
          <div className="hero-carousel__dots">
            {items.map((_, i) => (
              <button
                key={i}
                className={`hero-carousel__dot ${i === current ? 'active' : ''}`}
                onClick={() => go(i)}
              />
            ))}
          </div>
        </>
      )}
    </div>
  )
})

FeaturedCarousel.displayName = 'FeaturedCarousel'

// ── Horizontal Scroll Row ─────────────────────────────────────────────────────

export const HScrollRow = memo(({ title, items = [], seeAllLink, loading = false }) => {
  const rowRef = useRef(null)

  const scrollLeft = () => rowRef.current?.scrollBy({ left: -300, behavior: 'smooth' })
  const scrollRight = () => rowRef.current?.scrollBy({ left: 300, behavior: 'smooth' })

  return (
    <section className="hscroll-row">
      <div className="hscroll-row__header">
        <div className="hscroll-row__title-wrap">
          <h2 className="hscroll-row__title">{title}</h2>
        </div>
        <div className="hscroll-row__header-actions">
          <button className="hscroll-row__arrow" onClick={scrollLeft}>‹</button>
          <button className="hscroll-row__arrow" onClick={scrollRight}>›</button>
          {seeAllLink && (
            <Link to={seeAllLink} className="btn btn--ghost btn--sm">See All →</Link>
          )}
        </div>
      </div>

      {loading ? (
        <div className="hscroll-row__loading">
          <LoadingSpinner size="sm" />
        </div>
      ) : (
        <div className="hscroll-row__track" ref={rowRef}>
          {items.map(manga => (
            <div key={manga.uniqueKey || manga.id} className="hscroll-row__item">
              <MangaCard manga={manga} variant="grid" />
            </div>
          ))}
        </div>
      )}
    </section>
  )
})

HScrollRow.displayName = 'HScrollRow'

// ── Stats Bar ─────────────────────────────────────────────────────────────────

const StatsBar = memo(({ history = [], archive = [] }) => {
  const stats = [
    { icon: '📚', label: 'Archived', value: archive.length },
    { icon: '✅', label: 'Titles Read', value: [...new Set(history.map(h => h.id))].length },
    { icon: '📖', label: 'Chapters Read', value: history.length },
    { icon: '🕐', label: 'Last Read', value: history[0]?.title ? history[0].title.slice(0, 20) + (history[0].title.length > 20 ? '…' : '') : '—' }
  ]

  return (
    <div className="stats-bar">
      {stats.map((s, i) => (
        <div key={i} className="stats-bar__item">
          <span className="stats-bar__icon">{s.icon}</span>
          <div className="stats-bar__text">
            <span className="stats-bar__value">{s.value}</span>
            <span className="stats-bar__label">{s.label}</span>
          </div>
        </div>
      ))}
    </div>
  )
})

StatsBar.displayName = 'StatsBar'

// ── Main HeroSection ──────────────────────────────────────────────────────────

export default function HeroSection({
  featuredItems = [],
  trendingMDex = [],
  trendingAL = [],
  popularJikan = [],
  history = [],
  archive = [],
  loading = false
}) {
  return (
    <div className="hero-section">
      {/* Main carousel */}
      {loading && !featuredItems.length ? (
        <div className="hero-carousel hero-carousel--loading">
          <LoadingSpinner size="lg" message="Loading featured manga…" />
        </div>
      ) : (
        <FeaturedCarousel items={featuredItems.slice(0, 8)} />
      )}

      {/* Personal stats if user has history */}
      {(history.length > 0 || archive.length > 0) && (
        <div className="hero-section__stats">
          <StatsBar history={history} archive={archive} />
        </div>
      )}

      {/* Continue reading — if history exists */}
      {history.length > 0 && (
        <HScrollRow
          title="Continue Reading"
          items={[...new Map(history.map(h => [h.id, {
            id: h.id, title: h.title, cover: h.cover,
            source: h.source || 'mangadex', status: 'ongoing',
            uniqueKey: `hist-${h.id}`, description: '',
            tags: [], progress: h.progress
          }])).values()].slice(0, 12)}
          seeAllLink="/history"
          source="📌 Your Library"
        />
      )}

      {/* Trending */}
      <HScrollRow
        title="Trending Now"
        items={trendingMDex}
        seeAllLink="/browse?sort=trending"
        loading={loading && !trendingMDex.length}
      />

      {/* Popular */}
      {trendingAL.length > 0 && (
        <HScrollRow
          title="Popular This Season"
          items={trendingAL}
          seeAllLink="/browse?sort=popular"
        />
      )}

      {/* Top Rated */}
      {popularJikan.length > 0 && (
        <HScrollRow
          title="Top Rated"
          items={popularJikan}
          seeAllLink="/browse?sort=top-rated"
        />
      )}
    </div>
  )
}
