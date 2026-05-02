import { useState, useMemo, useCallback, memo } from 'react'
import { Link } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import LoadingSpinner from './LoadingSpinner'

const formatDate = (isoString) => {
  if (!isoString) return ''
  const d = new Date(isoString)
  const now = new Date()
  const diff = now - d
  const mins = Math.floor(diff / 60000)
  const hours = Math.floor(diff / 3600000)
  const days = Math.floor(diff / 86400000)
  if (mins < 60) return `${mins}m ago`
  if (hours < 24) return `${hours}h ago`
  if (days < 30) return `${days}d ago`
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
}

const groupByVolume = (chapters) => {
  const groups = {}
  chapters.forEach(ch => {
    const vol = ch.volume || 'No Volume'
    if (!groups[vol]) groups[vol] = []
    groups[vol].push(ch)
  })
  return groups
}

// ── Volume group ──────────────────────────────────────────────────────────────

const VolumeGroup = memo(({ volume, chapters, mangaId, source, readChapters, onChapterClick }) => {
  const [open, setOpen] = useState(true)

  return (
    <div className="chapter-list__volume">
      <button
        className="chapter-list__volume-header"
        onClick={() => setOpen(p => !p)}
      >
        <span className="chapter-list__volume-label">
          {volume === 'No Volume' ? '📂 Unvolume' : `📕 Volume ${volume}`}
        </span>
        <span className="chapter-list__volume-count">{chapters.length} ch.</span>
        <span className={`chapter-list__volume-arrow ${open ? 'open' : ''}`}>▾</span>
      </button>

      {open && (
        <div className="chapter-list__volume-body">
          {chapters.map(ch => (
            <ChapterRow
              key={ch.id}
              chapter={ch}
              mangaId={mangaId}
              source={source}
              isRead={readChapters.has(ch.id)}
              onClick={onChapterClick}
            />
          ))}
        </div>
      )}
    </div>
  )
})

VolumeGroup.displayName = 'VolumeGroup'

// ── Chapter row ───────────────────────────────────────────────────────────────

const ChapterRow = memo(({ chapter, mangaId, source, isRead, onClick }) => {
  const chapterPath = `/reader/${mangaId}/${chapter.id}?source=${source}`

  return (
    <Link
      to={chapterPath}
      className={`chapter-row ${isRead ? 'chapter-row--read' : ''}`}
      onClick={() => onClick?.(chapter)}
    >
      <div className="chapter-row__left">
        <span className={`chapter-row__num ${isRead ? 'read' : ''}`}>
          {isRead ? '✓' : ''}Ch. {chapter.chapter || '?'}
        </span>
        {chapter.title && chapter.title !== `Chapter ${chapter.chapter}` && (
          <span className="chapter-row__title">{chapter.title}</span>
        )}
      </div>

      <div className="chapter-row__right">
        {chapter.scanlationGroup && chapter.scanlationGroup !== 'Unknown' && (
          <span className="chapter-row__group">{chapter.scanlationGroup}</span>
        )}
        {chapter.pages > 0 && (
          <span className="chapter-row__pages">{chapter.pages}p</span>
        )}
        <span className="chapter-row__date">{formatDate(chapter.publishAt)}</span>
        <span className="chapter-row__arrow">›</span>
      </div>
    </Link>
  )
})

ChapterRow.displayName = 'ChapterRow'

// ── Main component ────────────────────────────────────────────────────────────

export default function ChapterList({
  chapters = [],
  mangaId,
  source = 'mangadex',
  loading = false,
  error = null,
  totalChapters,
  onLoadMore,
  hasMore = false,
  loadingMore = false
}) {
  const { history } = useApp()
  const [searchQuery, setSearchQuery] = useState('')
  const [sortOrder, setSortOrder] = useState('asc') // 'asc' | 'desc'
  const [groupByVol, setGroupByVol] = useState(true)
  const [langFilter, setLangFilter] = useState('en')
  const [showLangMenu, setShowLangMenu] = useState(false)

  // Build set of read chapter IDs for this manga
  const readChapters = useMemo(() => {
    const mangaHistory = history.filter(h => h.id === mangaId)
    return new Set(mangaHistory.map(h => h.chapterId).filter(Boolean))
  }, [history, mangaId])

  // Available languages
  const languages = useMemo(() => {
    const langs = [...new Set(chapters.map(c => c.translatedLanguage).filter(Boolean))]
    return langs
  }, [chapters])

  // Filter + sort chapters
  const processedChapters = useMemo(() => {
    let filtered = chapters
    if (langFilter) {
      filtered = filtered.filter(c => !c.translatedLanguage || c.translatedLanguage === langFilter)
    }
    if (searchQuery) {
      const q = searchQuery.toLowerCase()
      filtered = filtered.filter(c =>
        c.chapter?.includes(q) ||
        c.title?.toLowerCase().includes(q) ||
        c.volume?.includes(q)
      )
    }
    return sortOrder === 'desc' ? [...filtered].reverse() : filtered
  }, [chapters, langFilter, searchQuery, sortOrder])

  const readCount = useMemo(() =>
    processedChapters.filter(c => readChapters.has(c.id)).length,
    [processedChapters, readChapters]
  )

  const volumeGroups = useMemo(() =>
    groupByVol ? groupByVolume(processedChapters) : null,
    [processedChapters, groupByVol]
  )

  const handleChapterClick = useCallback((chapter) => {
    // Could fire analytics/tracking here
  }, [])

  if (loading && !chapters.length) {
    return (
      <div className="chapter-list">
        <div className="chapter-list__header">
          <h2 className="chapter-list__title">Chapters</h2>
        </div>
        <LoadingSpinner size="md" message="Loading chapters…" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="chapter-list">
        <div className="chapter-list__error">
          <span>⚠️</span> Failed to load chapters. <button className="link-btn">Retry</button>
        </div>
      </div>
    )
  }

  return (
    <div className="chapter-list">
      {/* Header */}
      <div className="chapter-list__header">
        <div className="chapter-list__title-wrap">
          <h2 className="chapter-list__title">
            Chapters
            <span className="chapter-list__total">
              {totalChapters || chapters.length} total
            </span>
          </h2>
          {readCount > 0 && (
            <span className="chapter-list__read-count">
              ✅ {readCount} read
            </span>
          )}
        </div>

        <div className="chapter-list__controls">
          {/* Language filter */}
          {languages.length > 1 && (
            <div className="chapter-list__lang">
              <button
                className="btn btn--ghost btn--sm"
                onClick={() => setShowLangMenu(p => !p)}
              >
                🌐 {langFilter.toUpperCase()}
              </button>
              {showLangMenu && (
                <div className="chapter-list__lang-menu">
                  {languages.map(lang => (
                    <button
                      key={lang}
                      className={`chapter-list__lang-item ${langFilter === lang ? 'active' : ''}`}
                      onClick={() => { setLangFilter(lang); setShowLangMenu(false) }}
                    >
                      {lang.toUpperCase()}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Group by volume */}
          <button
            className={`btn btn--ghost btn--sm ${groupByVol ? 'btn--active' : ''}`}
            onClick={() => setGroupByVol(p => !p)}
            title="Group by volume"
          >
            📂 Group
          </button>

          {/* Sort */}
          <button
            className="btn btn--ghost btn--sm"
            onClick={() => setSortOrder(p => p === 'asc' ? 'desc' : 'asc')}
            title={`Sort ${sortOrder === 'asc' ? 'descending' : 'ascending'}`}
          >
            {sortOrder === 'asc' ? '↑ Oldest' : '↓ Newest'}
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="chapter-list__search">
        <input
          type="text"
          placeholder="Search chapters…"
          value={searchQuery}
          onChange={e => setSearchQuery(e.target.value)}
          className="chapter-list__search-input"
        />
        {searchQuery && (
          <button onClick={() => setSearchQuery('')} className="chapter-list__search-clear">✕</button>
        )}
      </div>

      {/* First chapter shortcut */}
      {processedChapters.length > 0 && (
        <div className="chapter-list__quick-actions">
          <Link
            to={`/reader/${mangaId}/${processedChapters[0].id}?source=${source}`}
            className="btn btn--primary btn--sm"
          >
            📖 Read First Chapter
          </Link>
          {sortOrder === 'desc' && processedChapters.length > 1 && (
            <Link
              to={`/reader/${mangaId}/${processedChapters[0].id}?source=${source}`}
              className="btn btn--accent btn--sm"
            >
              🔁 Latest Chapter
            </Link>
          )}
        </div>
      )}

      {/* Chapter list */}
      <div className="chapter-list__body">
        {processedChapters.length === 0 ? (
          <div className="chapter-list__empty">
            <span>📭</span>
            <p>No chapters found{searchQuery ? ` for "${searchQuery}"` : ''}.</p>
          </div>
        ) : groupByVol && volumeGroups ? (
          Object.entries(volumeGroups).map(([vol, chs]) => (
            <VolumeGroup
              key={vol}
              volume={vol}
              chapters={chs}
              mangaId={mangaId}
              source={source}
              readChapters={readChapters}
              onChapterClick={handleChapterClick}
            />
          ))
        ) : (
          processedChapters.map(ch => (
            <ChapterRow
              key={ch.id}
              chapter={ch}
              mangaId={mangaId}
              source={source}
              isRead={readChapters.has(ch.id)}
              onClick={handleChapterClick}
            />
          ))
        )}
      </div>

      {/* Load more */}
      {hasMore && (
        <div className="chapter-list__load-more">
          {loadingMore ? (
            <LoadingSpinner size="sm" message="Loading more chapters…" />
          ) : (
            <button className="btn btn--ghost" onClick={onLoadMore}>
              Load More Chapters
            </button>
          )}
        </div>
      )}
    </div>
  )
}
