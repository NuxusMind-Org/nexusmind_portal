import api from '../axios'
import { API_ENDPOINTS } from '../endpoints'
import { resolveMediaUrl, resolveMediaUrls } from '../../utils/mediaUrl'
import type {
  XeberRequestDto,
  XeberResponseDto,
  MeqaleRequestDto,
  MeqaleResponseDto,
  BlogRequest,
  BlogResponse,
  GalleryItemRequest,
  GalleryItemResponse,
  PageableParams,
  Page,
} from '../../types/portalDtos'

/**
 * Normalizes backend responses that may return either a direct JSON Array `T[]`
 * or a Spring Data Page object `{ content: T[] }`.
 */
function normalizeListResponse<T>(data: any): T[] {
  if (Array.isArray(data)) {
    return data
  }
  if (data && Array.isArray(data.content)) {
    return data.content
  }
  return []
}

function normalizePageResponse<T>(page: Page<T>, normalizer: (item: T) => T): Page<T> {
  if (!page || !Array.isArray(page.content)) return page
  return {
    ...page,
    content: page.content.map(normalizer),
  }
}

function normalizeXeber(item: XeberResponseDto): XeberResponseDto {
  if (!item) return item
  const resolvedImages = resolveMediaUrls(item.imageUrl)
  return {
    ...item,
    imageUrl: resolvedImages.length > 0 ? resolvedImages : undefined,
  }
}

function normalizeMeqale(item: MeqaleResponseDto): MeqaleResponseDto {
  if (!item) return item
  return {
    ...item,
    imageUrl: resolveMediaUrl(item.imageUrl) || undefined,
  }
}

function normalizeBlog(item: BlogResponse): BlogResponse {
  if (!item) return item
  const resolvedImages = resolveMediaUrls(item.imageUrl)
  return {
    ...item,
    imageUrl: resolvedImages.length > 0 ? resolvedImages : undefined,
    coverImage: resolveMediaUrl(item.coverImage) || undefined,
  }
}

function normalizeGalleryItem(item: GalleryItemResponse): GalleryItemResponse {
  if (!item) return item
  return {
    ...item,
    thumbnailUrl: resolveMediaUrl(item.thumbnailUrl) || undefined,
    mediaUrl: resolveMediaUrl(item.mediaUrl) || undefined,
    imageUrl: resolveMediaUrl(item.imageUrl) || undefined,
  }
}

export const contentService = {
  // --- XEBER (NEWS) ---
  getAllXeber: async (params?: PageableParams): Promise<XeberResponseDto[]> => {
    const response = await api.get<any>(API_ENDPOINTS.XEBER.BASE, { params })
    return normalizeListResponse<XeberResponseDto>(response.data).map(normalizeXeber)
  },
  getXeberById: async (id: number | string): Promise<XeberResponseDto> => {
    const response = await api.get<XeberResponseDto>(API_ENDPOINTS.XEBER.BY_ID(id))
    return normalizeXeber(response.data)
  },
  createXeber: async (data: XeberRequestDto): Promise<XeberResponseDto> => {
    const response = await api.post<XeberResponseDto>(API_ENDPOINTS.XEBER.BASE, data)
    return normalizeXeber(response.data)
  },
  updateXeber: async (id: number | string, data: XeberRequestDto): Promise<XeberResponseDto> => {
    const response = await api.put<XeberResponseDto>(API_ENDPOINTS.XEBER.BY_ID(id), data)
    return normalizeXeber(response.data)
  },
  deleteXeber: async (id: number | string): Promise<void> => {
    await api.delete(API_ENDPOINTS.XEBER.BY_ID(id))
  },
  searchXeber: async (keyword: string, params?: PageableParams): Promise<Page<XeberResponseDto>> => {
    const response = await api.get<Page<XeberResponseDto>>(API_ENDPOINTS.XEBER.SEARCH, {
      params: { keyword, ...params },
    })
    return normalizePageResponse(response.data, normalizeXeber)
  },
  getXeberByCategory: async (category: string, params?: PageableParams): Promise<Page<XeberResponseDto>> => {
    const response = await api.get<Page<XeberResponseDto>>(API_ENDPOINTS.XEBER.CATEGORY(category), {
      params,
    })
    return normalizePageResponse(response.data, normalizeXeber)
  },
  getAllXeberForAdmin: async (params?: PageableParams): Promise<Page<XeberResponseDto>> => {
    const response = await api.get<Page<XeberResponseDto>>(API_ENDPOINTS.XEBER.ADMIN_ALL, {
      params,
    })
    return normalizePageResponse(response.data, normalizeXeber)
  },

  // --- MEQALE (ARTICLES) ---
  getAllMeqale: async (params?: PageableParams): Promise<MeqaleResponseDto[]> => {
    const response = await api.get<any>(API_ENDPOINTS.MEQALE.BASE, { params })
    return normalizeListResponse<MeqaleResponseDto>(response.data).map(normalizeMeqale)
  },
  getMeqaleById: async (id: number | string): Promise<MeqaleResponseDto> => {
    const response = await api.get<MeqaleResponseDto>(API_ENDPOINTS.MEQALE.BY_ID(id))
    return normalizeMeqale(response.data)
  },
  createMeqale: async (data: MeqaleRequestDto): Promise<MeqaleResponseDto> => {
    const response = await api.post<MeqaleResponseDto>(API_ENDPOINTS.MEQALE.BASE, data)
    return normalizeMeqale(response.data)
  },
  updateMeqale: async (id: number | string, data: MeqaleRequestDto): Promise<MeqaleResponseDto> => {
    const response = await api.put<MeqaleResponseDto>(API_ENDPOINTS.MEQALE.BY_ID(id), data)
    return normalizeMeqale(response.data)
  },
  deleteMeqale: async (id: number | string): Promise<void> => {
    await api.delete(API_ENDPOINTS.MEQALE.BY_ID(id))
  },
  searchMeqale: async (keyword: string, params?: PageableParams): Promise<Page<MeqaleResponseDto>> => {
    const response = await api.get<Page<MeqaleResponseDto>>(API_ENDPOINTS.MEQALE.SEARCH, {
      params: { keyword, ...params },
    })
    return normalizePageResponse(response.data, normalizeMeqale)
  },
  getMeqaleByCategory: async (category: string, params?: PageableParams): Promise<Page<MeqaleResponseDto>> => {
    const response = await api.get<Page<MeqaleResponseDto>>(API_ENDPOINTS.MEQALE.CATEGORY(category), {
      params,
    })
    return normalizePageResponse(response.data, normalizeMeqale)
  },
  getAllMeqaleForAdmin: async (params?: PageableParams): Promise<Page<MeqaleResponseDto>> => {
    const response = await api.get<Page<MeqaleResponseDto>>(API_ENDPOINTS.MEQALE.ADMIN_ALL, {
      params,
    })
    return normalizePageResponse(response.data, normalizeMeqale)
  },

  // --- BLOG ---
  getAllBlogs: async (params?: PageableParams): Promise<BlogResponse[]> => {
    const response = await api.get<any>(API_ENDPOINTS.BLOG.BASE, { params })
    return normalizeListResponse<BlogResponse>(response.data).map(normalizeBlog)
  },
  getBlogById: async (id: number | string): Promise<BlogResponse> => {
    const response = await api.get<BlogResponse>(API_ENDPOINTS.BLOG.BY_ID(id))
    return normalizeBlog(response.data)
  },
  createBlog: async (data: BlogRequest): Promise<BlogResponse> => {
    const response = await api.post<BlogResponse>(API_ENDPOINTS.BLOG.BASE, data)
    return normalizeBlog(response.data)
  },
  updateBlog: async (id: number | string, data: BlogRequest): Promise<BlogResponse> => {
    const response = await api.put<BlogResponse>(API_ENDPOINTS.BLOG.BY_ID(id), data)
    return normalizeBlog(response.data)
  },
  deleteBlog: async (id: number | string): Promise<void> => {
    await api.delete(API_ENDPOINTS.BLOG.BY_ID(id))
  },
  searchBlogs: async (keyword: string, params?: PageableParams): Promise<Page<BlogResponse>> => {
    const response = await api.get<Page<BlogResponse>>(API_ENDPOINTS.BLOG.SEARCH, {
      params: { keyword, ...params },
    })
    return normalizePageResponse(response.data, normalizeBlog)
  },
  getBlogsByCategory: async (category: string, params?: PageableParams): Promise<Page<BlogResponse>> => {
    const response = await api.get<Page<BlogResponse>>(API_ENDPOINTS.BLOG.CATEGORY(category), {
      params,
    })
    return normalizePageResponse(response.data, normalizeBlog)
  },

  // --- GALLERY ---
  getGalleryPage: async (params?: { category?: string; sort?: string; page?: number; size?: number }): Promise<Page<GalleryItemResponse>> => {
    const response = await api.get<Page<GalleryItemResponse>>(API_ENDPOINTS.GALLERY.BASE, { params })
    return normalizePageResponse(response.data, normalizeGalleryItem)
  },
  getGalleryItems: async (params?: { category?: string; sort?: string; page?: number; size?: number }): Promise<GalleryItemResponse[]> => {
    const response = await api.get<unknown>(API_ENDPOINTS.GALLERY.BASE, { params })
    return normalizeListResponse<GalleryItemResponse>(response.data).map(normalizeGalleryItem)
  },
  createGalleryItem: async (data: GalleryItemRequest): Promise<GalleryItemResponse> => {
    const response = await api.post<GalleryItemResponse>(API_ENDPOINTS.GALLERY.BASE, data)
    return normalizeGalleryItem(response.data)
  },
  updateGalleryItem: async (id: number | string, data: GalleryItemRequest): Promise<GalleryItemResponse> => {
    const response = await api.put<GalleryItemResponse>(API_ENDPOINTS.GALLERY.BY_ID(id), data)
    return normalizeGalleryItem(response.data)
  },
  deleteGalleryItem: async (id: number | string): Promise<void> => {
    await api.delete(API_ENDPOINTS.GALLERY.BY_ID(id))
  },
}
