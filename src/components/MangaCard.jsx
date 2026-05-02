import { useState, useCallback, memo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useApp } from '../context/AppContext'

const STATUS_COLORS = {
  ongoing: '#22c55e',
  completed: '#3b82f6',
  hiatus: '#f59e0b',
  cancelled: '#ef4444',
  unknown: '#6b7280'
}

const STATUS_LABELS = {
  ongoing: 'Ongoing',
  completed: 'Completed',
  hiatus: 'Hiatus',
  cancelled: 'Cancelled',
  unknown: 'Unknown'
}

const RATING_COLORS = {
  safe: 'transparent',
  suggestive: '#f59e0b22',
  erotica: '#ef444422',
  pornographic: '#7c3aed22'
}

// ── Sub-components ────────────────────────────────────────────────────────────

const CoverImage = memo(({ src, alt, onError }) => {
  const [loaded, setLoaded] = useState(false)
  const [error, setError] = useState(false)

  const handleError = () => {
    setError(true)
    onError?.()
  }

  return (
    <div className="manga-card__cover-wrap">
      {!loaded && !error && <div className="manga-card__skeleton" />}
      {error ? (
        <div className="manga-card__placeholder">
          <span>📖</span>
          <small>{alt}</small>
        </div>
      ) : (
        <img
          src={src}
          alt={alt}
          loading="lazy"
          onLoad={() => setLoaded(true)}
          onError={handleError}
          className={`manga-card__cover ${loaded ? 'loaded' : ''}`}
        />
      )}
    </div>
  )
})

CoverImage.displayName = 'CoverImage'

const TagList = memo(({ tags = [], max = 3 }) => {
  const shown = tags.slice(0, max)
  const extra = tags.length - max
  return (
    <div className="manga-card__tags">
      {shown.map(tag => (
        <span key={tag.id || tag.name} className="tag tag--sm">{tag.name}</span>
      ))}
      {extra > 0 && <span className="tag tag--sm tag--more">+{extra}</span>}
    </div>
  )
})

TagList.displayName = 'TagList'

const ProgressBar = memo(({ progress = 0 }) => (
  <div className="manga-card__progress-bar" title={`${Math.round(progress)}% read`}>
    <div className="manga-card__progress-fill" style={{ width: `${progress}%` }} />
  </div>
))

ProgressBar.displayName = 'ProgressBar'

// ── Main component ────────────────────────────────────────────────────────────

function MangaCard({ manga, variant = 'grid', showProgress = true }) {
  const navigate = useNavigate()
  const { isArchived, addToArchive, removeFromArchive, isInHistory, getLastRead } = useApp()
  const [imgError, setImgError] = useState(false)
  const [hover, setHover] = useState(false)

  if (!manga) return null

  const {
    id, title, cover, status = 'unknown', tags = [],
    author, year, score, contentRating = 'safe',
    source = 'mangadex', description = ''
  } = manga

  const archived = isArchived(id)
  const inHistory = isInHistory(id)
  const lastRead = getLastRead(id)
  const progress = lastRead?.progress || 0

  const detailPath = `/manga/${source}/${id}`

  const handleArchiveToggle = useCallback((e) => {
    e.preventDefault()
    e.stopPropagation()
    if (archived) {
      removeFromArchive(id)
    } else {
      addToArchive({
        id, title, cover, status, source,
        author: author || 'Unknown',
        year: year || null
      })
    }
  }, [archived, id, title, cover, status, source, author, year, addToArchive, removeFromArchive])

  const handleCardClick = useCallback((e) => {
    e.preventDefault()
    navigate(detailPath)
  }, [navigate, detailPath])

  // ── Grid variant ──────────────────────────────────────────────────────────
  if (variant === 'grid') {
    return (
      <div
        className={`manga-card manga-card--grid ${inHistory ? 'manga-card--read' : ''}`}
        onMouseEnter={() => setHover(true)}
        onMouseLeave={() => setHover(false)}
        onClick={handleCardClick}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => e.key === 'Enter' && handleCardClick(e)}
      >
        <CoverImage
          src={imgError ? '/placeholder.jpg' : cover}
          alt={title}
          onError={() => setImgError(true)}
        />

        {/* Badges overlay */}
        <div className="manga-card__badges">
          <span
            className="manga-card__status-badge"
            style={{ backgroundColor: STATUS_COLORS[status] || STATUS_COLORS.unknown }}
          >
            {STATUS_LABELS[status] || status}
          </span>
          {inHistory && <span className="manga-card__read-badge">✓ Read</span>}
        </div>

        {/* Archive button */}
        <button
          className={`manga-card__archive-btn ${archived ? 'active' : ''}`}
          onClick={handleArchiveToggle}
          title={archived ? 'Remove from archive' : 'Add to archive'}
        >
          {archived ? '🔖' : '＋'}
        </button>

        {/* Hover overlay */}
        <div className={`manga-card__overlay ${hover ? 'visible' : ''}`}>
          <div className="manga-card__overlay-content">
            <p className="manga-card__overlay-desc">
              {description.slice(0, 120)}{description.length > 120 ? '…' : ''}
            </p>
            <TagList tags={tags} max={4} />
            <div className="manga-card__overlay-meta">
              {author && <span>✍️ {author}</span>}
              {year && <span>📅 {year}</span>}
              {score && <span>⭐ {typeof score === 'number' ? (score / 10).toFixed(1) : score}</span>}
            </div>
            <Link to={detailPath} className="btn btn--primary btn--sm" onClick={e => e.stopPropagation()}>
              Read Now
            </Link>
          </div>
        </div>

        <div className="manga-card__info">
          <h3 className="manga-card__title" title={title}>{title}</h3>
          {author && <p className="manga-card__author">{author}</p>}
          {showProgress && progress > 0 && <ProgressBar progress={progress} />}
        </div>
      </div>
    )
  }

  // ── List variant ──────────────────────────────────────────────────────────
  if (variant === 'list') {
    return (
      <div
        className={`manga-card manga-card--list ${inHistory ? 'manga-card--read' : ''}`}
        onClick={handleCardClick}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => e.key === 'Enter' && handleCardClick(e)}
      >
        <div className="manga-card__list-thumb">
          <CoverImage
            src={imgError ? '/placeholder.jpg' : cover}
            alt={title}
            onError={() => setImgError(true)}
          />
          {inHistory && <div className="manga-card__read-overlay">✓</div>}
        </div>

        <div className="manga-card__list-body">
          <div className="manga-card__list-top">
            <Link
              to={detailPath}
              className="manga-card__title manga-card__title--list"
              onClick={e => e.stopPropagation()}
            >
              {title}
            </Link>
            <button
              className={`manga-card__archive-btn manga-card__archive-btn--inline ${archived ? 'active' : ''}`}
              onClick={handleArchiveToggle}
              title={archived ? 'Remove' : 'Add to archive'}
            >
              {archived ? '🔖' : '＋'}
            </button>
          </div>

          {author && <p className="manga-card__author">{author}</p>}
          <p className="manga-card__desc">{description.slice(0, 150)}{description.length > 150 ? '…' : ''}</p>

          <div className="manga-card__list-footer">
            <TagList tags={tags} max={4} />
            <div className="manga-card__list-meta">
              <span
                className="manga-card__status-badge manga-card__status-badge--sm"
                style={{ backgroundColor: STATUS_COLORS[status] || STATUS_COLORS.unknown }}
              >
                {STATUS_LABELS[status] || status}
              </span>
              {year && <span className="meta-text">📅 {year}</span>}
              {score && <span className="meta-text">⭐ {typeof score === 'number' ? (score / 10).toFixed(1) : score}</span>}
            </div>
          </div>
          {showProgress && progress > 0 && <ProgressBar progress={progress} />}
        </div>
      </div>
    )
  }

  // ── Featured / hero variant ───────────────────────────────────────────────
  if (variant === 'featured') {
    return (
      <div className="manga-card manga-card--featured">
        <div
          className="manga-card__featured-bg"
          style={{ backgroundImage: `url(${imgError ? '/placeholder.jpg' : cover})` }}
        />
        <div className="manga-card__featured-body">
          <span className="manga-card__status-badge" style={{ backgroundColor: STATUS_COLORS[status] }}>
            {STATUS_LABELS[status]}
          </span>
          <h2 className="manga-card__featured-title">{title}</h2>
          {author && <p className="manga-card__author">by {author} {year ? `· ${year}` : ''}</p>}
          <p className="manga-card__featured-desc">
            {description.slice(0, 200)}{description.length > 200 ? '…' : ''}
          </p>
          <TagList tags={tags} max={5} />
          <div className="manga-card__featured-actions">
            <Link to={detailPath} className="btn btn--primary">
              {lastRead ? `Continue Ch.${lastRead.chapterNum}` : 'Start Reading'}
            </Link>
            <button
              className={`btn btn--ghost ${archived ? 'btn--active' : ''}`}
              onClick={(e) => { e.stopPropagation(); handleArchiveToggle(e) }}
            >
              {archived ? '🔖 Archived' : '+ Archive'}
            </button>
          </div>
        </div>
      </div>
    )
  }

  return null
}

export default memo(MangaCard)
