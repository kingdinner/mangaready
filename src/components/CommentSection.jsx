import { useState, useCallback, useMemo, useRef, useEffect, memo } from 'react'
import { useApp } from '../context/AppContext'

// ── Helpers ───────────────────────────────────────────────────────────────────

const GUEST_NAMES = ['AquaManga', 'SakuraReader', 'OtakuHaven', 'MangaLover', 'NightReader',
  'ChapterHunter', 'ToriyamaFan', 'InkBlot', 'PageTurner', 'MangaVault']

const AVATARS = ['🦊', '🐱', '🐼', '🦄', '🐸', '🦋', '🐺', '🦁', '🐯', '🦅']

const getGuestId = () => {
  let id = sessionStorage.getItem('mr_guest_id')
  if (!id) {
    id = `guest_${Date.now()}_${Math.random().toString(36).slice(2)}`
    sessionStorage.setItem('mr_guest_id', id)
  }
  return id
}

const getGuestProfile = () => {
  let profile = sessionStorage.getItem('mr_guest_profile')
  if (!profile) {
    const idx = Math.floor(Math.random() * GUEST_NAMES.length)
    profile = JSON.stringify({
      name: GUEST_NAMES[idx],
      avatar: AVATARS[idx],
      id: getGuestId()
    })
    sessionStorage.setItem('mr_guest_profile', profile)
  }
  return JSON.parse(profile)
}

const formatDate = (iso) => {
  if (!iso) return ''
  const d = new Date(iso)
  const now = new Date()
  const diff = now - d
  const mins = Math.floor(diff / 60000)
  const hours = Math.floor(diff / 3600000)
  const days = Math.floor(diff / 86400000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}m ago`
  if (hours < 24) return `${hours}h ago`
  if (days < 7) return `${days}d ago`
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest First' },
  { value: 'oldest', label: 'Oldest First' },
  { value: 'top', label: 'Top Liked' }
]

// ── Comment Input ─────────────────────────────────────────────────────────────

const CommentInput = memo(({ onSubmit, placeholder = 'Write a comment…', initialValue = '', onCancel, autoFocus = false }) => {
  const [text, setText] = useState(initialValue)
  const [error, setError] = useState('')
  const textareaRef = useRef(null)
  const profile = getGuestProfile()

  useEffect(() => {
    if (autoFocus) textareaRef.current?.focus()
  }, [autoFocus])

  const handleSubmit = useCallback((e) => {
    e.preventDefault()
    if (!text.trim()) { setError('Comment cannot be empty.'); return }
    if (text.trim().length < 3) { setError('Comment too short.'); return }
    if (text.trim().length > 2000) { setError('Comment too long (max 2000 chars).'); return }
    onSubmit(text.trim(), profile)
    setText('')
    setError('')
  }, [text, onSubmit, profile])

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) handleSubmit(e)
  }

  const remaining = 2000 - text.length

  return (
    <form className="comment-input" onSubmit={handleSubmit}>
      <div className="comment-input__avatar">{profile.avatar}</div>
      <div className="comment-input__body">
        <div className="comment-input__author-row">
          <span className="comment-input__author">{profile.name}</span>
          <span className="comment-input__guest-badge">Guest</span>
        </div>
        <textarea
          ref={textareaRef}
          className={`comment-input__textarea ${error ? 'error' : ''}`}
          placeholder={placeholder}
          value={text}
          onChange={e => { setText(e.target.value); setError('') }}
          onKeyDown={handleKeyDown}
          rows={3}
          maxLength={2000}
        />
        {error && <p className="comment-input__error">{error}</p>}
        <div className="comment-input__footer">
          <span className={`comment-input__count ${remaining < 50 ? 'warn' : ''}`}>
            {remaining} chars left · Ctrl+Enter to submit
          </span>
          <div className="comment-input__actions">
            {onCancel && (
              <button type="button" className="btn btn--ghost btn--sm" onClick={onCancel}>
                Cancel
              </button>
            )}
            <button
              type="submit"
              className="btn btn--primary btn--sm"
              disabled={!text.trim()}
            >
              Post Comment
            </button>
          </div>
        </div>
      </div>
    </form>
  )
})

CommentInput.displayName = 'CommentInput'

// ── Single Comment ────────────────────────────────────────────────────────────

const Comment = memo(({ comment, mangaId, depth = 0 }) => {
  const { editComment, deleteComment, reactToComment } = useApp()
  const [editing, setEditing] = useState(false)
  const [showReply, setShowReply] = useState(false)
  const [showActions, setShowActions] = useState(false)
  const profile = getGuestProfile()
  const isOwn = comment.authorId === profile.id

  const handleEdit = useCallback((text) => {
    editComment(mangaId, comment.id, text)
    setEditing(false)
  }, [editComment, mangaId, comment.id])

  const handleDelete = useCallback(() => {
    if (window.confirm('Delete this comment?')) {
      deleteComment(mangaId, comment.id)
    }
  }, [deleteComment, mangaId, comment.id])

  const handleLike = useCallback(() => {
    reactToComment(mangaId, comment.id, 'like', profile.id)
  }, [reactToComment, mangaId, comment.id, profile.id])

  const handleDislike = useCallback(() => {
    reactToComment(mangaId, comment.id, 'dislike', profile.id)
  }, [reactToComment, mangaId, comment.id, profile.id])

  const liked = comment.likedBy?.includes(profile.id)
  const disliked = comment.dislikedBy?.includes(profile.id)

  return (
    <div className={`comment ${depth > 0 ? 'comment--reply' : ''}`}>
      <div className="comment__avatar">{comment.avatar || '👤'}</div>

      <div className="comment__body">
        <div className="comment__header">
          <span className="comment__author">{comment.author || 'Anonymous'}</span>
          <span className="comment__date">{formatDate(comment.createdAt)}</span>
          {comment.edited && <span className="comment__edited">(edited)</span>}

          <div className="comment__menu-wrap">
            <button
              className="comment__menu-btn"
              onClick={() => setShowActions(p => !p)}
            >⋯</button>
            {showActions && (
              <div className="comment__actions-menu">
                {isOwn && (
                  <>
                    <button onClick={() => { setEditing(true); setShowActions(false) }}>✏️ Edit</button>
                    <button onClick={() => { handleDelete(); setShowActions(false) }} className="danger">🗑 Delete</button>
                  </>
                )}
                <button onClick={() => { setShowActions(false) }}>🚩 Report</button>
              </div>
            )}
          </div>
        </div>

        {editing ? (
          <CommentInput
            initialValue={comment.text}
            onSubmit={handleEdit}
            onCancel={() => setEditing(false)}
            placeholder="Edit your comment…"
            autoFocus
          />
        ) : (
          <p className="comment__text">{comment.text}</p>
        )}

        <div className="comment__footer">
          <button
            className={`comment__react-btn ${liked ? 'active' : ''}`}
            onClick={handleLike}
          >
            👍 {comment.likes || 0}
          </button>
          <button
            className={`comment__react-btn ${disliked ? 'active' : ''}`}
            onClick={handleDislike}
          >
            👎 {comment.dislikes || 0}
          </button>
          {depth === 0 && (
            <button
              className="comment__reply-btn"
              onClick={() => setShowReply(p => !p)}
            >
              💬 Reply
            </button>
          )}
        </div>

        {showReply && depth === 0 && (
          <div className="comment__reply-input">
            <CommentInput
              placeholder={`Reply to ${comment.author}…`}
              onSubmit={(text, profile) => {
                // For now, replies are stored as top-level with parent ref — simplified
                setShowReply(false)
              }}
              onCancel={() => setShowReply(false)}
              autoFocus
            />
          </div>
        )}
      </div>
    </div>
  )
})

Comment.displayName = 'Comment'

// ── Main CommentSection ───────────────────────────────────────────────────────

export default function CommentSection({ mangaId }) {
  const { addComment, getComments } = useApp()
  const [sort, setSort] = useState('newest')
  const [page, setPage] = useState(1)
  const PER_PAGE = 10

  const profile = getGuestProfile()
  const allComments = getComments(mangaId)

  const sortedComments = useMemo(() => {
    const arr = [...allComments]
    switch (sort) {
      case 'oldest': return arr.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
      case 'top': return arr.sort((a, b) => (b.likes || 0) - (a.likes || 0))
      default: return arr.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    }
  }, [allComments, sort])

  const visibleComments = sortedComments.slice(0, page * PER_PAGE)
  const hasMore = visibleComments.length < sortedComments.length

  const handlePost = useCallback((text, authorProfile) => {
    addComment(mangaId, {
      text,
      author: authorProfile.name,
      avatar: authorProfile.avatar,
      authorId: authorProfile.id
    })
  }, [addComment, mangaId])

  return (
    <section className="comments">
      <div className="comments__header">
        <h2 className="comments__title">
          💬 Comments <span className="comments__count">({allComments.length})</span>
        </h2>

        <div className="comments__sort">
          {SORT_OPTIONS.map(o => (
            <button
              key={o.value}
              className={`chip ${sort === o.value ? 'chip--active' : ''}`}
              onClick={() => setSort(o.value)}
            >
              {o.label}
            </button>
          ))}
        </div>
      </div>

      {/* Write a comment */}
      <div className="comments__write">
        <CommentInput onSubmit={handlePost} />
      </div>

      {/* Comment list */}
      <div className="comments__list">
        {sortedComments.length === 0 ? (
          <div className="comments__empty">
            <span className="comments__empty-icon">💬</span>
            <p>No comments yet. Be the first to share your thoughts!</p>
          </div>
        ) : (
          <>
            {visibleComments.map(comment => (
              <Comment
                key={comment.id}
                comment={comment}
                mangaId={mangaId}
                depth={0}
              />
            ))}
            {hasMore && (
              <button
                className="btn btn--ghost comments__load-more"
                onClick={() => setPage(p => p + 1)}
              >
                Load {Math.min(PER_PAGE, sortedComments.length - visibleComments.length)} more comments
              </button>
            )}
          </>
        )}
      </div>
    </section>
  )
}
