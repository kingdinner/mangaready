import axios from 'axios'

const BASE = 'https://api.mangadex.org'
const COVER_BASE = 'https://uploads.mangadex.org/covers'
const UPLOADS_BASE = 'https://uploads.mangadex.org'

const client = axios.create({
  baseURL: BASE,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' }
})

// ── Utility helpers ──────────────────────────────────────────────────────────

export const getCoverUrl = (mangaId, filename, size = 256) => {
  if (!mangaId || !filename) return '/placeholder.jpg'
  return `${COVER_BASE}/${mangaId}/${filename}.${size}.jpg`
}

export const extractCover = (manga, relationships = []) => {
  const rels = relationships.length ? relationships : (manga.relationships || [])
  const cover = rels.find(r => r.type === 'cover_art')
  if (!cover?.attributes?.fileName) return '/placeholder.jpg'
  return getCoverUrl(manga.id, cover.attributes.fileName)
}

export const extractTitle = (attributes, preferLang = 'en') => {
  if (!attributes?.title) return 'Unknown Title'
  return (
    attributes.title[preferLang] ||
    attributes.title['en'] ||
    Object.values(attributes.title)[0] ||
    'Unknown Title'
  )
}

export const extractAltTitle = (attributes, preferLang = 'en') => {
  const alts = attributes?.altTitles || []
  for (const alt of alts) {
    if (alt[preferLang]) return alt[preferLang]
  }
  return ''
}

export const extractDescription = (attributes, preferLang = 'en') => {
  if (!attributes?.description) return 'No description available.'
  return (
    attributes.description[preferLang] ||
    attributes.description['en'] ||
    Object.values(attributes.description)[0] ||
    'No description available.'
  )
}

export const extractAuthor = (relationships = []) => {
  const author = relationships.find(r => r.type === 'author')
  return author?.attributes?.name || 'Unknown Author'
}

export const extractArtist = (relationships = []) => {
  const artist = relationships.find(r => r.type === 'artist')
  return artist?.attributes?.name || ''
}

export const formatManga = (manga) => ({
  id: manga.id,
  title: extractTitle(manga.attributes),
  altTitle: extractAltTitle(manga.attributes),
  description: extractDescription(manga.attributes),
  cover: extractCover(manga),
  status: manga.attributes?.status || 'unknown',
  year: manga.attributes?.year || null,
  contentRating: manga.attributes?.contentRating || 'safe',
  tags: (manga.attributes?.tags || []).map(t => ({
    id: t.id,
    name: extractTitle(t.attributes)
  })),
  author: extractAuthor(manga.relationships || []),
  artist: extractArtist(manga.relationships || []),
  lastChapter: manga.attributes?.lastChapter || null,
  lastVolume: manga.attributes?.lastVolume || null,
  availableTranslatedLanguages: manga.attributes?.availableTranslatedLanguages || []
})

// ── Manga endpoints ──────────────────────────────────────────────────────────

export const getPopularManga = async (limit = 20, offset = 0) => {
  const { data } = await client.get('/manga', {
    params: {
      limit, offset,
      orderBy: 'followedCount',
      order: { followedCount: 'desc' },
      includes: ['cover_art', 'author', 'artist'],
      availableTranslatedLanguage: ['en'],
      contentRating: ['safe', 'suggestive'],
      hasAvailableChapters: true
    }
  })
  return {
    data: data.data.map(formatManga),
    total: data.total,
    offset: data.offset,
    limit: data.limit
  }
}

export const getLatestManga = async (limit = 20, offset = 0) => {
  const { data } = await client.get('/manga', {
    params: {
      limit, offset,
      order: { latestUploadedChapter: 'desc' },
      includes: ['cover_art', 'author', 'artist'],
      availableTranslatedLanguage: ['en'],
      contentRating: ['safe', 'suggestive'],
      hasAvailableChapters: true
    }
  })
  return {
    data: data.data.map(formatManga),
    total: data.total,
    offset: data.offset
  }
}

export const searchManga = async (query, filters = {}, limit = 20, offset = 0) => {
  const params = {
    limit, offset,
    title: query || undefined,
    includes: ['cover_art', 'author', 'artist'],
    availableTranslatedLanguage: ['en'],
    contentRating: ['safe', 'suggestive'],
    order: { relevance: 'desc' },
    ...filters
  }
  const { data } = await client.get('/manga', { params })
  return {
    data: data.data.map(formatManga),
    total: data.total,
    offset: data.offset
  }
}

export const getMangaById = async (id) => {
  const { data } = await client.get(`/manga/${id}`, {
    params: { includes: ['cover_art', 'author', 'artist'] }
  })
  return formatManga(data.data)
}

export const getMangaChapters = async (mangaId, limit = 100, offset = 0, lang = 'en') => {
  const { data } = await client.get(`/manga/${mangaId}/feed`, {
    params: {
      limit, offset,
      translatedLanguage: [lang],
      order: { chapter: 'asc', volume: 'asc' },
      includes: ['scanlation_group'],
      contentRating: ['safe', 'suggestive', 'erotica', 'pornographic']
    }
  })
  return {
    data: data.data.map(ch => ({
      id: ch.id,
      chapter: ch.attributes?.chapter || '0',
      volume: ch.attributes?.volume || null,
      title: ch.attributes?.title || `Chapter ${ch.attributes?.chapter}`,
      pages: ch.attributes?.pages || 0,
      publishAt: ch.attributes?.publishAt,
      translatedLanguage: ch.attributes?.translatedLanguage,
      scanlationGroup: ch.relationships?.find(r => r.type === 'scanlation_group')?.attributes?.name || 'Unknown'
    })),
    total: data.total
  }
}

export const getChapterPages = async (chapterId) => {
  const { data } = await client.get(`/at-home/server/${chapterId}`)
  const { baseUrl, chapter } = data
  const { hash, data: pages, dataSaver } = chapter
  return {
    baseUrl,
    hash,
    pages: pages.map(p => `${baseUrl}/data/${hash}/${p}`),
    dataSaverPages: dataSaver.map(p => `${baseUrl}/data-saver/${hash}/${p}`)
  }
}

export const getMangaStatistics = async (mangaId) => {
  try {
    const { data } = await client.get(`/statistics/manga/${mangaId}`)
    return data.statistics?.[mangaId] || {}
  } catch {
    return {}
  }
}

export const getTrendingManga = async (limit = 10) => {
  const { data } = await client.get('/manga', {
    params: {
      limit,
      order: { rating: 'desc' },
      includes: ['cover_art', 'author', 'artist'],
      availableTranslatedLanguage: ['en'],
      contentRating: ['safe', 'suggestive'],
      hasAvailableChapters: true
    }
  })
  return data.data.map(formatManga)
}

export const getMangaByIds = async (ids) => {
  if (!ids?.length) return []
  const { data } = await client.get('/manga', {
    params: {
      ids,
      limit: ids.length,
      includes: ['cover_art', 'author', 'artist']
    }
  })
  return data.data.map(formatManga)
}

export const getTagList = async () => {
  const { data } = await client.get('/manga/tag')
  return data.data.map(t => ({
    id: t.id,
    name: extractTitle(t.attributes),
    group: t.attributes?.group
  }))
}

export default {
  getPopularManga, getLatestManga, searchManga, getMangaById,
  getMangaChapters, getChapterPages, getMangaStatistics,
  getTrendingManga, getMangaByIds, getTagList,
  getCoverUrl, extractCover, extractTitle, formatManga
}
