import { useState, useEffect, useCallback } from 'react'
import { useParams, useSearchParams, useNavigate, Link } from 'react-router-dom'
import Reader from '../components/Reader'
import LoadingSpinner from '../components/LoadingSpinner'
import api from '../services/api'

export default function ReaderPage() {
  const { mangaId, chapterId } = useParams()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const source = searchParams.get('source') || 'mangadex'

  const [pages, setPages] = useState([])
  const [dataSaverPages, setDataSaverPages] = useState([])
  const [manga, setManga] = useState(null)
  const [chapters, setChapters] = useState([])
  const [currentChapterIndex, setCurrentChapterIndex] = useState(-1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  // Load manga info and all chapters for navigation
  useEffect(() => {
    if (!mangaId || !source) return
    api.getMangaDetail(mangaId, source)
      .then(setManga)
      .catch(() => {})

    if (source === 'mangadex') {
      api.getChapters(mangaId, 'en', 0)
        .then(res => setChapters(res.data || []))
        .catch(() => {})
    }
  }, [mangaId, source])

  // Load chapter pages
  useEffect(() => {
    if (!chapterId || source !== 'mangadex') return
    let cancelled = false
    setLoading(true)
    setError(null)
    setPages([])

    api.getPages(chapterId)
      .then(res => {
        if (!cancelled) {
          setPages(res.pages || [])
          setDataSaverPages(res.dataSaverPages || [])
          setLoading(false)
        }
      })
      .catch(err => {
        if (!cancelled) {
          setError(err.message || 'Failed to load chapter pages.')
          setLoading(false)
        }
      })
    return () => { cancelled = true }
  }, [chapterId, source])

  // Find current chapter position in chapter list
  useEffect(() => {
    if (!chapters.length || !chapterId) return
    const idx = chapters.findIndex(c => c.id === chapterId)
    setCurrentChapterIndex(idx)
  }, [chapters, chapterId])

  const prevChapterId = currentChapterIndex > 0
    ? chapters[currentChapterIndex - 1]?.id : null

  const nextChapterId = currentChapterIndex !== -1 && currentChapterIndex < chapters.length - 1
    ? chapters[currentChapterIndex + 1]?.id : null

  const currentChapter = chapters[currentChapterIndex]
  const chapterNum = currentChapter?.chapter || '?'

  const handleChapterComplete = useCallback(() => {
    // Could show a completion modal here
  }, [])

  if (source !== 'mangadex') {
    return (
      <div className="page reader-page">
        <div className="error-page">
          <span className="error-page__icon">📖</span>
          <h2>Reader Not Available</h2>
          <p>Chapter reading via the reader is only supported for MangaDex titles. Please visit the source site to read this manga.</p>
          <Link to={`/manga/${source}/${mangaId}`} className="btn btn--primary">
            ← Back to Manga
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="reader-page">
      <Reader
        pages={pages}
        dataSaverPages={dataSaverPages}
        chapterId={chapterId}
        mangaId={mangaId}
        mangaTitle={manga?.title}
        chapterNum={chapterNum}
        source={source}
        prevChapterId={prevChapterId}
        nextChapterId={nextChapterId}
        loading={loading}
        error={error}
        onChapterComplete={handleChapterComplete}
      />
    </div>
  )
}
