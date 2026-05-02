# MangaReady – Setup Guide

## Quick Start

1. **Install Node.js** (v18+) from https://nodejs.org if not already installed.

2. **Open a terminal** in this folder (`MangaReady/`) and run:

```bash
npm install
npm run dev
```

3. Open your browser at **http://localhost:3000**

---

## Project Structure

```
src/
  components/
    Navbar.jsx          – Top nav with search, genre dropdown, mobile menu
    MangaCard.jsx       – Card component (grid / list / featured variants)
    MangaGrid.jsx       – Responsive grid with filters, sort, layout toggle
    HeroSection.jsx     – Carousel, horizontal scroll rows, stats bar
    ChapterList.jsx     – Chapter listing with volume grouping, search
    Reader.jsx          – Full manga reader (paged / scroll / webtoon)
    CommentSection.jsx  – Local comment system with likes/edits
    LoadingSpinner.jsx  – Spinner + skeleton primitives
    Footer.jsx          – Site footer with links
  pages/
    HomePage.jsx        – Landing: carousel + latest updates
    MangaDetailPage.jsx – Manga info, chapters, comments, recommendations
    ReaderPage.jsx      – Wraps Reader component with chapter navigation
    SearchPage.jsx      – Search with filters, history, genre tags
    ArchivePage.jsx     – Saved manga with stats, filter, sort
    HistoryPage.jsx     – Reading history grouped by day or manga
    BrowsePage.jsx      – Browse by source, sort, genre
  services/
    mangadex.js         – MangaDex API (primary — chapters + pages)
    jikan.js            – Jikan/MyAnimeList API
    anilist.js          – AniList GraphQL API
    api.js              – Unified API layer with caching + fallback
  context/
    AppContext.jsx       – Global state: history, archive, comments (localStorage)
  App.jsx               – Routes + layout shell
  index.css             – All styles (dark/light theme, responsive)
  main.jsx              – React entry point
```

## Features

- 📖 **Read manga** via MangaDex API (vertical scroll, paged, webtoon modes)
- 🔍 **Search** across MangaDex + AniList simultaneously
- 📚 **Archive** — bookmark manga, filter by status, sort
- 🕐 **History** — auto-tracks every chapter you read, grouped by day or manga
- 💬 **Comments** — local comment system with likes/dislikes/edit/delete
- 🌙 **Dark/Light theme** toggle, persisted to localStorage
- 📱 **Mobile-first** responsive design
- ♾ **Infinite scroll** for manga grids
- 🎠 **Auto-advancing carousel** on homepage
- ⌨️ **Keyboard navigation** in the reader (arrow keys, S for settings, F for fullscreen)

## APIs Used

| API | Purpose |
|-----|---------|
| MangaDex | Primary source: manga list, chapters, pages |
| AniList (GraphQL) | Trending, popular, search, recommendations |
| Jikan (MyAnimeList) | Top manga, ratings |

## Notes

- All reading data (history, archive, comments) is stored in **localStorage** — no backend needed.
- CORS is handled via Vite's proxy for development.
- For production builds, you may need a CORS proxy or deploy a small backend.
- Comments are local-only (per browser). For a shared comment system, integrate Firebase or Supabase.
