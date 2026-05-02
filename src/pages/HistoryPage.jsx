import { useState, useMemo, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { useApp } from '../context/AppContext'

const formatDate = (iso) => {
  if (!iso) return ''
  const d = new Date(iso)
  const now = new Date()
  const diff = now - d
  const mins = Math.floor(diff / 60000)
  const hours = Math.floor(diff / 3600000)
  const days = Math.floor(diff / 86400000)
  if (mins < 60) return `${mins}m ago`
  if (hours < 24) return `${hours}h ago`
  if (days < 7) return `${days}d ago`
  return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
}

const groupByDay = (items) => {
  const groups = {}
  items.forEach(item => {
    const d = new Date(item.readAt)
    const key = d.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })
    if (!groups[key]) groups[key] = []
    groups[key].push(item)
  })
  return groups
}

export default function HistoryPage() {
  const { history, removeFromHistory, clearHistory } = useApp()
  const [search, setSearch] = useState('')
  const [groupBy, setGroupBy] = useState('day') // 'day' | 'manga' | 'none'
  const [confirmClear, setConfirmClear] = useState(false)

  const filtered = useMemo(() => {
    if (!search) return history
    const q = search.toLowerCase()
    return history.filter(h =>
      h.title?.toLowerCase().includes(q) ||
      h.chapterNum?.toString().includes(q)
    )
  }, [history, search])

  // Deduplicate by manga for 'manga' group mode
  const uniqueManga = useMemo(() => {
    const seen = new Set()
    return filtered.filter(h => {
      if (seen.has(h.id)) return false
      seen.add(h.id)
      return true
    })
  }, [filtered])

  const dayGroups = useMemo(() => groupByDay(filtered), [filtered])

  const handleClearHistory = useCallback(() => {
    if (confirmClear) { clearHistory(); setConfirmClear(false) }
    else { setConfirmClear(true); setTimeout(() => setConfirmClear(false), 3000) }
  }, [confirmClear, clearHistory])

  if (history.length === 0) {
    return (
      <div className="page history-page">
        <div className="page__header">
          <h1 className="page__title">🕐 Reading History</h1>
          <p className="page__subtitle">Track your manga reading journey</p>
        </div>
        <div className="history-empty">
          <span className="history-empty__icon">📖</span>
          <h2>No reading history yet</h2>
          <p>Start reading manga and your history will appear here automatically.</p>
          <Link to="/" className="btn btn--primary">Discover Manga</Link>
        </div>
      </div>
    )
  }

  return (
    <div className="page history-page">
      <div className="page__header">
        <div>
          <h1 className="page__title">🕐 Reading History</h1>
          <p className="page__subtitle">{history.length} chapter{history.length !== 1 ? 's' : ''} read across {uniqueManga.length} manga</p>
        </div>

        <button
          className={`btn ${confirmClear ? 'btn--danger' : 'btn--ghost'} btn--sm`}
          onClick={handleClearHistory}
        >
          {confirmClear ? '⚠️ Confirm clear all?' : '🗑 Clear History'}
        </button>
      </div>

      {/* Controls */}
      <div className="history-controls">
        <div className="archive-search">
          <span>🔍</span>
          <input
            type="text"
            placeholder="Search history…"
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="archive-search__input"
          />
          {search && <button onClick={() => setSearch('')} className="archive-search__clear">✕</button>}
        </div>

        <div className="chip-group">
          {[['day', '📅 By Day'], ['manga', '📚 By Manga'], ['none', '≡ All']].map(([v, l]) => (
            <button
              key={v}
              className={`chip ${groupBy === v ? 'chip--active' : ''}`}
              onClick={() => setGroupBy(v)}
            >
              {l}
            </button>
          ))}
        </div>
      </div>

      {/* History content */}
      <div className="history-content">
        {filtered.length === 0 ? (
          <div className="history-empty">
            <p>No history matches "{search}".</p>
            <button className="btn btn--ghost" onClick={() => setSearch('')}>Clear search</button>
          </div>
        ) : groupBy === 'manga' ? (
          // Group by manga — show each manga once with latest chapter
          <div className="history-manga-list">
            {uniqueManga.map(item => {
              const allChapters = history.filter(h => h.id === item.id)
              return (
                <div key={`${item.id}-${item.readAt}`} className="history-manga-item">
                  <Link to={`/manga/${item.source || 'mangadex'}/${item.id}`}>
                    <img
                      src={item.cover || '/placeholder.jpg'}
                      alt={item.title}
                      className="history-manga-item__cover"
                      onError={e => { e.target.src = '/placeholder.jpg' }}
                    />
                  </Link>
                  <div className="history-manga-item__info">
                    <Link to={`/manga/${item.source || 'mangadex'}/${item.id}`} className="history-manga-item__title">
                      {item.title}
                    </Link>
                    <p className="history-manga-item__chapters">
                      📖 {allChapters.length} chapter{allChapters.length !== 1 ? 's' : ''} read
                    </p>
                    <p className="history-manga-item__last">
                      Last: Ch. {item.chapterNum} · {formatDate(item.readAt)}
                    </p>
                    {item.progress > 0 && (
                      <div className="history-manga-item__progress">
                        <div className="manga-card__progress-bar">
                          <div className="manga-card__progress-fill" style={{ width: `${item.progress}%` }} />
                        </div>
                        <span>{item.progress}% of last chapter</span>
                      </div>
                    )}
                    <div className="history-manga-item__actions">
                      {item.chapterId && (
                        <Link
                          to={`/reader/${item.id}/${item.chapterId}?source=${item.source || 'mangadex'}`}
                          className="btn btn--primary btn--sm"
                        >
                          ▶ Continue
                        </Link>
                      )}
                      <button
                        className="btn btn--ghost btn--sm"
                        onClick={() => removeFromHistory(item.id)}
                      >
                        🗑 Remove
                      </button>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        ) : groupBy === 'day' ? (
          // Group by day
          Object.entries(dayGroups).map(([day, items]) => (
            <div key={day} className="history-day-group">
              <h3 className="history-day-group__title">{day}</h3>
              <div className="history-chapter-list">
                {items.map((item, i) => (
                  <div key={`${item.id}-${item.readAt}-${i}`} className="history-chapter-item">
                    <Link to={`/manga/${item.source || 'mangadex'}/${item.id}`}>
                      <img
                        src={item.cover || '/placeholder.jpg'}
                        alt={item.title}
                        className="history-chapter-item__cover"
                        onError={e => { e.target.src = '/placeholder.jpg' }}
                      />
                    </Link>
                    <div className="history-chapter-item__info">
                      <Link to={`/manga/${item.source || 'mangadex'}/${item.id}`} className="history-chapter-item__title">
                        {item.title}
                      </Link>
                      <span className="history-chapter-item__ch">
                        {item.chapterNum ? `Chapter ${item.chapterNum}` : 'Chapter read'}
                      </span>
                    </div>
                    <div className="history-chapter-item__right">
                      <span className="history-chapter-item__time">{formatDate(item.readAt)}</span>
                      {item.chapterId && (
                        <Link
                          to={`/reader/${item.id}/${item.chapterId}?source=${item.source || 'mangadex'}`}
                          className="btn btn--ghost btn--xs"
                        >
                          ▶
                        </Link>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))
        ) : (
          // All — flat list
          <div className="history-chapter-list">
            {filtered.map((item, i) => (
              <div key={`${item.id}-${item.readAt}-${i}`} className="history-chapter-item">
                <Link to={`/manga/${item.source || 'mangadex'}/${item.id}`}>
                  <img
                    src={item.cover || '/placeholder.jpg'}
                    alt={item.title}
                    className="history-chapter-item__cover"
                    onError={e => { e.target.src = '/placeholder.jpg' }}
                  />
                </Link>
                <div className="history-chapter-item__info">
                  <Link to={`/manga/${item.source || 'mangadex'}/${item.id}`} className="history-chapter-item__title">
                    {item.title}
                  </Link>
                  <span className="history-chapter-item__ch">
                    {item.chapterNum ? `Chapter ${item.chapterNum}` : 'Chapter read'}
                  </span>
                </div>
                <div className="history-chapter-item__right">
                  <span className="history-chapter-item__time">{formatDate(item.readAt)}</span>
                  {item.chapterId && (
                    <Link
                      to={`/reader/${item.id}/${item.chapterId}?source=${item.source || 'mangadex'}`}
                      className="btn btn--ghost btn--xs"
                    >
                      ▶
                    </Link>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
