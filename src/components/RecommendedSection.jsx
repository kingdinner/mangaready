import { useState, useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import MangaCard from './MangaCard'
import { useApp } from '../context/AppContext'
import api from '../services/api'

const SKELETON_COUNT = 6

// ── Skeleton card placeholder ─────────────────────────────────────────────────
const SkeletonCard = () => (
  <div className="rec-section__item">
    <div className="rec-skeleton" />
  </div>
)

// ── Main component ────────────────────────────────────────────────────────────
export default function RecommendedSection() {
  const { history } = useApp()
  const [recs, setRecs] = useState([])
  const [loading, setLoading] = useState(false)
  const [basedOn, setBasedOn] = useState([])
  const rowRef = useRef(null)
  const prevHistoryLen = useRef(0)

  useEffect(() => {
    if (!history.length) return
    // Only re-fetch when history actually grows (new manga read)
    const unique = getUniqueHistory(history)
    if (unique.length === prevHistoryLen.current && recs.length) return
    prevHistoryLen.current = unique.length

    setBasedOn(unique.slice(0, 3).map(h => h.title).filter(Boolean))
    setLoading(true)

    api.getPersonalizedRecommendations(history)
      .then(data => { setRecs(data); setLoading(false) })
      .catch(() => setLoading(false))
  }, [history]) // eslint-disable-line react-hooks/exhaustive-deps

  const scrollRow = (dir) => {
    if (!rowRef.current) return
    rowRef.current.scrollBy({ left: dir * 320, behavior: 'smooth' })
  }

  // Empty state — user hasn't read anything yet
  if (!history.length) {
    return (
      <div className="rec-section rec-section--empty">
        <h2 className="rec-section__title">For You ✨</h2>
        <div className="rec-empty-state">
          <span className="rec-empty-state__icon">📚</span>
          <p>Read some manga to unlock personalized recommendations</p>
          <Link to="/browse" className="btn btn--primary btn--sm">Explore Manga</Link>
        </div>
      </div>
    )
  }

  if (!loading && !recs.length) return null

  return (
    <div className="rec-section">
      <div className="rec-section__header">
        <div className="rec-section__title-wrap">
          <h2 className="rec-section__title">For You ✨</h2>
          {basedOn.length > 0 && (
            <p className="rec-section__subtitle">
              Based on: <span>{basedOn.join(' · ')}</span>
            </p>
          )}
        </div>
        <div className="rec-section__nav">
          <button className="rec-nav-btn" onClick={() => scrollRow(-1)} aria-label="Scroll left">‹</button>
          <button className="rec-nav-btn" onClick={() => scrollRow(1)} aria-label="Scroll right">›</button>
        </div>
      </div>

      <div className="rec-section__row" ref={rowRef}>
        {loading
          ? Array.from({ length: SKELETON_COUNT }, (_, i) => <SkeletonCard key={i} />)
          : recs.map(manga => (
              <div key={manga.uniqueKey || manga.id} className="rec-section__item">
                <MangaCard manga={manga} variant="grid" showProgress={false} />
              </div>
            ))
        }
      </div>
    </div>
  )
}

// ── Helpers ───────────────────────────────────────────────────────────────────
function getUniqueHistory(history) {
  const seen = new Set()
  const unique = []
  for (const h of history) {
    if (!seen.has(h.id)) { seen.add(h.id); unique.push(h) }
  }
  return unique
}
