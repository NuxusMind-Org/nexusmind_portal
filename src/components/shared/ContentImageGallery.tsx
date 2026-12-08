import React, { useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight, Image as ImageIcon } from 'lucide-react'
import type { ImageResponseDto } from '../../types/portalDtos'
import { resolveMediaUrl, resolveMediaUrls } from '../../utils/mediaUrl'

export interface ContentImageGalleryProps {
  images?: ImageResponseDto[]
  fallbackUrl?: string | string[]
  title: string
  accentColor?: 'violet' | 'indigo' | 'purple' | 'emerald' | 'blue'
  emptyIcon?: React.ReactNode
  emptyLabel?: string
  variant?: 'hero' | 'contain'
  className?: string
}

export const ContentImageGallery: React.FC<ContentImageGalleryProps> = ({
  images,
  fallbackUrl,
  title,
  accentColor = 'violet',
  emptyIcon,
  emptyLabel,
  variant = 'hero',
  className = '',
}) => {
  const [selectedIndex, setSelectedIndex] = useState(0)
  const [brokenUrls, setBrokenUrls] = useState<Record<string, boolean>>({})

  const displayItems = useMemo(() => {
    if (images && images.length > 0) {
      const resolved = images
        .map((img) => ({ id: String(img.id), url: resolveMediaUrl(img.url) }))
        .filter((item) => Boolean(item.url))
      if (resolved.length > 0) return resolved
    }
    const resolvedFallbacks = resolveMediaUrls(fallbackUrl)
    if (resolvedFallbacks.length > 0) {
      return resolvedFallbacks.map((url, idx) => ({ id: `fallback-${idx}`, url }))
    }
    return []
  }, [images, fallbackUrl])

  const safeIndex =
    displayItems.length > 0 ? Math.min(selectedIndex, displayItems.length - 1) : 0
  const current = displayItems[safeIndex]

  const getAccentClasses = () => {
    switch (accentColor) {
      case 'indigo':
        return {
          ring: 'ring-2 ring-indigo-500 border-indigo-400',
          gradient: 'from-indigo-950/40 via-[#141521] to-[#10111a]',
          iconColor: 'text-indigo-400/40',
        }
      case 'purple':
        return {
          ring: 'ring-2 ring-purple-500 border-purple-400',
          gradient: 'from-purple-950/40 via-[#141521] to-[#10111a]',
          iconColor: 'text-purple-400/40',
        }
      case 'emerald':
        return {
          ring: 'ring-2 ring-emerald-500 border-emerald-400',
          gradient: 'from-emerald-950/40 via-[#141521] to-[#10111a]',
          iconColor: 'text-emerald-400/40',
        }
      case 'blue':
        return {
          ring: 'ring-2 ring-blue-500 border-blue-400',
          gradient: 'from-blue-950/40 via-[#141521] to-[#10111a]',
          iconColor: 'text-blue-400/40',
        }
      case 'violet':
      default:
        return {
          ring: 'ring-2 ring-violet-500 border-violet-400',
          gradient: 'from-violet-950/40 via-[#141521] to-[#10111a]',
          iconColor: 'text-violet-400/40',
        }
    }
  }

  const accent = getAccentClasses()

  if (!current) {
    return (
      <div
        className={`h-40 bg-gradient-to-br ${accent.gradient} flex flex-col items-center justify-center gap-2 ${accent.iconColor} ${className}`}
      >
        {emptyIcon || <ImageIcon className="w-16 h-16" />}
        {emptyLabel && <span className="text-xs font-semibold text-slate-500">{emptyLabel}</span>}
      </div>
    )
  }

  const handlePrev = () => {
    setSelectedIndex((prev) => (prev <= 0 ? displayItems.length - 1 : prev - 1))
  }

  const handleNext = () => {
    setSelectedIndex((prev) => (prev >= displayItems.length - 1 ? 0 : prev + 1))
  }

  return (
    <div className={`space-y-3 ${className}`}>
      {/* Primary Stage */}
      <div
        className={
          variant === 'contain'
            ? 'relative bg-[#090a10] min-h-[360px] flex items-center justify-center p-4 sm:p-6 overflow-hidden'
            : 'relative w-full h-72 sm:h-96 bg-[#0e0f19] overflow-hidden'
        }
      >
        {!brokenUrls[current.url] ? (
          <img
            src={current.url}
            alt={`${title} (${safeIndex + 1}/${displayItems.length})`}
            className={
              variant === 'contain'
                ? 'max-w-full max-h-[65vh] object-contain rounded-2xl shadow-2xl'
                : 'w-full h-full object-cover'
            }
            onError={() =>
              setBrokenUrls((prev) => ({ ...prev, [current.url]: true }))
            }
          />
        ) : (
          <div
            className={`w-full h-full min-h-[240px] bg-gradient-to-br ${accent.gradient} flex flex-col items-center justify-center gap-2 ${accent.iconColor}`}
          >
            {emptyIcon || <ImageIcon className="w-16 h-16" />}
            {emptyLabel && <span className="text-xs font-semibold text-slate-500">{emptyLabel}</span>}
          </div>
        )}

        {variant === 'hero' && (
          <div className="absolute inset-0 bg-gradient-to-t from-[#141521] via-transparent to-black/30 pointer-events-none" />
        )}

        {displayItems.length > 1 && (
          <>
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Əvvəlki şəkil"
              className="absolute left-3 top-1/2 -translate-y-1/2 p-2.5 rounded-full bg-black/65 hover:bg-black/90 text-white backdrop-blur-md transition-all cursor-pointer shadow-lg"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label="Növbəti şəkil"
              className="absolute right-3 top-1/2 -translate-y-1/2 p-2.5 rounded-full bg-black/65 hover:bg-black/90 text-white backdrop-blur-md transition-all cursor-pointer shadow-lg"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
            <div className="absolute bottom-3 right-3 px-2.5 py-1 rounded-full bg-black/70 backdrop-blur-md text-xs font-bold text-white">
              {safeIndex + 1} / {displayItems.length}
            </div>
          </>
        )}
      </div>

      {/* Thumbnail Strip */}
      {displayItems.length > 1 && (
        <div className="px-4 sm:px-6 flex items-center gap-2.5 overflow-x-auto pb-1">
          {displayItems.map((img, idx) => (
            <button
              key={img.id}
              type="button"
              onClick={() => setSelectedIndex(idx)}
              aria-label={`Şəkil ${idx + 1} göstər`}
              className={`relative w-20 h-14 rounded-lg overflow-hidden shrink-0 border bg-[#0e0f19] flex items-center justify-center transition-all cursor-pointer ${
                idx === safeIndex
                  ? accent.ring
                  : 'border-[#2e3146] opacity-65 hover:opacity-100'
              }`}
            >
              {!brokenUrls[img.url] ? (
                <img
                  src={img.url}
                  alt={`${title} miniatür ${idx + 1}`}
                  className="w-full h-full object-cover"
                  onError={() =>
                    setBrokenUrls((prev) => ({ ...prev, [img.url]: true }))
                  }
                />
              ) : (
                <ImageIcon className="w-5 h-5 text-slate-500" />
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
