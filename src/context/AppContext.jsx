import { createContext, useContext, useReducer, useEffect, useCallback } from 'react'

// ── Storage helpers ───────────────────────────────────────────────────────────

const store = {
  get: (key, fallback) => {
    try { return JSON.parse(localStorage.getItem(key)) ?? fallback }
    catch { return fallback }
  },
  set: (key, val) => {
    try { localStorage.setItem(key, JSON.stringify(val)) } catch {}
  }
}

// ── Initial state ─────────────────────────────────────────────────────────────

const initState = {
  // Reading history: [{ id, source, title, cover, chapterId, chapterNum, readAt, progress }]
  history: store.get('mr_history', []),
  // Archive / bookmarks: [{ id, source, title, cover, addedAt, status }]
  archive: store.get('mr_archive', []),
  // Comments keyed by mangaId: { [mangaId]: [{ id, text, author, avatar, createdAt, likes, dislikes }] }
  comments: store.get('mr_comments', {}),
  // Per-chapter progress: { [chapterId]: pageIndex }
  chapterProgress: store.get('mr_ch_progress', {}),
  // UI prefs
  readerMode: store.get('mr_reader_mode', 'vertical'), // 'vertical' | 'paged' | 'webtoon'
  theme: store.get('mr_theme', 'dark'),
  searchHistory: store.get('mr_search_history', [])
}

// ── Reducer ───────────────────────────────────────────────────────────────────

const MAX_HISTORY = 100
const MAX_SEARCH_HISTORY = 20

const reducer = (state, action) => {
  switch (action.type) {

    // ── History ──────────────────────────────────────────────────────────────
    case 'ADD_HISTORY': {
      const entry = {
        ...action.payload,
        readAt: new Date().toISOString(),
        id: action.payload.id
      }
      const filtered = state.history.filter(h =>
        !(h.id === entry.id && h.chapterId === entry.chapterId)
      )
      const next = [entry, ...filtered].slice(0, MAX_HISTORY)
      return { ...state, history: next }
    }

    case 'REMOVE_HISTORY': {
      const next = state.history.filter(h => h.id !== action.payload)
      return { ...state, history: next }
    }

    case 'CLEAR_HISTORY':
      return { ...state, history: [] }

    // ── Archive ──────────────────────────────────────────────────────────────
    case 'ADD_ARCHIVE': {
      const exists = state.archive.some(a => a.id === action.payload.id)
      if (exists) return state
      const entry = { ...action.payload, addedAt: new Date().toISOString() }
      return { ...state, archive: [entry, ...state.archive] }
    }

    case 'REMOVE_ARCHIVE': {
      const next = state.archive.filter(a => a.id !== action.payload)
      return { ...state, archive: next }
    }

    case 'UPDATE_ARCHIVE_STATUS': {
      const next = state.archive.map(a =>
        a.id === action.payload.id ? { ...a, status: action.payload.status } : a
      )
      return { ...state, archive: next }
    }

    case 'CLEAR_ARCHIVE':
      return { ...state, archive: [] }

    // ── Comments ─────────────────────────────────────────────────────────────
    case 'ADD_COMMENT': {
      const { mangaId, comment } = action.payload
      const prev = state.comments[mangaId] || []
      const newComment = {
        id: `c_${Date.now()}_${Math.random().toString(36).slice(2)}`,
        ...comment,
        createdAt: new Date().toISOString(),
        likes: 0, dislikes: 0, edited: false
      }
      return {
        ...state,
        comments: { ...state.comments, [mangaId]: [newComment, ...prev] }
      }
    }

    case 'EDIT_COMMENT': {
      const { mangaId, commentId, text } = action.payload
      const prev = state.comments[mangaId] || []
      const next = prev.map(c =>
        c.id === commentId ? { ...c, text, edited: true, editedAt: new Date().toISOString() } : c
      )
      return { ...state, comments: { ...state.comments, [mangaId]: next } }
    }

    case 'DELETE_COMMENT': {
      const { mangaId, commentId } = action.payload
      const prev = state.comments[mangaId] || []
      const next = prev.filter(c => c.id !== commentId)
      return { ...state, comments: { ...state.comments, [mangaId]: next } }
    }

    case 'REACT_COMMENT': {
      const { mangaId, commentId, reaction } = action.payload
      const prev = state.comments[mangaId] || []
      const next = prev.map(c => {
        if (c.id !== commentId) return c
        const liked = c.likedBy?.includes(reaction.userId)
        const disliked = c.dislikedBy?.includes(reaction.userId)
        let likes = c.likes, dislikes = c.dislikes
        let likedBy = c.likedBy || [], dislikedBy = c.dislikedBy || []
        if (reaction.type === 'like') {
          if (liked) { likes--; likedBy = likedBy.filter(id => id !== reaction.userId) }
          else { likes++; likedBy = [...likedBy, reaction.userId]; if (disliked) { dislikes--; dislikedBy = dislikedBy.filter(id => id !== reaction.userId) } }
        } else {
          if (disliked) { dislikes--; dislikedBy = dislikedBy.filter(id => id !== reaction.userId) }
          else { dislikes++; dislikedBy = [...dislikedBy, reaction.userId]; if (liked) { likes--; likedBy = likedBy.filter(id => id !== reaction.userId) } }
        }
        return { ...c, likes, dislikes, likedBy, dislikedBy }
      })
      return { ...state, comments: { ...state.comments, [mangaId]: next } }
    }

    // ── Chapter progress ─────────────────────────────────────────────────────
    case 'SET_CHAPTER_PROGRESS': {
      const { chapterId, page } = action.payload
      return {
        ...state,
        chapterProgress: { ...state.chapterProgress, [chapterId]: page }
      }
    }

    // ── Reader mode ──────────────────────────────────────────────────────────
    case 'SET_READER_MODE':
      return { ...state, readerMode: action.payload }

    // ── Theme ────────────────────────────────────────────────────────────────
    case 'SET_THEME':
      return { ...state, theme: action.payload }

    // ── Search history ───────────────────────────────────────────────────────
    case 'ADD_SEARCH': {
      const filtered = state.searchHistory.filter(s => s !== action.payload)
      const next = [action.payload, ...filtered].slice(0, MAX_SEARCH_HISTORY)
      return { ...state, searchHistory: next }
    }

    case 'CLEAR_SEARCH_HISTORY':
      return { ...state, searchHistory: [] }

    default:
      return state
  }
}

// ── Context ───────────────────────────────────────────────────────────────────

const AppContext = createContext(null)

export const AppProvider = ({ children }) => {
  const [state, dispatch] = useReducer(reducer, initState)

  // Persist to localStorage on state change
  useEffect(() => { store.set('mr_history', state.history) }, [state.history])
  useEffect(() => { store.set('mr_archive', state.archive) }, [state.archive])
  useEffect(() => { store.set('mr_comments', state.comments) }, [state.comments])
  useEffect(() => { store.set('mr_ch_progress', state.chapterProgress) }, [state.chapterProgress])
  useEffect(() => { store.set('mr_reader_mode', state.readerMode) }, [state.readerMode])
  useEffect(() => { store.set('mr_theme', state.theme) }, [state.theme])
  useEffect(() => { store.set('mr_search_history', state.searchHistory) }, [state.searchHistory])

  // Apply theme to document
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', state.theme)
  }, [state.theme])

  // ── Action creators ─────────────────────────────────────────────────────────

  const addToHistory = useCallback((mangaInfo) =>
    dispatch({ type: 'ADD_HISTORY', payload: mangaInfo }), [])

  const removeFromHistory = useCallback((id) =>
    dispatch({ type: 'REMOVE_HISTORY', payload: id }), [])

  const clearHistory = useCallback(() =>
    dispatch({ type: 'CLEAR_HISTORY' }), [])

  const isInHistory = useCallback((id) =>
    state.history.some(h => h.id === id), [state.history])

  const getLastRead = useCallback((id) =>
    state.history.find(h => h.id === id), [state.history])

  const addToArchive = useCallback((manga) =>
    dispatch({ type: 'ADD_ARCHIVE', payload: manga }), [])

  const removeFromArchive = useCallback((id) =>
    dispatch({ type: 'REMOVE_ARCHIVE', payload: id }), [])

  const isArchived = useCallback((id) =>
    state.archive.some(a => a.id === id), [state.archive])

  const updateArchiveStatus = useCallback((id, status) =>
    dispatch({ type: 'UPDATE_ARCHIVE_STATUS', payload: { id, status } }), [])

  const addComment = useCallback((mangaId, comment) =>
    dispatch({ type: 'ADD_COMMENT', payload: { mangaId, comment } }), [])

  const editComment = useCallback((mangaId, commentId, text) =>
    dispatch({ type: 'EDIT_COMMENT', payload: { mangaId, commentId, text } }), [])

  const deleteComment = useCallback((mangaId, commentId) =>
    dispatch({ type: 'DELETE_COMMENT', payload: { mangaId, commentId } }), [])

  const reactToComment = useCallback((mangaId, commentId, type, userId) =>
    dispatch({ type: 'REACT_COMMENT', payload: { mangaId, commentId, reaction: { type, userId } } }), [])

  const getComments = useCallback((mangaId) =>
    state.comments[mangaId] || [], [state.comments])

  const setChapterProgress = useCallback((chapterId, page) =>
    dispatch({ type: 'SET_CHAPTER_PROGRESS', payload: { chapterId, page } }), [])

  const getChapterProgress = useCallback((chapterId) =>
    state.chapterProgress[chapterId] || 0, [state.chapterProgress])

  const setReaderMode = useCallback((mode) =>
    dispatch({ type: 'SET_READER_MODE', payload: mode }), [])

  const toggleTheme = useCallback(() =>
    dispatch({ type: 'SET_THEME', payload: state.theme === 'dark' ? 'light' : 'dark' }), [state.theme])

  const addSearch = useCallback((query) => {
    if (query?.trim()) dispatch({ type: 'ADD_SEARCH', payload: query.trim() })
  }, [])

  const clearSearchHistory = useCallback(() =>
    dispatch({ type: 'CLEAR_SEARCH_HISTORY' }), [])

  const value = {
    ...state,
    addToHistory, removeFromHistory, clearHistory, isInHistory, getLastRead,
    addToArchive, removeFromArchive, isArchived, updateArchiveStatus,
    addComment, editComment, deleteComment, reactToComment, getComments,
    setChapterProgress, getChapterProgress,
    setReaderMode, toggleTheme,
    addSearch, clearSearchHistory
  }

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export const useApp = () => {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used inside AppProvider')
  return ctx
}

export default AppContext
