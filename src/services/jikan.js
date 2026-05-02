import axios from 'axios'

const BASE = 'https://api.jikan.moe/v4'

const client = axios.create({
  baseURL: BASE,
  timeout: 15000
})

// Rate limiting queue — Jikan allows 3 req/sec
let lastCall = 0
const rateLimit = () =>
  new Promise(resolve => {
    const now = Date.now()
    const diff = now - lastCall
    const wait = diff < 340 ? 340 - diff : 0
    lastCall = now + wait
    setTimeout(resolve, wait)
  })

const get = async (url, params = {}) => {
  await rateLimit()
  const { data } = await client.get(url, { params })
  return data
}

// ── Helpers ──────────────────────────────────────────────────────────────────

export const formatJikanManga = (item) => ({
  id: `jikan-${item.mal_id}`,
  malId: item.mal_id,
  title: item.title_english || item.title || 'Unknown',
  titleJapanese: item.title_japanese,
  cover: item.images?.jpg?.large_image_url || item.images?.jpg?.image_url || '/placeholder.jpg',
  description: item.synopsis || 'No description available.',
  status: item.status?.toLowerCase() || 'unknown',
  score: item.score,
  scoredBy: item.scored_by,
  rank: item.rank,
  popularity: item.popularity,
  members: item.members,
  chapters: item.chapters,
  volumes: item.volumes,
  year: item.published?.prop?.from?.year,
  genres: (item.genres || []).map(g => ({ id: g.mal_id, name: g.name })),
  themes: (item.themes || []).map(t => ({ id: t.mal_id, name: t.name })),
  authors: (item.authors || []).map(a => a.name).join(', '),
  source: 'jikan'
})

// ── Endpoints ────────────────────────────────────────────────────────────────

export const getTopManga = async (page = 1, filter = 'bypopularity') => {
  const data = await get('/top/manga', { page, filter })
  return {
    data: (data.data || []).map(formatJikanManga),
    pagination: data.pagination
  }
}

export const searchJikanManga = async (query, page = 1) => {
  const data = await get('/manga', { q: query, page, order_by: 'score', sort: 'desc' })
  return {
    data: (data.data || []).map(formatJikanManga),
    pagination: data.pagination
  }
}

export const getJikanMangaById = async (malId) => {
  const data = await get(`/manga/${malId}`)
  return formatJikanManga(data.data)
}

export const getJikanMangaCharacters = async (malId) => {
  const data = await get(`/manga/${malId}/characters`)
  return (data.data || []).map(c => ({
    id: c.character?.mal_id,
    name: c.character?.name,
    image: c.character?.images?.jpg?.image_url,
    role: c.role
  }))
}

export const getJikanMangaReviews = async (malId, page = 1) => {
  const data = await get(`/manga/${malId}/reviews`, { page })
  return (data.data || []).map(r => ({
    id: r.mal_id,
    author: r.user?.username,
    avatar: r.user?.images?.jpg?.image_url,
    score: r.score,
    review: r.review,
    date: r.date,
    tags: r.tags || []
  }))
}

export const getSeasonalManga = async () => {
  const now = new Date()
  const year = now.getFullYear()
  const month = now.getMonth()
  const seasons = ['winter', 'spring', 'summer', 'fall']
  const season = seasons[Math.floor(month / 3)]
  const data = await get(`/seasons/${year}/${season}`)
  return (data.data || [])
    .filter(item => item.type === 'Manga' || item.type === 'Manhwa')
    .map(formatJikanManga)
}

export const getJikanRecommendations = async (malId) => {
  const data = await get(`/manga/${malId}/recommendations`)
  return (data.data || []).slice(0, 10).map(r => ({
    id: `jikan-${r.entry?.mal_id}`,
    malId: r.entry?.mal_id,
    title: r.entry?.title,
    cover: r.entry?.images?.jpg?.image_url,
    votes: r.votes
  }))
}

export const getGenres = async () => {
  const data = await get('/genres/manga')
  return (data.data || []).map(g => ({ id: g.mal_id, name: g.name, count: g.count }))
}

export default {
  getTopManga, searchJikanManga, getJikanMangaById,
  getJikanMangaCharacters, getJikanMangaReviews,
  getSeasonalManga, getJikanRecommendations, getGenres,
  formatJikanManga
}
