import { Suspense, lazy, useEffect } from 'react'
import { Routes, Route, useLocation } from 'react-router-dom'
import Navbar from './components/Navbar'
import Footer from './components/Footer'
import LoadingSpinner from './components/LoadingSpinner'
import { useApp } from './context/AppContext'

// Lazy-loaded pages
const HomePage = lazy(() => import('./pages/HomePage'))
const MangaDetailPage = lazy(() => import('./pages/MangaDetailPage'))
const ReaderPage = lazy(() => import('./pages/ReaderPage'))
const SearchPage = lazy(() => import('./pages/SearchPage'))
const ArchivePage = lazy(() => import('./pages/ArchivePage'))
const HistoryPage = lazy(() => import('./pages/HistoryPage'))
const BrowsePage = lazy(() => import('./pages/BrowsePage'))

const PageLoader = () => (
  <LoadingSpinner size="lg" fullPage message="Loading…" />
)

// Scroll to top on route change
const ScrollToTop = () => {
  const { pathname } = useLocation()
  useEffect(() => { window.scrollTo({ top: 0, behavior: 'smooth' }) }, [pathname])
  return null
}

export default function App() {
  const { theme } = useApp()
  const location = useLocation()
  const isReaderPage = location.pathname.startsWith('/reader/')

  return (
    <div className={`app app--${theme}`}>
      <ScrollToTop />
      {!isReaderPage && <Navbar />}

      <main className={`app__main ${isReaderPage ? 'app__main--reader' : ''}`}>
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/manga/:source/:id" element={<MangaDetailPage />} />
            <Route path="/reader/:mangaId/:chapterId" element={<ReaderPage />} />
            <Route path="/search" element={<SearchPage />} />
            <Route path="/archive" element={<ArchivePage />} />
            <Route path="/history" element={<HistoryPage />} />
            <Route path="/browse" element={<BrowsePage />} />
            <Route path="*" element={
              <div className="error-page">
                <span className="error-page__icon">🔍</span>
                <h2>Page Not Found</h2>
                <p>The page you're looking for doesn't exist.</p>
                <a href="/" className="btn btn--primary">← Go Home</a>
              </div>
            } />
          </Routes>
        </Suspense>
      </main>

      {!isReaderPage && <Footer />}
    </div>
  )
}
