import api from '../axios'
import { API_ENDPOINTS } from '../endpoints'
import type { UniversalSearchResponse } from '../../types/portalDtos'

export interface UniversalSearchParams {
  q: string
  lang?: string
  types?: string[]
  page?: number
  size?: number
}

export const searchService = {
  // Universal search (GET /search?q&lang&types&page&size)
  // `types` is serialized comma-separated per OpenAPI spec (e.g. "content,doctors").
  search: async ({
    q,
    lang = 'az',
    types,
    page = 0,
    size = 10,
  }: UniversalSearchParams): Promise<UniversalSearchResponse> => {
    const queryParams: Record<string, string | number> = {
      q,
      lang,
      page,
      size,
    }
    if (types && types.length > 0) {
      queryParams.types = types.join(',')
    }

    const response = await api.get<UniversalSearchResponse>(API_ENDPOINTS.SEARCH.BASE, {
      params: queryParams,
    })
    return response.data ?? { query: q, results: {} }
  },

  // List available search types (GET /search/types)
  getTypes: async (): Promise<string[]> => {
    const response = await api.get<string[]>(API_ENDPOINTS.SEARCH.TYPES)
    return Array.isArray(response.data) ? response.data : []
  },
}
