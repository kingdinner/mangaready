/**
 * Unified API layer — aggregates MangaDex (primary), Jikan, and AniList.
 * Falls back gracefully when a source fails.
 */
import mangadex from './mangadex'
import jikan from './jikan'
import anilist from './anilist'

// ── Cache helpers ─────────────────────────────────────────────────────────────

const cache = new Map()
const CACHE_TTL = 5 * 60 * 1000 // 5 minutes

const cached = async (key, fn) => {
  const hit = cache.get(key)
  if (hit && Date.now() - hit.ts < CACHE_TTL) return hit.data
  const data = await fn()
  cache.set(key, { data, ts: Date.now() })
  return data
}

// ── Source normalization ──────────────────────────────────────────────────────

const normalizeMDex = (m) => ({
  ...m,
  source: 'mangadex',
  sourceId: m.id,
  uniqueKey: `mdex-${m.id}`
})

const normalizeAL = (m) => {
  if (!m || !m.alId) return null
  return { ...m, source: 'anilist', sourceId: m.alId, uniqueKey: `al-${m.alId}` }
}

const normalizeJikan = (m) => ({
  ...m,
  source: 'jikan',
  sourceId: m.malId,
  uniqueKey: `jk-${m.malId}`
})

// ── Public API ────────────────────────────────────────────────────────────────

/** Home page — trending MangaDex + trending AniList merged */
export const getHomeFeed = async () => {
  const [mdex, al, jk] = await Promise.allSettled([
    cached('home-mdex-trending', () => mangadex.getTrendingManga(12)),
    cached('home-al-trending', () => anilist.getTrendingManga(1, 6)),
    cached('home-jikan-top', () => jikan.getTopManga(1, 'bypopularity'))
  ])

  return {
    trendingMangaDex: mdex.status === 'fulfilled'
      ? mdex.value.map(normalizeMDex).filter(Boolean) : [],
    trendingAniList: al.status === 'fulfilled'
      ? al.value.data.map(normalizeAL).filter(Boolean) : [],
    popularJikan: jk.status === 'fulfilled'
      ? jk.value.data.slice(0, 8).map(normalizeJikan).filter(Boolean) : []
  }
}

/** Latest updates — MangaDex only (has chapter feed) */
export const getLatestUpdates = async (limit = 20, offset = 0) => {
  const res = await mangadex.getLatestManga(limit, offset)
  return { ...res, data: res.data.map(normalizeMDex) }
}

/** Popular — combined MangaDex + AniList */
export const getPopular = async (page = 1) => {
  const limit = 18
  const offset = (page - 1) * limit
  const [mdex, al] = await Promise.allSettled([
    cached(`popular-mdex-${page}`, () => mangadex.getPopularManga(limit, offset)),
    cached(`popular-al-${page}`, () => anilist.getPopularManga(page, 6))
  ])
  const mdexItems = mdex.status === 'fulfilled' ? mdex.value.data.map(normalizeMDex).filter(Boolean) : []
  const alItems = al.status === 'fulfilled' ? al.value.data.map(normalizeAL).filter(Boolean) : []
  return {
    data: [...mdexItems, ...alItems],
    total: mdex.status === 'fulfilled' ? mdex.value.total : 0
  }
}

/** Search — MangaDex primary, AniList fallback if <3 results */
export const search = async (query, filters = {}, page = 1) => {
  const limit = 20
  const offset = (page - 1) * limit

  if (!query?.trim()) {
    return getLatestUpdates(limit, offset)
  }

  const [mdexRes, alRes] = await Promise.allSettled([
    mangadex.searchManga(query, filters, limit, offset),
    anilist.searchAniList(query, page, 8)
  ])

  const mdexItems = mdexRes.status === 'fulfilled'
    ? mdexRes.value.data.map(normalizeMDex).filter(Boolean) : []
  const alItems = alRes.status === 'fulfilled'
    ? alRes.value.data.map(normalizeAL).filter(Boolean) : []

  // Deduplicate by title similarity
  const seen = new Set(mdexItems.map(m => m.title?.toLowerCase()).filter(Boolean))
  const uniqueAL = alItems.filter(m => m?.title && !seen.has(m.title.toLowerCase()))

  return {
    data: [...mdexItems, ...uniqueAL],
    total: mdexRes.status === 'fulfilled' ? mdexRes.value.total : alItems.length,
    offset
  }
}

/** Manga detail — try MangaDex first, fall back to AniList */
export const getMangaDetail = async (id, source = 'mangadex') => {
  if (source === 'mangadex') {
    const manga = await mangadex.getMangaById(id)
    if (!manga || !manga.id) {
      const err = new Error('Manga not found.')
      err.status = 404
      throw err
    }
    const stats = await mangadex.getMangaStatistics(id).catch(() => ({}))
    return { ...normalizeMDex(manga), statistics: stats }
  }
  if (source === 'anilist') {
    // Strip 'al-' prefix if present (e.g. 'al-177706' → 177706)
    const numericId = parseInt(String(id).replace(/^al-/, ''))
    if (!numericId || isNaN(numericId)) {
      const err = new Error('Manga not found on AniList.')
      err.status = 404
      throw err
    }
    // getAniListMangaById already throws on null Media
    const manga = await anilist.getAniListMangaById(numericId)
    if (!manga) {
      const err = new Error('Manga not found on AniList.')
      err.status = 404
      throw err
    }
    return normalizeAL(manga)
  }
  if (source === 'jikan') {
    // Strip 'jikan-' prefix if present (e.g. 'jikan-121496' → 121496)
    const numericId = parseInt(String(id).replace(/^jikan-/, ''))
    if (!numericId || isNaN(numericId)) {
      const err = new Error('Manga not found on MyAnimeList.')
      err.status = 404
      throw err
    }
    const manga = await jikan.getJikanMangaById(numericId)
    if (!manga) {
      const err = new Error('Manga not found on MyAnimeList.')
      err.status = 404
      throw err
    }
    return normalizeJikan(manga)
  }
  throw new Error(`Unknown source: ${source}`)
}

/** Chapters — MangaDex only */
export const getChapters = async (mangaId, lang = 'en', offset = 0) => {
  return mangadex.getMangaChapters(mangaId, 100, offset, lang)
}

/** Chapter pages — MangaDex only */
export const getPages = async (chapterId) => {
  return mangadex.getChapterPages(chapterId)
}

/** Bulk fetch archived manga */
export const getArchivedManga = async (ids) => {
  if (!ids?.length) return []
  const mdexIds = ids.filter(i => !i.startsWith('al-') && !i.startsWith('jk-'))
  const results = await mangadex.getMangaByIds(mdexIds)
  return results.map(normalizeMDex)
}

/**
 * Personalized recommendations based on reading history.
 * Strategy:
 *  1. For AniList manga in history → fetch their AniList recommendations
 *  2. For MangaDex manga in history → search by title for similar titles
 *  3. Pad remaining slots with AniList trending (filtered)
 */
export const getPersonalizedRecommendations = async (history = []) => {
  // Deduplicate history entries by manga id
  const seen = new Set()
  const unique = []
  for (const h of history) {
    if (!seen.has(h.id)) { seen.add(h.id); unique.push(h) }
    if (unique.length >= 10) break
  }
  if (!unique.length) return []

  const readIds = new Set(unique.map(h => h.id))
  const results = []
  const finalIds = new Set()

  const push = (m) => {
    if (m && !finalIds.has(m.id) && !readIds.has(m.id)) {
      finalIds.add(m.id)
      results.push(m)
    }
  }

  // 1. AniList → pull direct recommendations per read manga (up to 3)
  const alItems = unique
    .filter(h => h.source === 'anilist' || String(h.id).startsWith('al-'))
    .slice(0, 3)

  if (alItems.length) {
    const fetches = alItems.map(h => {
      const numId = parseInt(String(h.id).replace(/^al-/, ''))
      return numId ? anilist.getALRecommendationsById(numId) : Promise.resolve([])
    })
    const settled = await Promise.allSettled(fetches)
    for (const r of settled) {
      if (r.status === 'fulfilled') {
        r.value.map(normalizeAL).filter(Boolean).forEach(push)
      }
    }
  }

  // 2. MangaDex → title-based similarity search (up to 2)
  const mdexItems = unique
    .filter(h => !String(h.id).startsWith('al-') && !String(h.id).startsWith('jikan-') && h.title)
    .slice(0, 2)

  if (mdexItems.length && results.length < 8) {
    const fetches = mdexItems.map(h => mangadex.searchManga(h.title, {}, 8, 0))
    const settled = await Promise.allSettled(fetches)
    for (const r of settled) {
      if (r.status === 'fulfilled') {
        r.value.data.map(normalizeMDex).forEach(push)
      }
    }
  }

  // 3. Top-up with AniList trending if still not enough
  if (results.length < 6) {
    try {
      const trending = await cached('rec-al-trending', () => anilist.getTrendingManga(1, 18))
      trending.data.map(normalizeAL).filter(Boolean).forEach(push)
    } catch {}
  }

  return results.slice(0, 12)
}

/** Tags / genres */
export const getTags = async () => {
  const [mdexTags, alGenres] = await Promise.allSettled([
    cached('tags-mdex', () => mangadex.getTagList()),
    cached('tags-jikan', () => jikan.getGenres())
  ])
  return {
    mangadexTags: mdexTags.status === 'fulfilled' ? mdexTags.value : [],
    jikanGenres: alGenres.status === 'fulfilled' ? alGenres.value : []
  }
}

/** Top rated — AniList */
export const getTopRated = async (page = 1) => {
  const res = await anilist.getTopRatedManga(page, 20)
  return { ...res, data: res.data.map(normalizeAL) }
}

/** Genre browse — AniList */
export const browseGenre = async (genre, page = 1) => {
  const res = await anilist.getMangaByGenre(genre, page, 20)
  return { ...res, data: res.data.map(normalizeAL) }
}

export default {
  getHomeFeed, getLatestUpdates, getPopular, search,
  getMangaDetail, getChapters, getPages, getArchivedManga,
  getTags, getTopRated, browseGenre, getPersonalizedRecommendations
}
