import axios from 'axios'

const BASE = 'https://graphql.anilist.co'

const client = axios.create({
  baseURL: BASE,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json', Accept: 'application/json' }
})

const query = async (gql, variables = {}) => {
  const { data } = await client.post('/', { query: gql, variables })
  // AniList returns errors array even when data is partially present
  // A 404 looks like: { errors: [{status:404}], data: { Media: null } }
  if (data.errors && (!data.data || Object.values(data.data).every(v => v === null))) {
    const status = data.errors[0]?.status
    const msg = data.errors[0]?.message || 'Not found'
    const err = new Error(msg)
    err.status = status
    throw err
  }
  return data.data
}

// ── Helpers ──────────────────────────────────────────────────────────────────

// Returns null for invalid/null media so callers can filter
export const formatAniListManga = (media) => {
  if (!media || !media.id) return null
  return formatAniListMangaRaw(media)
}

const formatAniListMangaRaw = (media) => ({
  id: `al-${media.id}`,
  alId: media.id,
  title: media.title?.english || media.title?.romaji || media.title?.native || 'Unknown',
  titleRomaji: media.title?.romaji,
  titleNative: media.title?.native,
  cover: media.coverImage?.extraLarge || media.coverImage?.large || '/placeholder.jpg',
  banner: media.bannerImage,
  description: (media.description || '').replace(/<[^>]*>/g, '').trim() || 'No description.',
  status: (media.status || '').toLowerCase(),
  score: media.averageScore,
  popularity: media.popularity,
  favourites: media.favourites,
  chapters: media.chapters,
  volumes: media.volumes,
  year: media.startDate?.year,
  genres: (media.genres || []).map((g, i) => ({ id: i, name: g })),
  tags: (media.tags || []).map(t => ({ id: t.id, name: t.name, rank: t.rank })),
  isAdult: media.isAdult || false,
  siteUrl: media.siteUrl,
  source: 'anilist'
})

// ── GraphQL fragments ────────────────────────────────────────────────────────

const MEDIA_FRAGMENT = `
  id
  title { english romaji native }
  coverImage { extraLarge large color }
  bannerImage
  description
  status
  averageScore
  popularity
  favourites
  chapters
  volumes
  startDate { year month day }
  genres
  tags { id name rank isMediaSpoiler }
  isAdult
  siteUrl
`

// ── Endpoints ────────────────────────────────────────────────────────────────

export const getTrendingManga = async (page = 1, perPage = 20) => {
  const gql = `
    query($page: Int, $perPage: Int) {
      Page(page: $page, perPage: $perPage) {
        pageInfo { total currentPage lastPage hasNextPage perPage }
        media(type: MANGA, sort: TRENDING_DESC, isAdult: false) {
          ${MEDIA_FRAGMENT}
        }
      }
    }
  `
  const data = await query(gql, { page, perPage })
  return {
    data: (data.Page.media || []).map(formatAniListManga).filter(Boolean),
    pageInfo: data.Page.pageInfo
  }
}

export const getPopularManga = async (page = 1, perPage = 20) => {
  const gql = `
    query($page: Int, $perPage: Int) {
      Page(page: $page, perPage: $perPage) {
        pageInfo { total currentPage lastPage hasNextPage perPage }
        media(type: MANGA, sort: POPULARITY_DESC, isAdult: false) {
          ${MEDIA_FRAGMENT}
        }
      }
    }
  `
  const data = await query(gql, { page, perPage })
  return {
    data: (data.Page.media || []).map(formatAniListManga).filter(Boolean),
    pageInfo: data.Page.pageInfo
  }
}

export const searchAniList = async (search, page = 1, perPage = 20, genres = []) => {
  const gql = `
    query($search: String, $page: Int, $perPage: Int, $genres: [String]) {
      Page(page: $page, perPage: $perPage) {
        pageInfo { total currentPage lastPage hasNextPage perPage }
        media(type: MANGA, search: $search, genre_in: $genres, isAdult: false, sort: SEARCH_MATCH) {
          ${MEDIA_FRAGMENT}
        }
      }
    }
  `
  const data = await query(gql, { search, page, perPage, genres: genres.length ? genres : null })
  return {
    data: (data.Page.media || []).map(formatAniListManga).filter(Boolean),
    pageInfo: data.Page.pageInfo
  }
}

export const getAniListMangaById = async (id) => {
  const gql = `
    query($id: Int) {
      Media(id: $id, type: MANGA) {
        ${MEDIA_FRAGMENT}
        characters(sort: ROLE, perPage: 6) {
          nodes { id name { full } image { large } }
        }
        recommendations(perPage: 6) {
          nodes {
            mediaRecommendation {
              id title { english romaji }
              coverImage { large }
              averageScore
            }
          }
        }
        staff(perPage: 4) {
          nodes { id name { full } image { large } }
          edges { role }
        }
      }
    }
  `
  const data = await query(gql, { id })
  const media = data.Media
  if (!media) {
    const err = new Error('Manga not found on AniList.')
    err.status = 404
    throw err
  }
  return {
    ...formatAniListManga(media),
    characters: (media.characters?.nodes || []).map(c => ({
      id: c.id, name: c.name?.full, image: c.image?.large
    })),
    recommendations: (media.recommendations?.nodes || [])
      .filter(n => n.mediaRecommendation)
      .map(n => ({
        id: `al-${n.mediaRecommendation.id}`,
        alId: n.mediaRecommendation.id,
        title: n.mediaRecommendation.title?.english || n.mediaRecommendation.title?.romaji,
        cover: n.mediaRecommendation.coverImage?.large,
        score: n.mediaRecommendation.averageScore
      })),
    staff: (media.staff?.nodes || []).map((s, i) => ({
      id: s.id, name: s.name?.full, image: s.image?.large,
      role: media.staff?.edges?.[i]?.role
    }))
  }
}

export const getTopRatedManga = async (page = 1, perPage = 20) => {
  const gql = `
    query($page: Int, $perPage: Int) {
      Page(page: $page, perPage: $perPage) {
        pageInfo { total currentPage lastPage hasNextPage }
        media(type: MANGA, sort: SCORE_DESC, isAdult: false, status: FINISHED) {
          ${MEDIA_FRAGMENT}
        }
      }
    }
  `
  const data = await query(gql, { page, perPage })
  return {
    data: (data.Page.media || []).map(formatAniListManga).filter(Boolean),
    pageInfo: data.Page.pageInfo
  }
}

/** Lightweight: fetch recommendations for a single media ID (used for personalized recs) */
export const getALRecommendationsById = async (id) => {
  const gql = `
    query($id: Int) {
      Media(id: $id, type: MANGA) {
        recommendations(perPage: 8, sort: RATING_DESC) {
          nodes {
            mediaRecommendation {
              id
              title { english romaji native }
              coverImage { extraLarge large }
              genres
              status
              averageScore
              chapters
              startDate { year }
              isAdult
              siteUrl
            }
          }
        }
      }
    }
  `
  const data = await query(gql, { id })
  if (!data.Media) return []
  return (data.Media.recommendations?.nodes || [])
    .filter(n => n.mediaRecommendation)
    .map(n => formatAniListManga(n.mediaRecommendation))
    .filter(Boolean)
}

export const getMangaByGenre = async (genre, page = 1, perPage = 20) => {
  const gql = `
    query($genre: String, $page: Int, $perPage: Int) {
      Page(page: $page, perPage: $perPage) {
        pageInfo { total currentPage lastPage hasNextPage }
        media(type: MANGA, genre: $genre, isAdult: false, sort: POPULARITY_DESC) {
          ${MEDIA_FRAGMENT}
        }
      }
    }
  `
  const data = await query(gql, { genre, page, perPage })
  return {
    data: (data.Page.media || []).map(formatAniListManga).filter(Boolean),
    pageInfo: data.Page.pageInfo
  }
}

export default {
  getTrendingManga, getPopularManga, searchAniList,
  getAniListMangaById, getALRecommendationsById,
  getTopRatedManga, getMangaByGenre, formatAniListManga
}
