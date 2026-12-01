import React, { useState, useRef, useMemo, useEffect, useId } from 'react'
import {
  UploadCloud,
  Trash2,
  Loader2,
  AlertCircle,
  ExternalLink,
  RotateCcw,
  X,
  Image as ImageIcon,
  Star,
} from 'lucide-react'
import { MAX_CONTENT_IMAGES } from '../../api/services/imageService'
import type { ImageOwnerType, ImageResponseDto } from '../../types/portalDtos'
import { resolveMediaUrl } from '../../utils/mediaUrl'

export interface MultiImageUploadInputProps {
  ownerType: ImageOwnerType
  existingImages: ImageResponseDto[]
  deletedImageIds: number[]
  onMarkDeleteExisting: (imageId: number) => void
  onUndoDeleteExisting?: (imageId: number) => void
  pendingFiles: File[]
  onPendingFilesChange: (files: File[]) => void
  isLoadingExisting?: boolean
  maxImages?: number
  maxSizeMB?: number
  label?: string
  accentColor?: 'violet' | 'indigo' | 'purple' | 'emerald' | 'blue'
  accept?: string
  disabled?: boolean
  required?: boolean
  helperText?: string
  className?: string
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export const MultiImageUploadInput: React.FC<MultiImageUploadInputProps> = ({
  ownerType,
  existingImages,
  deletedImageIds,
  onMarkDeleteExisting,
  onUndoDeleteExisting,
  pendingFiles,
  onPendingFilesChange,
  isLoadingExisting = false,
  maxImages = MAX_CONTENT_IMAGES,
  maxSizeMB = 10,
  label = 'Şəkillər',
  accentColor = 'violet',
  accept = 'image/jpeg,image/png,image/webp,image/gif,image/svg+xml',
  disabled = false,
  required = false,
  helperText,
  className = '',
}) => {
  const inputId = useId()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [noticeMessage, setNoticeMessage] = useState<string | null>(null)
  const [brokenExistingUrls, setBrokenExistingUrls] = useState<Record<string, boolean>>({})

  const visibleExisting = useMemo(
    () => existingImages.filter((img) => !deletedImageIds.includes(img.id)),
    [existingImages, deletedImageIds]
  )

  const markedDeleted = useMemo(
    () => existingImages.filter((img) => deletedImageIds.includes(img.id)),
    [existingImages, deletedImageIds]
  )

  const previewUrls = useMemo(
    () => pendingFiles.map((file) => URL.createObjectURL(file)),
    [pendingFiles]
  )

  useEffect(() => {
    return () => {
      previewUrls.forEach((url) => URL.revokeObjectURL(url))
    }
  }, [previewUrls])

  const totalActive = visibleExisting.length + pendingFiles.length
  const remainingSlots = Math.max(0, maxImages - totalActive)
  const isAtLimit = remainingSlots === 0

  const getAccentStyles = () => {
    switch (accentColor) {
      case 'indigo':
        return {
          dropzoneBorder: isDragging
            ? 'border-indigo-500 bg-indigo-500/10'
            : 'border-[#2e3146] hover:border-indigo-500/50',
          iconColor: 'text-indigo-400',
          badge: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
          primaryRing: 'border-indigo-500/60',
          primaryBadge: 'bg-indigo-600 text-white',
        }
      case 'purple':
        return {
          dropzoneBorder: isDragging
            ? 'border-purple-500 bg-purple-500/10'
            : 'border-[#2e3146] hover:border-purple-500/50',
          iconColor: 'text-purple-400',
          badge: 'bg-purple-500/15 text-purple-300 border-purple-500/30',
          primaryRing: 'border-purple-500/60',
          primaryBadge: 'bg-purple-600 text-white',
        }
      case 'emerald':
        return {
          dropzoneBorder: isDragging
            ? 'border-emerald-500 bg-emerald-500/10'
            : 'border-[#2e3146] hover:border-emerald-500/50',
          iconColor: 'text-emerald-400',
          badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
          primaryRing: 'border-emerald-500/60',
          primaryBadge: 'bg-emerald-600 text-white',
        }
      case 'blue':
        return {
          dropzoneBorder: isDragging
            ? 'border-blue-500 bg-blue-500/10'
            : 'border-[#2e3146] hover:border-blue-500/50',
          iconColor: 'text-blue-400',
          badge: 'bg-blue-500/15 text-blue-300 border-blue-500/30',
          primaryRing: 'border-blue-500/60',
          primaryBadge: 'bg-blue-600 text-white',
        }
      case 'violet':
      default:
        return {
          dropzoneBorder: isDragging
            ? 'border-violet-500 bg-violet-500/10'
            : 'border-[#2e3146] hover:border-violet-500/50',
          iconColor: 'text-violet-400',
          badge: 'bg-violet-500/15 text-violet-300 border-violet-500/30',
          primaryRing: 'border-violet-500/60',
          primaryBadge: 'bg-violet-600 text-white',
        }
    }
  }

  const styles = getAccentStyles()

  const addFiles = (incomingList: FileList | File[]) => {
    setNoticeMessage(null)
    const incoming = Array.from(incomingList)
    if (incoming.length === 0) return

    if (remainingSlots <= 0) {
      setNoticeMessage(
        `Maksimum ${maxImages} şəkil limitinə çatılıb. Yeni şəkil əlavə etmək üçün mövcud şəkillərdən birini silin.`
      )
      return
    }

    const errors: string[] = []
    const validFiles: File[] = []

    for (const file of incoming) {
      if (!file.type.startsWith('image/')) {
        errors.push(`"${file.name}" düzgün şəkil faylı deyil.`)
        continue
      }
      if (file.size > maxSizeMB * 1024 * 1024) {
        errors.push(`"${file.name}" maksimum ${maxSizeMB} MB həddini aşır.`)
        continue
      }
      validFiles.push(file)
    }

    const accepted = validFiles.slice(0, remainingSlots)
    if (validFiles.length > remainingSlots) {
      errors.push(
        `Maksimum ${maxImages} şəkil yükləyə bilərsiniz. Yalnız ilk ${remainingSlots} şəkil əlavə edildi.`
      )
    }

    if (accepted.length > 0) {
      onPendingFilesChange([...pendingFiles, ...accepted])
    }

    if (errors.length > 0) {
      setNoticeMessage(errors.join(' '))
    }
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      addFiles(e.target.files)
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (!disabled && !isAtLimit) {
      setIsDragging(true)
    }
  }

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)
    if (disabled) return
    if (e.dataTransfer.files?.length) {
      addFiles(e.dataTransfer.files)
    }
  }

  const handleRemovePending = (index: number) => {
    setNoticeMessage(null)
    onPendingFilesChange(pendingFiles.filter((_, idx) => idx !== index))
  }

  const handleRestoreDeleted = (imageId: number) => {
    if (!onUndoDeleteExisting) return
    if (totalActive >= maxImages) {
      setNoticeMessage(
        `Bu şəkli geri qaytarmaq üçün əvvəlcə seçilmiş şəkillərdən birini silin (maks. ${maxImages}).`
      )
      return
    }
    setNoticeMessage(null)
    onUndoDeleteExisting(imageId)
  }

  return (
    <div className={`space-y-3 ${className}`}>
      {/* Header Label & Capacity Counter */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <label htmlFor={inputId} className="text-sm font-semibold text-slate-200">
            {label} {required && <span className="text-rose-400">*</span>}
          </label>
          <span className={`text-[11px] px-2.5 py-0.5 rounded-full border font-mono ${styles.badge}`}>
            {ownerType}
          </span>
        </div>

        <span
          className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${
            isAtLimit
              ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
              : 'bg-[#1b1c2b] text-slate-300 border-[#2e3146]'
          }`}
        >
          {totalActive} / {maxImages} şəkil
        </span>
      </div>

      {/* Hidden Multi-File Input */}
      <input
        id={inputId}
        ref={fileInputRef}
        type="file"
        multiple
        accept={accept}
        disabled={disabled || isAtLimit}
        onChange={handleFileChange}
        className="hidden"
      />

      {/* Loading Existing Images State */}
      {isLoadingExisting && (
        <div className="p-4 rounded-xl bg-[#171827] border border-[#2e3146] flex items-center gap-2.5 text-xs text-slate-300">
          <Loader2 className={`w-4 h-4 animate-spin ${styles.iconColor}`} />
          <span>Mövcud şəkillər yüklənir...</span>
        </div>
      )}

      {/* Existing + Pending Thumbnail Grid */}
      {(visibleExisting.length > 0 || pendingFiles.length > 0) && (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
          {/* Existing Server Images */}
          {visibleExisting.map((img, idx) => {
            const isPrimary = idx === 0
            const resolvedUrl = resolveMediaUrl(img.url)
            return (
              <div
                key={`existing-${img.id}`}
                className={`relative rounded-xl overflow-hidden bg-[#171827] border group flex flex-col ${
                  isPrimary ? styles.primaryRing : 'border-[#2e3146]'
                }`}
              >
                <div className="aspect-[4/3] w-full bg-[#0e0f19] relative overflow-hidden flex items-center justify-center">
                  {resolvedUrl && !brokenExistingUrls[resolvedUrl] ? (
                    <img
                      src={resolvedUrl}
                      alt={`Şəkil ${idx + 1}`}
                      className="w-full h-full object-cover"
                      onError={() =>
                        setBrokenExistingUrls((prev) => ({ ...prev, [resolvedUrl]: true }))
                      }
                    />
                  ) : (
                    <ImageIcon className="w-6 h-6 text-slate-500" />
                  )}

                  {/* Top Left Badges */}
                  <div className="absolute top-1.5 left-1.5 flex items-center gap-1">
                    {isPrimary && (
                      <span
                        className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider flex items-center gap-0.5 shadow ${styles.primaryBadge}`}
                      >
                        <Star className="w-2.5 h-2.5 fill-current" />
                        <span>Əsas</span>
                      </span>
                    )}
                    <span className="px-1.5 py-0.5 rounded bg-black/70 text-[9px] font-semibold text-emerald-300 backdrop-blur-sm">
                      Yüklənib
                    </span>
                  </div>

                  {/* Hover Action Overlay */}
                  <div className="absolute top-1.5 right-1.5 flex items-center gap-1">
                    {resolvedUrl && (
                      <a
                        href={resolvedUrl}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={`Şəkil ${idx + 1} linkini aç`}
                        title="Şəkli yeni tabda aç"
                        className="p-1.5 rounded-lg bg-black/70 hover:bg-black/90 text-slate-200 hover:text-white transition-colors"
                      >
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => onMarkDeleteExisting(img.id)}
                      aria-label={`Şəkil ${idx + 1} sil`}
                      title="Şəkli sil"
                      className="p-1.5 rounded-lg bg-rose-600/85 hover:bg-rose-500 text-white transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
                <div className="px-2 py-1.5 text-[10px] text-slate-400 font-mono truncate border-t border-[#222437]">
                  #{img.id}
                </div>
              </div>
            )
          })}

          {/* Pending Local Files (Staged for Upload on Save) */}
          {pendingFiles.map((file, idx) => {
            const isPrimary = visibleExisting.length === 0 && idx === 0
            const previewUrl = previewUrls[idx]
            return (
              <div
                key={`pending-${file.name}-${file.size}-${idx}`}
                className={`relative rounded-xl overflow-hidden bg-[#171827] border group flex flex-col ${
                  isPrimary ? styles.primaryRing : 'border-[#2e3146]'
                }`}
              >
                <div className="aspect-[4/3] w-full bg-[#0e0f19] relative overflow-hidden flex items-center justify-center">
                  {previewUrl ? (
                    <img
                      src={previewUrl}
                      alt={file.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <ImageIcon className="w-6 h-6 text-slate-500" />
                  )}

                  <div className="absolute top-1.5 left-1.5 flex items-center gap-1">
                    {isPrimary && (
                      <span
                        className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider flex items-center gap-0.5 shadow ${styles.primaryBadge}`}
                      >
                        <Star className="w-2.5 h-2.5 fill-current" />
                        <span>Əsas</span>
                      </span>
                    )}
                    <span className="px-1.5 py-0.5 rounded bg-amber-500/90 text-[9px] font-bold text-black">
                      Yeni
                    </span>
                  </div>

                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => handleRemovePending(idx)}
                    aria-label={`${file.name} faylını sil`}
                    title="Seçimdən çıxar"
                    className="absolute top-1.5 right-1.5 p-1.5 rounded-lg bg-black/75 hover:bg-rose-600 text-white transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
                <div className="px-2 py-1.5 flex items-center justify-between gap-1 text-[10px] text-slate-400 border-t border-[#222437]">
                  <span className="truncate">{file.name}</span>
                  <span className="font-mono text-slate-500 shrink-0">{formatFileSize(file.size)}</span>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Staged Deletion Undo Bar */}
      {markedDeleted.length > 0 && onUndoDeleteExisting && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-300">
          <span>
            {markedDeleted.length} mövcud şəkil yadda saxladıqda silinəcək.
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            {markedDeleted.map((img) => (
              <button
                key={`undo-${img.id}`}
                type="button"
                disabled={disabled}
                onClick={() => handleRestoreDeleted(img.id)}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 font-semibold transition-colors cursor-pointer disabled:opacity-50"
              >
                <RotateCcw className="w-3 h-3" />
                <span>#{img.id} geri qaytar</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Dropzone (Visible when slots remain) */}
      {!isAtLimit && (
        <div
          role="button"
          tabIndex={disabled ? -1 : 0}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => !disabled && fileInputRef.current?.click()}
          onKeyDown={(e) => {
            if (!disabled && (e.key === 'Enter' || e.key === ' ')) {
              e.preventDefault()
              fileInputRef.current?.click()
            }
          }}
          className={`relative border-2 border-dashed rounded-2xl p-5 sm:p-6 bg-[#171827] flex flex-col items-center justify-center text-center gap-2.5 cursor-pointer transition-all duration-200 ${styles.dropzoneBorder} ${
            disabled ? 'opacity-50 cursor-not-allowed' : ''
          }`}
        >
          <div className={`p-3 rounded-full bg-[#1b1c2b] border border-[#2e3146] ${styles.iconColor}`}>
            <UploadCloud className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <p className="text-sm font-bold text-white">
              <span className="underline decoration-dotted underline-offset-4">
                Şəkil seçmək üçün klikləyin
              </span>{' '}
              və ya faylları buraya sürükləyin
            </p>
            <p className="text-xs text-slate-400">
              PNG, JPG, WEBP, SVG və ya GIF (hər biri maks. {maxSizeMB} MB · daha {remainingSlots}{' '}
              şəkil əlavə edilə bilər)
            </p>
          </div>
        </div>
      )}

      {/* Warning / Validation Message */}
      {noticeMessage && (
        <div className="flex items-center gap-2 text-xs text-rose-400 bg-rose-500/10 border border-rose-500/20 px-3.5 py-2 rounded-xl">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{noticeMessage}</span>
        </div>
      )}

      {/* Helper Text */}
      {helperText && !noticeMessage && (
        <p className="text-xs text-slate-500">{helperText}</p>
      )}
    </div>
  )
}
