import type { TitleDto } from '../types/portalDtos'
export type { TitleDto }

export interface MultilingualContent {
  az: string
  en: string
  ru: string
}

export type SupportedLanguage = 'az' | 'en' | 'ru'

export const SUPPORTED_LANGUAGES: { code: SupportedLanguage; label: string; flag: string }[] = [
  { code: 'az', label: 'Azərbaycan', flag: '🇦🇿' },
  { code: 'en', label: 'İngilis', flag: '🇬🇧' },
  { code: 'ru', label: 'Rus', flag: '🇷🇺' }
]

/**
 * Safely extracts a localized string from a TitleDto, generic Record<string, string>, or string.
 * Falls back across preferredLang -> az -> en -> ru -> first non-empty map entry -> ''
 */
export function getLocalizedTitle(
  title: TitleDto | Record<string, string> | string | undefined | null,
  preferredLang: string = 'az'
): string {
  if (!title) return ''
  if (typeof title === 'string') return title.trim()

  const map = title as Record<string, string | undefined>
  const langKey = preferredLang.toLowerCase()
  if (typeof map[langKey] === 'string' && map[langKey].trim()) {
    return map[langKey].trim()
  }
  if (typeof map.az === 'string' && map.az.trim()) return map.az.trim()
  if (typeof map.en === 'string' && map.en.trim()) return map.en.trim()
  if (typeof map.ru === 'string' && map.ru.trim()) return map.ru.trim()

  for (const val of Object.values(map)) {
    if (typeof val === 'string' && val.trim()) {
      return val.trim()
    }
  }
  return ''
}

/**
 * Safely extracts a localized string[] from a Record<string, string[]> or plain string[].
 * Falls back across preferredLang -> az -> en -> ru -> first non-empty array -> []
 */
export function getLocalizedStringList(
  value: Record<string, string[]> | string[] | undefined | null,
  preferredLang: string = 'az'
): string[] {
  if (!value) return []
  if (Array.isArray(value)) {
    return value.map((item) => (typeof item === 'string' ? item.trim() : '')).filter(Boolean)
  }

  const map = value as Record<string, string[] | undefined>
  const clean = (arr?: string[]) =>
    Array.isArray(arr)
      ? arr.map((item) => (typeof item === 'string' ? item.trim() : '')).filter(Boolean)
      : []

  const langKey = preferredLang.toLowerCase()
  const preferred = clean(map[langKey])
  if (preferred.length > 0) return preferred

  const az = clean(map.az)
  if (az.length > 0) return az

  const en = clean(map.en)
  if (en.length > 0) return en

  const ru = clean(map.ru)
  if (ru.length > 0) return ru

  for (const entry of Object.values(map)) {
    const cleaned = clean(entry)
    if (cleaned.length > 0) return cleaned
  }
  return []
}

/**
 * Factory for an empty TitleDto
 */
export function createEmptyTitleDto(): TitleDto {
  return { az: '', en: '', ru: '' }
}

/**
 * Factory for empty MultilingualContent
 */
export function createEmptyMultilingualContent(): MultilingualContent {
  return { az: '', en: '', ru: '' }
}

/**
 * Normalizes any existing title (string or TitleDto) into a valid TitleDto
 */
export function normalizeTitleDto(title: TitleDto | string | undefined | null): TitleDto {
  if (!title) return createEmptyTitleDto()
  if (typeof title === 'string') {
    return { az: title, en: '', ru: '' }
  }
  return {
    az: title.az || '',
    en: title.en || '',
    ru: title.ru || ''
  }
}

/**
 * Checks if a TitleDto has the required fields
 */
export function isTitleValid(title: TitleDto, requireAll: boolean = false): boolean {
  if (requireAll) {
    return !!(title.az?.trim() && title.en?.trim() && title.ru?.trim())
  }
  return !!(title.az?.trim() || title.en?.trim() || title.ru?.trim())
}
