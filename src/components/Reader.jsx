import { useState, useEffect, useCallback, useRef, memo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import LoadingSpinner from './LoadingSpinner'

// ─────────────────────────────────────────────────────────────────────────────
// PageImage — single page with lazy load + retry
// ─────────────────────────────────────────────────────────────────────────────

const PageImage = memo(({ src, pageNum, total, fit, onVisible }) => {
  const [loaded, setLoaded] = useState(false)
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const imgRef = useRef(null)

  // IntersectionObserver to report which page is visible (scroll mode)
  useEffect(() => {
    if (!onVisible || !imgRef.current) return
    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) onVisible(pageNum - 1) },
      { threshold: 0.4 }
    )
    observer.observe(imgRef.current)
    return () => observer.disconnect()
  }, [pageNum, onVisible])

  const retry = () => { setFailed(false); setLoaded(false); setAttempt(a => a + 1) }

  return (
    <div
      ref={imgRef}
      className={`rdr-page rdr-page--${fit}`}
      data-page={pageNum}
    >
      {!loaded && !failed && (
        <div className="rdr-page__placeholder">
          <LoadingSpinner size="sm" />
          <span className="rdr-page__num">{pageNum} / {total}</span>
        </div>
      )}

      {failed ? (
        <div className="rdr-page__fail">
          <span>⚠️</span>
          <p>Page {pageNum} failed to load</p>
          <button className="btn btn--ghost btn--sm" onClick={retry}>Retry</button>
        </div>
      ) : (
        <img
          key={attempt}
          src={src}
          alt={`Page ${pageNum}`}
          loading="lazy"
          decoding="async"
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
          className={`rdr-page__img ${loaded ? 'loaded' : ''}`}
        />
      )}
    </div>
  )
})
PageImage.displayName = 'PageImage'

// ─────────────────────────────────────────────────────────────────────────────
// Mode toggle — shown in the top bar
// ─────────────────────────────────────────────────────────────────────────────

const ModeToggle = memo(({ mode, onChange }) => (
  <div className="rdr-mode-toggle">
    <button
      className={`rdr-mode-btn ${mode === 'scroll' ? 'active' : ''}`}
      onClick={() => onChange('scroll')}
      title="Scroll mode — swipe or scroll up/down through pages"
    >
      <span className="rdr-mode-btn__icon">↕</span>
      <span className="rdr-mode-btn__label">Scroll</span>
    </button>
    <button
      className={`rdr-mode-btn ${mode === 'arrow' ? 'active' : ''}`}
      onClick={() => onChange('arrow')}
      title="Arrow mode — tap arrows or use keyboard ◄ ► to flip pages"
    >
      <span className="rdr-mode-btn__icon">↔</span>
      <span className="rdr-mode-btn__label">Arrow</span>
    </button>
  </div>
))
ModeToggle.displayName = 'ModeToggle'

// ─────────────────────────────────────────────────────────────────────────────
// Arrow mode — one page at a time, left/right navigation
// ─────────────────────────────────────────────────────────────────────────────

const ArrowReader = memo(({ pages, currentPage, fit, onNext, onPrev, onPageLoad }) => {
  const src = pages[currentPage]
  const total = pages.length

  // Touch / swipe support
  const touchStart = useRef(null)
  const onTouchStart = (e) => { touchStart.current = e.touches[0].clientX }
  const onTouchEnd = (e) => {
    if (touchStart.current === null) return
    const dx = e.changedTouches[0].clientX - touchStart.current
    if (Math.abs(dx) > 50) { dx < 0 ? onNext() : onPrev() }
    touchStart.current = null
  }

  return (
    <div
      className="rdr-arrow"
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      {/* Left zone — tap to go back */}
      <button
        className="rdr-arrow__zone rdr-arrow__zone--left"
        onClick={onPrev}
        aria-label="Previous page"
      >
        <span className="rdr-arrow__chevron">‹</span>
      </button>

      {/* Page */}
      <div className="rdr-arrow__page">
        {src ? (
          <PageImage
            src={src}
            pageNum={currentPage + 1}
            total={total}
            fit={fit}
          />
        ) : (
          <div className="rdr-page__placeholder">
            <LoadingSpinner size="sm" />
          </div>
        )}
      </div>

      {/* Right zone — tap to go forward */}
      <button
        className="rdr-arrow__zone rdr-arrow__zone--right"
        onClick={onNext}
        aria-label="Next page"
      >
        <span className="rdr-arrow__chevron">›</span>
      </button>
    </div>
  )
})
ArrowReader.displayName = 'ArrowReader'

// ─────────────────────────────────────────────────────────────────────────────
// Scroll mode — all pages stacked vertically
// ─────────────────────────────────────────────────────────────────────────────

const ScrollReader = memo(({ pages, fit, onVisiblePage }) => (
  <div className="rdr-scroll">
    {pages.map((src, i) => (
      <PageImage
        key={i}
        src={src}
        pageNum={i + 1}
        total={pages.length}
        fit={fit}
        onVisible={onVisiblePage}
      />
    ))}
  </div>
))
ScrollReader.displayName = 'ScrollReader'

// ─────────────────────────────────────────────────────────────────────────────
// Main Reader
// ─────────────────────────────────────────────────────────────────────────────

export default function Reader({
  pages = [],
  chapterId,
  mangaId,
  mangaTitle,
  chapterNum,
  source = 'mangadex',
  prevChapterId,
  nextChapterId,
  loading = false,
  error = null,
  dataSaverPages = [],
  onChapterComplete
}) {
  const navigate = useNavigate()
  const { readerMode, setReaderMode, setChapterProgress, getChapterProgress, addToHistory } = useApp()

  // Normalise to only 2 modes: 'scroll' | 'arrow'
  // (legacy 'vertical'/'webtoon'/'paged' → map them)
  const normalize = (m) => (m === 'paged' ? 'arrow' : 'scroll')
  const mode = normalize(readerMode)
  const setMode = (m) => setReaderMode(m === 'arrow' ? 'paged' : 'vertical')

  const [currentPage, setCurrentPage]     = useState(0)
  const [fit, setFit]                     = useState('width')
  const [useDataSaver, setUseDataSaver]   = useState(false)
  const [showBar, setShowBar]             = useState(true)
  const [showFitMenu, setShowFitMenu]     = useState(false)
  const hideBarTimer                      = useRef(null)
  const containerRef                      = useRef(null)

  const activeSources = useDataSaver && dataSaverPages.length ? dataSaverPages : pages
  const total = activeSources.length
  const progress = total ? Math.round(((currentPage + 1) / total) * 100) : 0

  // ── Restore saved progress ────────────────────────────────────────────────
  useEffect(() => {
    if (!chapterId || !total) return
    const saved = getChapterProgress(chapterId)
    if (saved > 0 && saved < total) setCurrentPage(saved)
  }, [chapterId, total])

  // ── Persist progress + history ────────────────────────────────────────────
  useEffect(() => {
    if (!chapterId || !total) return
    setChapterProgress(chapterId, currentPage)
    addToHistory({
      id: mangaId, title: mangaTitle, source,
      chapterId, chapterNum,
      progress: Math.round((currentPage / total) * 100)
    })
  }, [currentPage, chapterId])

  // ── Keyboard shortcuts ────────────────────────────────────────────────────
  useEffect(() => {
    const onKey = (e) => {
      if (['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return
      if (mode === 'arrow') {
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); goNext() }
        if (e.key === 'ArrowLeft'  || e.key === 'ArrowUp')   { e.preventDefault(); goPrev() }
      }
      if (e.key === 'Escape') setShowFitMenu(false)
      if (e.key === 'f' || e.key === 'F') toggleFullscreen()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [mode, currentPage, total])

  // ── Auto-hide top/bottom bars in arrow mode ───────────────────────────────
  const flashBars = useCallback(() => {
    if (mode !== 'arrow') return
    setShowBar(true)
    clearTimeout(hideBarTimer.current)
    hideBarTimer.current = setTimeout(() => setShowBar(false), 3000)
  }, [mode])

  useEffect(() => {
    // In scroll mode bars are always visible; in arrow mode start fading
    if (mode === 'arrow') flashBars()
    else setShowBar(true)
    return () => clearTimeout(hideBarTimer.current)
  }, [mode])

  // ── Navigation helpers ────────────────────────────────────────────────────
  const goNext = useCallback(() => {
    if (currentPage < total - 1) {
      setCurrentPage(p => p + 1)
    } else {
      onChapterComplete?.()
      if (nextChapterId) navigate(`/reader/${mangaId}/${nextChapterId}?source=${source}`)
    }
  }, [currentPage, total, nextChapterId, mangaId, source, navigate, onChapterComplete])

  const goPrev = useCallback(() => {
    if (currentPage > 0) {
      setCurrentPage(p => p - 1)
    } else if (prevChapterId) {
      navigate(`/reader/${mangaId}/${prevChapterId}?source=${source}`)
    }
  }, [currentPage, prevChapterId, mangaId, source, navigate])

  // Called by scroll mode IntersectionObserver
  const handleVisiblePage = useCallback((idx) => {
    setCurrentPage(idx)
  }, [])

  const toggleFullscreen = () => {
    if (document.fullscreenElement) document.exitFullscreen()
    else containerRef.current?.requestFullscreen?.()
  }

  // ── Loading / error states ────────────────────────────────────────────────
  if (loading) return (
    <div className="rdr rdr--center">
      <LoadingSpinner size="lg" message="Loading chapter…" />
    </div>
  )

  if (error) return (
    <div className="rdr rdr--center">
      <span style={{ fontSize: '2.5rem' }}>⚠️</span>
      <p style={{ color: 'var(--text2)', marginTop: 8 }}>{error}</p>
      <Link to={`/manga/${source}/${mangaId}`} className="btn btn--primary" style={{ marginTop: 16 }}>
        ← Back to Manga
      </Link>
    </div>
  )

  const barsVisible = mode === 'scroll' || showBar

  return (
    <div
      className={`rdr rdr--${mode}`}
      ref={containerRef}
      onMouseMove={mode === 'arrow' ? flashBars : undefined}
      onClick={mode === 'arrow' ? flashBars : undefined}
    >

      {/* ── Top bar ──────────────────────────────────────────────────────── */}
      <div className={`rdr-topbar ${barsVisible ? 'rdr-bar--visible' : 'rdr-bar--hidden'}`}>

        {/* Back */}
        <Link to={`/manga/${source}/${mangaId}`} className="rdr-topbar__back">
          ← <span className="rdr-topbar__manga-title">{mangaTitle || 'Back'}</span>
        </Link>

        {/* Mode toggle — centre of topbar */}
        <ModeToggle mode={mode} onChange={setMode} />

        {/* Right actions */}
        <div className="rdr-topbar__right">
          {/* Fit selector */}
          <div className="rdr-fit-wrap">
            <button
              className="rdr-topbar__icon-btn"
              onClick={() => setShowFitMenu(p => !p)}
              title="Image fit"
            >
              ⛶
            </button>
            {showFitMenu && (
              <div className="rdr-fit-menu">
                {[
                  { v: 'width',    l: 'Fit Width' },
                  { v: 'height',   l: 'Fit Height' },
                  { v: 'original', l: 'Original' }
                ].map(o => (
                  <button
                    key={o.v}
                    className={`rdr-fit-item ${fit === o.v ? 'active' : ''}`}
                    onClick={() => { setFit(o.v); setShowFitMenu(false) }}
                  >
                    {o.l}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* HD / Saver */}
          {dataSaverPages.length > 0 && (
            <button
              className={`rdr-topbar__icon-btn ${useDataSaver ? 'active' : ''}`}
              onClick={() => setUseDataSaver(p => !p)}
              title={useDataSaver ? 'Switch to HD' : 'Switch to Data Saver'}
            >
              {useDataSaver ? '🔋' : '📶'}
            </button>
          )}

          {/* Fullscreen */}
          <button
            className="rdr-topbar__icon-btn"
            onClick={toggleFullscreen}
            title="Toggle fullscreen (F)"
          >
            ⛶
          </button>
        </div>
      </div>

      {/* ── Progress bar ─────────────────────────────────────────────────── */}
      <div className="rdr-progress">
        <div className="rdr-progress__fill" style={{ width: `${progress}%` }} />
        <span className="rdr-progress__label">{currentPage + 1} / {total}</span>
      </div>

      {/* ── Content ──────────────────────────────────────────────────────── */}
      {mode === 'arrow' ? (
        <ArrowReader
          pages={activeSources}
          currentPage={currentPage}
          fit={fit}
          onNext={goNext}
          onPrev={goPrev}
        />
      ) : (
        <ScrollReader
          pages={activeSources}
          fit={fit}
          onVisiblePage={handleVisiblePage}
        />
      )}

      {/* ── Bottom bar ───────────────────────────────────────────────────── */}
      <div className={`rdr-bottombar ${barsVisible ? 'rdr-bar--visible' : 'rdr-bar--hidden'}`}>

        {/* Prev chapter */}
        {prevChapterId ? (
          <Link
            to={`/reader/${mangaId}/${prevChapterId}?source=${source}`}
            className="btn btn--ghost btn--sm"
          >
            ← Prev
          </Link>
        ) : <span />}

        {/* Scrubber (arrow mode only) */}
        {mode === 'arrow' && total > 1 && (
          <div className="rdr-scrubber-wrap">
            <input
              type="range"
              min={1} max={total}
              value={currentPage + 1}
              onChange={e => setCurrentPage(Number(e.target.value) - 1)}
              className="rdr-scrubber"
            />
            <span className="rdr-scrubber__label">{currentPage + 1} / {total}</span>
          </div>
        )}

        {/* Next chapter / finished */}
        {nextChapterId ? (
          <Link
            to={`/reader/${mangaId}/${nextChapterId}?source=${source}`}
            className="btn btn--primary btn--sm"
          >
            Next →
          </Link>
        ) : (
          <Link
            to={`/manga/${source}/${mangaId}`}
            className="btn btn--accent btn--sm"
          >
            ✅ Finished
          </Link>
        )}
      </div>

      {/* ── Keyboard hint (arrow mode, first load) ───────────────────────── */}
      {mode === 'arrow' && currentPage === 0 && total > 0 && (
        <div className="rdr-hint">
          <span>◄</span> Tap sides or use keyboard arrows <span>►</span>
        </div>
      )}
    </div>
  )
}
