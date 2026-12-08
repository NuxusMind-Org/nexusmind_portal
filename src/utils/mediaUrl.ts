const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || 'https://api.nexusmind.az'
).replace(/\/+$/, '')

const PENDING_PLACEHOLDER_SUFFIX = '/images/pending'

function encodePathSegmentSafe(segment: string): string {
  try {
    return encodeURIComponent(decodeURIComponent(segment))
  } catch {
    return encodeURIComponent(segment)
  }
}

/**
 * Resolves a backend media reference (bare filename, relative path, or absolute URL)
 * into a browser-loadable URL pointing to `${API_BASE_URL}/upload/{filename}`.
 *
 * Examples:
 * - "3f162ce6-acb8-4c5b-96c4-a8290ae8d1d5.webp" -> "https://api.nexusmind.az/upload/3f162ce6-acb8-4c5b-96c4-a8290ae8d1d5.webp"
 * - "/upload/abc.jpg"                           -> "https://api.nexusmind.az/upload/abc.jpg"
 * - "upload/abc.jpg"                            -> "https://api.nexusmind.az/upload/abc.jpg"
 * - "https://api.nexusmind.az/upload/abc.jpg"   -> "https://api.nexusmind.az/upload/abc.jpg"
 * - "blob:http://localhost:5173/..."            -> "blob:http://localhost:5173/..."
 * - "data:image/png;base64,..."                 -> "data:image/png;base64,..."
 * - "https://api.nexusmind.az/images/pending"   -> ""
 * - "" | null | undefined                       -> ""
 */
export function resolveMediaUrl(rawUrl?: string | null): string {
  if (!rawUrl) return ''
  const trimmed = rawUrl.trim()
  if (!trimmed) return ''

  // Ignore temporary placeholder URL used prior to Gallery multi-image upload
  if (trimmed.endsWith(PENDING_PLACEHOLDER_SUFFIX)) {
    return ''
  }

  // Already an absolute URL, protocol-relative URL, data URI, or blob URL
  if (/^(https?:\/\/|\/\/|data:|blob:)/i.test(trimmed)) {
    return trimmed
  }

  // Root-relative path from API origin (e.g. "/upload/abc.webp")
  if (trimmed.startsWith('/')) {
    return `${API_BASE_URL}${trimmed}`
  }

  // Relative path already starting with "upload/"
  if (/^upload\//i.test(trimmed)) {
    const rest = trimmed.slice('upload/'.length)
    const encodedRest = rest.split('/').map(encodePathSegmentSafe).join('/')
    return `${API_BASE_URL}/upload/${encodedRest}`
  }

  // Bare filename or relative key returned by /upload or /images/{ownerType}/{ownerId}
  const encodedPath = trimmed.split('/').map(encodePathSegmentSafe).join('/')
  return `${API_BASE_URL}/upload/${encodedPath}`
}

/**
 * Resolves either a string[] or a legacy single string into a clean array of browser-loadable URLs.
 */
export function resolveMediaUrls(rawUrls?: string[] | string | null): string[] {
  if (!rawUrls) return []
  const list = Array.isArray(rawUrls) ? rawUrls : [rawUrls]
  return list
    .map((entry) => (typeof entry === 'string' ? resolveMediaUrl(entry) : ''))
    .filter(Boolean)
}

/**
 * Returns the first resolved URL from a string[] or legacy single string, or ''.
 */
export function getPrimaryMediaUrl(rawUrls?: string[] | string | null): string {
  return resolveMediaUrls(rawUrls)[0] || ''
}
