import React, { useState, useRef } from 'react'
import { 
  UploadCloud, 
  Image as ImageIcon, 
  Trash2, 
  Loader2, 
  Link as LinkIcon, 
  AlertCircle, 
  ExternalLink,
  CheckCircle2
} from 'lucide-react'
import { uploadService } from '../../api/services/uploadService'
import { resolveMediaUrl } from '../../utils/mediaUrl'

export interface ImageUploadInputProps {
  value: string
  onChange: (url: string) => void
  folder?: string
  label?: string
  placeholder?: string
  required?: boolean
  disabled?: boolean
  helperText?: string
  accentColor?: 'violet' | 'indigo' | 'purple' | 'emerald' | 'blue'
  accept?: string
  maxSizeMB?: number
  className?: string
}

export const ImageUploadInput: React.FC<ImageUploadInputProps> = ({
  value,
  onChange,
  folder = 'general',
  label = 'Şəkil URL / Yüklə',
  placeholder = 'https://... və ya şəkil faylı yükləyin',
  required = false,
  disabled = false,
  helperText,
  accentColor = 'violet',
  accept = 'image/jpeg,image/png,image/webp,image/gif,image/svg+xml',
  maxSizeMB = 10,
  className = '',
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [isUploading, setIsUploading] = useState(false)
  const [isDragging, setIsDragging] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [showUrlInput, setShowUrlInput] = useState(false)
  const [previewError, setPreviewError] = useState(false)

  // Determine accent color classes
  const getAccentStyles = () => {
    switch (accentColor) {
      case 'indigo':
        return {
          borderFocus: 'focus:border-indigo-500',
          dropzoneBorder: isDragging ? 'border-indigo-500 bg-indigo-500/10' : 'border-[#2e3146] hover:border-indigo-500/50',
          iconColor: 'text-indigo-400',
          badge: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
          button: 'bg-indigo-600 hover:bg-indigo-500 text-white',
        }
      case 'purple':
        return {
          borderFocus: 'focus:border-purple-500',
          dropzoneBorder: isDragging ? 'border-purple-500 bg-purple-500/10' : 'border-[#2e3146] hover:border-purple-500/50',
          iconColor: 'text-purple-400',
          badge: 'bg-purple-500/15 text-purple-300 border-purple-500/30',
          button: 'bg-purple-600 hover:bg-purple-500 text-white',
        }
      case 'emerald':
        return {
          borderFocus: 'focus:border-emerald-500',
          dropzoneBorder: isDragging ? 'border-emerald-500 bg-emerald-500/10' : 'border-[#2e3146] hover:border-emerald-500/50',
          iconColor: 'text-emerald-400',
          badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
          button: 'bg-emerald-600 hover:bg-emerald-500 text-white',
        }
      case 'blue':
        return {
          borderFocus: 'focus:border-blue-500',
          dropzoneBorder: isDragging ? 'border-blue-500 bg-blue-500/10' : 'border-[#2e3146] hover:border-blue-500/50',
          iconColor: 'text-blue-400',
          badge: 'bg-blue-500/15 text-blue-300 border-blue-500/30',
          button: 'bg-blue-600 hover:bg-blue-500 text-white',
        }
      case 'violet':
      default:
        return {
          borderFocus: 'focus:border-violet-500',
          dropzoneBorder: isDragging ? 'border-violet-500 bg-violet-500/10' : 'border-[#2e3146] hover:border-violet-500/50',
          iconColor: 'text-violet-400',
          badge: 'bg-violet-500/15 text-violet-300 border-violet-500/30',
          button: 'bg-violet-600 hover:bg-violet-500 text-white',
        }
    }
  }

  const styles = getAccentStyles()
  const resolvedValue = resolveMediaUrl(value)

  const handleFile = async (file: File) => {
    setErrorMessage(null)

    // Validate size
    if (file.size > maxSizeMB * 1024 * 1024) {
      setErrorMessage(`Faylın ölçüsü icazə verilən maksimum ${maxSizeMB} MB həddini aşır.`)
      return
    }

    // Validate type
    if (!file.type.startsWith('image/')) {
      setErrorMessage('Zəhmət olmasa düzgün şəkil faylı seçin (JPG, PNG, WebP, SVG və s.).')
      return
    }

    setIsUploading(true)
    setPreviewError(false)

    try {
      const response = await uploadService.uploadFile(file, folder)
      if (response && response.imageUrl) {
        onChange(response.imageUrl)
      } else {
        throw new Error('Yükləmə tamamlandı, lakin server şəkil ünvanı qaytarmadı.')
      }
    } catch (err: any) {
      console.error('File upload error:', err)
      const message =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        (err?.response?.status ? `Yükləmə uğursuz oldu (${err.response.status})` : null) ||
        err?.message ||
        'Şəkli yükləmək mümkün olmadı. Zəhmət olmasa yenidən cəhd edin.'
      setErrorMessage(message)
    } finally {
      setIsUploading(false)
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    }
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      handleFile(file)
    }
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (!disabled && !isUploading) {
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

    if (disabled || isUploading) return

    const file = e.dataTransfer.files?.[0]
    if (file) {
      handleFile(file)
    }
  }

  const handleClearImage = () => {
    onChange('')
    setErrorMessage(null)
    setPreviewError(false)
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  return (
    <div className={`space-y-2.5 ${className}`}>
      {/* Label and Mode Toggle Bar */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <label className="text-sm font-semibold text-slate-200">
            {label} {required && <span className="text-rose-400">*</span>}
          </label>
          {folder && (
            <span className={`text-xs px-2.5 py-0.5 rounded-full border font-mono ${styles.badge}`}>
              qovluq: {folder}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => setShowUrlInput(!showUrlInput)}
          className="text-xs font-semibold text-slate-400 hover:text-white transition-colors flex items-center gap-1.5 cursor-pointer"
        >
          <LinkIcon className="w-3.5 h-3.5" />
          <span>{showUrlInput ? 'URL sahəsini gizlət' : 'Birbaşa URL daxil et'}</span>
        </button>
      </div>

      {/* Hidden Native File Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept={accept}
        disabled={disabled || isUploading}
        onChange={handleFileChange}
        className="hidden"
      />

      {/* Main Upload / Preview Area */}
      {value ? (
        <div className="relative p-4 bg-[#171827] border border-[#2e3146] rounded-2xl flex items-center gap-4 group transition-all">
          {/* Thumbnail / Icon */}
          <div className="w-20 h-20 rounded-xl bg-[#0e0f19] border border-[#26283b] flex items-center justify-center overflow-hidden shrink-0 relative">
            {resolvedValue && !previewError ? (
              <img
                src={resolvedValue}
                alt="Yüklənmiş şəkil önizləməsi"
                className="w-full h-full object-cover"
                onError={() => setPreviewError(true)}
              />
            ) : (
              <ImageIcon className="w-8 h-8 text-slate-500" />
            )}
            {isUploading && (
              <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                <Loader2 className="w-6 h-6 animate-spin text-white" />
              </div>
            )}
          </div>

          {/* Details & Link */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span className="text-sm font-bold text-white truncate">Şəkil əlavə edildi</span>
            </div>
            <p className="text-xs text-slate-400 font-mono truncate max-w-full">
              {resolvedValue || value}
            </p>
            <div className="flex items-center gap-4 mt-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={disabled || isUploading}
                className="text-xs font-semibold text-slate-300 hover:text-white transition-colors cursor-pointer flex items-center gap-1.5"
              >
                <UploadCloud className="w-3.5 h-3.5" />
                <span>Faylı dəyişdir</span>
              </button>
              <a
                href={resolvedValue || value}
                target="_blank"
                rel="noreferrer"
                className="text-xs font-semibold text-slate-400 hover:text-slate-200 transition-colors flex items-center gap-1.5"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Şəkli aç</span>
              </a>
            </div>
          </div>

          {/* Delete / Clear Action */}
          <button
            type="button"
            onClick={handleClearImage}
            disabled={disabled || isUploading}
            title="Şəkli sil"
            className="p-2.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 transition-colors shrink-0 cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ) : (
        /* Empty State Dropzone */
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => !disabled && !isUploading && fileInputRef.current?.click()}
          className={`relative border-2 border-dashed rounded-2xl p-6 sm:p-8 bg-[#171827] flex flex-col items-center justify-center text-center gap-3 cursor-pointer transition-all duration-200 ${styles.dropzoneBorder} ${
            disabled ? 'opacity-50 cursor-not-allowed' : ''
          }`}
        >
          {isUploading ? (
            <div className="flex flex-col items-center justify-center py-3 space-y-2.5">
              <Loader2 className={`w-10 h-10 animate-spin ${styles.iconColor}`} />
              <div className="text-sm font-bold text-white">{folder} qovluğuna yüklənir...</div>
            </div>
          ) : (
            <>
              <div className={`p-3.5 rounded-full bg-[#1b1c2b] border border-[#2e3146] ${styles.iconColor}`}>
                <UploadCloud className="w-8 h-8" />
              </div>
              <div className="space-y-1">
                <p className="text-sm sm:text-base font-bold text-white">
                  <span className="underline decoration-dotted underline-offset-4">Fayl seçmək üçün klikləyin</span> və ya şəkli buraya sürükləyin
                </p>
                <p className="text-xs text-slate-400">
                  PNG, JPG, WEBP, SVG və ya GIF (maks. {maxSizeMB} MB)
                </p>
              </div>
            </>
          )}
        </div>
      )}

      {/* Direct URL text input (Always accessible or togglable) */}
      {(showUrlInput || !value) && (
        <div className="space-y-1">
          <div className="relative">
            <input
              type="url"
              value={value}
              required={required && !value}
              disabled={disabled || isUploading}
              onChange={(e) => {
                onChange(e.target.value)
                setPreviewError(false)
                setErrorMessage(null)
              }}
              placeholder={placeholder}
              className={`w-full px-4 py-3 bg-[#1b1c2b] border border-[#2e3146] rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none transition-colors ${styles.borderFocus}`}
            />
          </div>
        </div>
      )}

      {/* Error Message */}
      {errorMessage && (
        <div className="flex items-center gap-2 text-sm text-rose-400 bg-rose-500/10 border border-rose-500/20 px-3.5 py-2 rounded-xl">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Helper text */}
      {helperText && !errorMessage && (
        <p className="text-xs text-slate-500">{helperText}</p>
      )}
    </div>
  )
}
