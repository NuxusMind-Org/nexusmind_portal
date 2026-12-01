import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { 
  Plus, 
  Edit2, 
  Trash2, 
  Image as ImageIcon, 
  Loader2, 
  Search, 
  X, 
  Video,
  Eye,
  LayoutGrid,
  ExternalLink,
  Copy,
  Check,
  ChevronLeft,
  ChevronRight,
  Filter,
  Play
} from 'lucide-react'
import { contentService } from '../../../../api/services/contentService'
import { imageService, MAX_CONTENT_IMAGES } from '../../../../api/services/imageService'
import type { GalleryItemResponse, GalleryItemRequest, TitleDto, ImageResponseDto } from '../../../../types/portalDtos'
import { MultiImageUploadInput } from '../../../../components/forms'
import { getLocalizedTitle, createEmptyTitleDto, normalizeTitleDto, isTitleValid } from '../../../../utils/multilingual'
import { resolveMediaUrl } from '../../../../utils/mediaUrl'

const getGalleryCategoryLabel = (cat?: string) => {
  switch (cat) {
    case 'TERAPIYALAR':
      return 'Terapiyalar'
    case 'OTAQLAR':
      return 'Otaqlar'
    case 'TELIMLER':
      return 'Təlimlər'
    default:
      return cat || 'Terapiyalar'
  }
}

const getMediaTypeLabel = (type?: string) => (type === 'VIDEO' ? 'Video' : 'Şəkil')

export default function GalleryManagement() {
  const navigate = useNavigate()
  const [items, setItems] = useState<GalleryItemResponse[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL')
  const [selectedType, setSelectedType] = useState<string>('ALL')
  const [viewMode, setViewMode] = useState<'showcase' | 'manager'>('showcase')
  const [brokenImageIds, setBrokenImageIds] = useState<Record<number, boolean>>({})

  // Modal & Lightbox States
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<GalleryItemResponse | null>(null)
  const [lightboxItem, setLightboxItem] = useState<GalleryItemResponse | null>(null)
  const [lightboxImages, setLightboxImages] = useState<ImageResponseDto[]>([])
  const [lightboxImageIndex, setLightboxImageIndex] = useState(0)
  const [isSaving, setIsSaving] = useState(false)
  const [copiedUrl, setCopiedUrl] = useState(false)

  // Form Fields matching exact Backend Schema
  const [title, setTitle] = useState<TitleDto>(createEmptyTitleDto())
  const [altText, setAltText] = useState<TitleDto>(createEmptyTitleDto())
  const [mediaUrl, setMediaUrl] = useState('')
  const [thumbnailUrl, setThumbnailUrl] = useState('')
  const [mediaType, setMediaType] = useState<'IMAGE' | 'VIDEO'>('IMAGE')
  const [category, setCategory] = useState('')

  // Multi-image state (/images/GALLERY/{ownerId})
  const [existingImages, setExistingImages] = useState<ImageResponseDto[]>([])
  const [deletedImageIds, setDeletedImageIds] = useState<number[]>([])
  const [pendingFiles, setPendingFiles] = useState<File[]>([])
  const [isLoadingImages, setIsLoadingImages] = useState(false)
  const [imageSyncError, setImageSyncError] = useState<string | null>(null)

  const fetchItems = async () => {
    setIsLoading(true)
    setError(null)
    try {
      const data = await contentService.getGalleryItems()
      setItems(Array.isArray(data) ? data : (data as any)?.content || [])
      setBrokenImageIds({})
    } catch (err) {
      console.error('Failed to fetch gallery items', err)
      setError('Qalereya elementlərini yükləmək mümkün olmadı.')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchItems()
  }, [])

  const openLightbox = (item: GalleryItemResponse) => {
    setLightboxItem(item)
    setLightboxImages([])
    setLightboxImageIndex(0)
    imageService
      .getImages('GALLERY', item.id)
      .then((imgs) => setLightboxImages(imgs))
      .catch(() => null)
  }

  const handleOpenCreateModal = () => {
    setEditingItem(null)
    setTitle(createEmptyTitleDto())
    setAltText(createEmptyTitleDto())
    setMediaUrl('')
    setThumbnailUrl('')
    setMediaType('IMAGE')
    setCategory('TERAPIYALAR')
    setExistingImages([])
    setDeletedImageIds([])
    setPendingFiles([])
    setIsLoadingImages(false)
    setImageSyncError(null)
    setIsModalOpen(true)
  }

  const handleOpenEditModal = (item: GalleryItemResponse) => {
    setEditingItem(item)
    setTitle(normalizeTitleDto(item.title))
    setAltText(normalizeTitleDto(item.altText))
    setMediaUrl(item.mediaUrl || item.imageUrl || '')
    setThumbnailUrl(item.thumbnailUrl || '')
    setMediaType((item.mediaType as any) || 'IMAGE')
    setCategory(item.category || 'TERAPIYALAR')
    setExistingImages([])
    setDeletedImageIds([])
    setPendingFiles([])
    setImageSyncError(null)
    setIsLoadingImages(true)
    imageService
      .getImages('GALLERY', item.id)
      .then((imgs) => setExistingImages(imgs))
      .catch((err) => console.error('Failed to fetch gallery images', err))
      .finally(() => setIsLoadingImages(false))
    setIsModalOpen(true)
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setImageSyncError(null)

    const remainingExisting = existingImages.filter((img) => !deletedImageIds.includes(img.id))
    const hasImages = remainingExisting.length + pendingFiles.length > 0

    if (mediaType === 'IMAGE' && !hasImages && !thumbnailUrl.trim() && !mediaUrl.trim()) {
      setImageSyncError('Zəhmət olmasa ən azı 1 şəkil seçin.')
      return
    }
    if (mediaType === 'VIDEO' && !mediaUrl.trim()) {
      setImageSyncError('Zəhmət olmasa video URL daxil edin.')
      return
    }

    const fallbackThumb =
      remainingExisting[0]?.url ||
      thumbnailUrl.trim() ||
      mediaUrl.trim() ||
      'https://api.nexusmind.az/images/pending'

    setIsSaving(true)
    const fallbackTitle = title.az.trim() || title.en.trim() || title.ru.trim() || 'Qalereya elementi'
    const completeTitle: TitleDto = {
      az: title.az.trim() || fallbackTitle,
      en: title.en.trim() || fallbackTitle,
      ru: title.ru.trim() || fallbackTitle,
    }

    const validCategory = (
      ['TERAPIYALAR', 'OTAQLAR', 'TELIMLER'].includes(category.trim())
        ? category.trim()
        : 'TERAPIYALAR'
    ) as GalleryItemRequest['category']

    const payload: GalleryItemRequest = {
      title: completeTitle,
      altText: isTitleValid(altText) ? altText : undefined,
      thumbnailUrl: fallbackThumb,
      mediaUrl: mediaType === 'VIDEO' ? mediaUrl.trim() : (remainingExisting[0]?.url || mediaUrl.trim() || undefined),
      mediaType,
      category: validCategory,
    }

    try {
      let savedItem: GalleryItemResponse
      if (editingItem) {
        savedItem = await contentService.updateGalleryItem(editingItem.id, payload)
      } else {
        savedItem = await contentService.createGalleryItem(payload)
      }

      const ownerId = savedItem?.id ?? editingItem?.id
      if (ownerId && (deletedImageIds.length > 0 || pendingFiles.length > 0)) {
        try {
          const syncedImages = await imageService.syncOwnerImages({
            ownerType: 'GALLERY',
            ownerId,
            deletedImageIds,
            pendingFiles,
          })
          const primaryUrl = syncedImages[0]?.url
          if (primaryUrl) {
            await contentService
              .updateGalleryItem(ownerId, {
                ...payload,
                thumbnailUrl: primaryUrl,
                mediaUrl: mediaType === 'VIDEO' ? mediaUrl.trim() : primaryUrl,
              })
              .catch(() => null)
          }
        } catch (imgErr) {
          console.error('Failed to sync gallery images', imgErr)
          setEditingItem(savedItem)
          setImageSyncError(
            'Qalereya elementi yadda saxlandı, lakin şəkillər sinxronlaşdırılarkən xəta baş verdi. Yenidən yadda saxlayaraq təkrar cəhd edə bilərsiniz.'
          )
          imageService
            .getImages('GALLERY', ownerId)
            .then((imgs) => setExistingImages(imgs))
            .catch(() => null)
          fetchItems()
          return
        }
      }

      setIsModalOpen(false)
      fetchItems()
    } catch (err) {
      console.error('Failed to save gallery item', err)
      alert('Qalereya elementini yadda saxlamaq mümkün olmadı. Zəhmət olmasa yenidən cəhd edin.')
    } finally {
      setIsSaving(false)
    }
  }

  const handleDelete = async (id: number) => {
    if (!window.confirm('Bu qalereya elementini silmək istədiyinizdən əminsiniz?')) return
    try {
      await contentService.deleteGalleryItem(id)
      setItems(items.filter((item) => item.id !== id))
      if (lightboxItem && lightboxItem.id === id) {
        setLightboxItem(null)
      }
    } catch (err) {
      console.error('Failed to delete gallery item', err)
      alert('Qalereya elementini silmək mümkün olmadı.')
    }
  }

  const handleCopyUrl = (url: string) => {
    navigator.clipboard.writeText(url)
    setCopiedUrl(true)
    setTimeout(() => setCopiedUrl(false), 2000)
  }

  const filteredItems = items.filter((item) => {
    const titleStr = getLocalizedTitle(item.title).toLowerCase()
    const matchesSearch =
      titleStr.includes(searchQuery.toLowerCase()) ||
      (item.category && item.category.toLowerCase().includes(searchQuery.toLowerCase()))

    const matchesCat = selectedCategory === 'ALL' || item.category === selectedCategory
    const matchesType = selectedType === 'ALL' || item.mediaType === selectedType

    return matchesSearch && matchesCat && matchesType
  })

  // Lightbox Navigation
  const currentIndex = lightboxItem ? filteredItems.findIndex((i) => i.id === lightboxItem.id) : -1

  const handlePrevLightbox = () => {
    if (currentIndex > 0) {
      openLightbox(filteredItems[currentIndex - 1])
    }
  }

  const handleNextLightbox = () => {
    if (currentIndex >= 0 && currentIndex < filteredItems.length - 1) {
      openLightbox(filteredItems[currentIndex + 1])
    }
  }

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight flex items-center gap-3">
            <ImageIcon className="w-7 h-7 text-emerald-400" />
            <span>Qalereya və Media İdarəetməsi</span>
          </h1>
          <p className="text-xs text-slate-400 font-medium mt-1">
            Mərkəzin fotolarını, terapiya otaqlarını, sessiya videolarını və media resurslarını idarə edin.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {/* View Mode Toggle */}
          <div className="flex items-center p-1 bg-[#141521] border border-[#2e3146] rounded-xl">
            <button
              onClick={() => setViewMode('showcase')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                viewMode === 'showcase'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Media Vitrini</span>
            </button>
            <button
              onClick={() => setViewMode('manager')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                viewMode === 'manager'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Filter className="w-3.5 h-3.5" />
              <span>Resurs Meneceri</span>
            </button>
          </div>

          <button
            onClick={handleOpenCreateModal}
            className="flex items-center justify-center gap-2 py-2.5 px-5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs uppercase tracking-wider rounded-xl shadow-[0_4px_16px_rgba(16,185,129,0.3)] transition-all cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Resurs Yüklə</span>
          </button>
        </div>
      </div>

      {/* Filter & Category Bar */}
      <div className="bg-[#141521] border border-[#222437] p-4 rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Başlıq və ya kateqoriyaya görə qalereyada axtar..."
            className="w-full pl-9 pr-4 py-2 bg-[#1b1c2b] border border-[#2e3146] rounded-lg text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition-colors"
          />
        </div>

        {/* Categories & Type Filters */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Categories */}
          <div className="flex items-center gap-1 bg-[#1b1c2b] p-1 rounded-lg border border-[#2e3146]">
            {['ALL', 'TERAPIYALAR', 'OTAQLAR', 'TELIMLER'].map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-2.5 py-1 rounded text-[11px] font-semibold transition-colors cursor-pointer ${
                  selectedCategory === cat
                    ? 'bg-emerald-500 text-white shadow-xs'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {cat === 'ALL' ? 'Bütün Kateqoriyalar' : getGalleryCategoryLabel(cat)}
              </button>
            ))}
          </div>

          {/* Media Types */}
          <div className="flex items-center gap-1 bg-[#1b1c2b] p-1 rounded-lg border border-[#2e3146]">
            {['ALL', 'IMAGE', 'VIDEO'].map((t) => (
              <button
                key={t}
                onClick={() => setSelectedType(t)}
                className={`px-2.5 py-1 rounded text-[11px] font-semibold transition-colors cursor-pointer ${
                  selectedType === t
                    ? 'bg-emerald-500 text-white shadow-xs'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {t === 'ALL' ? 'Bütün Növlər' : getMediaTypeLabel(t)}
              </button>
            ))}
          </div>

          <div className="text-xs text-slate-400 font-semibold pl-2">
            Elementlər: <span className="text-white font-bold">{filteredItems.length}</span>
          </div>
        </div>
      </div>

      {/* Error notification */}
      {error && (
        <div className="p-3 bg-amber-500/10 border border-amber-500/20 text-amber-400 text-xs rounded-xl">
          {error}
        </div>
      )}

      {/* Main Media Grid */}
      {isLoading ? (
        <div className="p-16 bg-[#141521] border border-[#222437] rounded-xl flex flex-col items-center justify-center gap-3 text-slate-400">
          <Loader2 className="w-8 h-8 animate-spin text-emerald-400" />
          <span className="text-xs font-semibold">Media resursları yüklənir...</span>
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="p-16 bg-[#141521] border border-[#222437] rounded-xl text-center text-slate-500 space-y-3">
          <ImageIcon className="w-12 h-12 mx-auto text-slate-600" />
          <p className="text-sm font-semibold text-slate-400">Heç bir media resursu tapılmadı.</p>
          <p className="text-xs">İlk foto və ya videonu əlavə etmək üçün yuxarıdakı &quot;Resurs Yüklə&quot; düyməsinə klikləyin.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
          {filteredItems.map((item) => {
            const displayImage = resolveMediaUrl(item.thumbnailUrl || item.mediaUrl || item.imageUrl)
            const resolvedLink = resolveMediaUrl(item.mediaUrl || item.imageUrl || item.thumbnailUrl)
            const isVideo = item.mediaType === 'VIDEO'
            return (
              <div
                key={item.id}
                className="bg-[#141521] border border-[#222437] hover:border-emerald-500/40 rounded-2xl overflow-hidden shadow-md group flex flex-col transition-all duration-300 hover:shadow-[0_8px_30px_rgba(16,185,129,0.15)] relative"
              >
                {/* Media Thumbnail Container */}
                <div 
                  onClick={() => openLightbox(item)}
                  className="aspect-[4/3] w-full bg-[#10111a] relative overflow-hidden cursor-pointer"
                >
                  {displayImage && !brokenImageIds[item.id] ? (
                    <img
                      src={displayImage}
                      alt={getLocalizedTitle(item.title) || 'Qalereya elementi'}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      onError={() =>
                        setBrokenImageIds((prev) => ({ ...prev, [item.id]: true }))
                      }
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-slate-600">
                      <ImageIcon className="w-8 h-8" />
                      <span className="text-[10px] font-semibold uppercase">Media Faylı Yoxdur</span>
                    </div>
                  )}

                  {/* Badges Overlay */}
                  <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                    <span className="px-2 py-0.5 rounded-full bg-black/70 backdrop-blur-md text-[9px] font-bold text-white uppercase tracking-wider">
                      {getGalleryCategoryLabel(item.category)}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-600/90 backdrop-blur-md text-[9px] font-bold text-white uppercase tracking-wider flex items-center gap-1">
                      {isVideo ? <Video className="w-2.5 h-2.5" /> : <ImageIcon className="w-2.5 h-2.5" />}
                      <span>{getMediaTypeLabel(item.mediaType)}</span>
                    </span>
                  </div>

                  {/* Play / Inspect Overlay */}
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <div className="p-3 rounded-full bg-emerald-600 text-white shadow-lg transform scale-90 group-hover:scale-100 transition-transform">
                      {isVideo ? <Play className="w-5 h-5 fill-white ml-0.5" /> : <Eye className="w-5 h-5" />}
                    </div>
                  </div>
                </div>

                {/* Footer Details & Action Bar */}
                <div className="p-3.5 flex-1 flex flex-col justify-between space-y-3">
                  <div>
                    <h3 className="text-xs font-bold text-white truncate group-hover:text-emerald-300 transition-colors">
                      {getLocalizedTitle(item.title) || 'Adsız Resurs'}
                    </h3>
                    <p className="text-[10px] text-slate-500 font-mono truncate mt-0.5">
                      {resolvedLink || 'URL yoxdur'}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-[#222437]">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => openLightbox(item)}
                        className="text-[11px] font-bold text-emerald-400 hover:text-emerald-300 flex items-center gap-1 transition-colors cursor-pointer"
                      >
                        <Eye className="w-3 h-3" />
                        <span>Bax</span>
                      </button>
                      <button
                        onClick={() => navigate(`/org/gallery/${item.id}`)}
                        className="text-[11px] font-medium text-slate-400 hover:text-white flex items-center gap-1 transition-colors cursor-pointer"
                        title="Resurs səhifəsini aç"
                      >
                        <ExternalLink className="w-3 h-3" />
                        <span>Səhifə</span>
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => handleOpenEditModal(item)}
                        className="p-1.5 rounded-lg bg-[#1b1c2b] hover:bg-slate-800 text-slate-300 hover:text-white transition-colors cursor-pointer"
                        title="Resursu redaktə et"
                      >
                        <Edit2 className="w-3 h-3" />
                      </button>
                      <button
                        onClick={() => handleDelete(item.id)}
                        className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 transition-colors cursor-pointer"
                        title="Resursu sil"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* FULL LIGHTBOX VIEWER */}
      {lightboxItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-md">
          <div className="relative w-full max-w-4xl bg-[#141521] border border-[#2e3146] rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
            {/* Lightbox Header */}
            <div className="p-4 border-b border-[#222437] flex items-center justify-between bg-[#10111a]">
              <div className="flex items-center gap-2.5">
                <span className="px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-bold uppercase">
                  {getGalleryCategoryLabel(lightboxItem.category)}
                </span>
                <h3 className="text-sm font-bold text-white truncate max-w-md">
                  {getLocalizedTitle(lightboxItem.title) || 'Media Resursu Önizləməsi'}
                </h3>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() =>
                    handleCopyUrl(
                      resolveMediaUrl(
                        lightboxImages[lightboxImageIndex]?.url ||
                          lightboxItem.mediaUrl ||
                          lightboxItem.imageUrl ||
                          lightboxItem.thumbnailUrl
                      )
                    )
                  }
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-[#1b1c2b] hover:bg-slate-800 text-slate-300 hover:text-white rounded-lg text-xs font-medium transition-colors cursor-pointer"
                  title="Media URL-ini kopyala"
                >
                  {copiedUrl ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedUrl ? 'Kopyalandı!' : 'URL Kopyala'}</span>
                </button>
                <a
                  href={resolveMediaUrl(
                    lightboxImages[lightboxImageIndex]?.url ||
                      lightboxItem.mediaUrl ||
                      lightboxItem.imageUrl ||
                      lightboxItem.thumbnailUrl
                  )}
                  target="_blank"
                  rel="noreferrer"
                  className="p-1.5 rounded-lg bg-[#1b1c2b] hover:bg-slate-800 text-slate-300 hover:text-white transition-colors"
                  title="Orijinalı yeni pəncərədə aç"
                >
                  <ExternalLink className="w-4 h-4" />
                </a>
                <button
                  onClick={() => setLightboxItem(null)}
                  className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Lightbox Media Stage */}
            <div className="relative flex-1 bg-[#090a10] min-h-[350px] flex flex-col items-center justify-center p-4 gap-3 overflow-hidden">
              {lightboxItem.mediaType === 'VIDEO' ? (
                <video
                  src={resolveMediaUrl(lightboxItem.mediaUrl || lightboxItem.imageUrl)}
                  poster={resolveMediaUrl(lightboxImages[0]?.url || lightboxItem.thumbnailUrl) || undefined}
                  controls
                  autoPlay
                  className="max-w-full max-h-[60vh] rounded-xl shadow-2xl"
                />
              ) : (
                <>
                  <img
                    src={resolveMediaUrl(
                      lightboxImages[lightboxImageIndex]?.url ||
                        lightboxItem.mediaUrl ||
                        lightboxItem.imageUrl ||
                        lightboxItem.thumbnailUrl
                    )}
                    alt={getLocalizedTitle(lightboxItem.title) || 'Tam ölçü'}
                    className="max-w-full max-h-[58vh] object-contain rounded-xl shadow-2xl"
                  />
                  {lightboxImages.length > 1 && (
                    <div className="flex items-center gap-2 overflow-x-auto max-w-full pt-1">
                      {lightboxImages.map((img, idx) => (
                        <button
                          key={img.id}
                          type="button"
                          onClick={() => setLightboxImageIndex(idx)}
                          className={`w-16 h-12 rounded-lg overflow-hidden border shrink-0 transition-all cursor-pointer ${
                            idx === lightboxImageIndex
                              ? 'border-emerald-400 ring-2 ring-emerald-500'
                              : 'border-[#2e3146] opacity-60 hover:opacity-100'
                          }`}
                        >
                          <img
                            src={resolveMediaUrl(img.url)}
                            alt={`Şəkil ${idx + 1}`}
                            className="w-full h-full object-cover"
                          />
                        </button>
                      ))}
                    </div>
                  )}
                </>
              )}

              {/* Prev / Next Arrows */}
              {currentIndex > 0 && (
                <button
                  onClick={handlePrevLightbox}
                  className="absolute left-4 top-1/2 -translate-y-1/2 p-3 rounded-full bg-black/60 hover:bg-black/90 text-white backdrop-blur-md transition-all cursor-pointer shadow-lg"
                  title="Əvvəlki resurs"
                >
                  <ChevronLeft className="w-6 h-6" />
                </button>
              )}

              {currentIndex < filteredItems.length - 1 && (
                <button
                  onClick={handleNextLightbox}
                  className="absolute right-4 top-1/2 -translate-y-1/2 p-3 rounded-full bg-black/60 hover:bg-black/90 text-white backdrop-blur-md transition-all cursor-pointer shadow-lg"
                  title="Növbəti resurs"
                >
                  <ChevronRight className="w-6 h-6" />
                </button>
              )}
            </div>

            {/* Lightbox Footer Info */}
            <div className="p-4 border-t border-[#222437] bg-[#10111a] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <div className="space-y-0.5">
                <p className="text-slate-300 font-semibold">{getLocalizedTitle(lightboxItem.title) || 'Adsız'}</p>
                <p className="text-slate-500 font-mono text-[11px] truncate max-w-lg">
                  {resolveMediaUrl(
                    lightboxImages[lightboxImageIndex]?.url ||
                      lightboxItem.mediaUrl ||
                      lightboxItem.imageUrl ||
                      lightboxItem.thumbnailUrl
                  )}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    const toEdit = lightboxItem
                    setLightboxItem(null)
                    handleOpenEditModal(toEdit)
                  }}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold transition-colors cursor-pointer flex items-center gap-1.5"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                  <span>Redaktə Et</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Detailed Create / Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md overflow-y-auto">
          <div className="w-full max-w-3xl bg-[#141521] border border-[#2e3146] rounded-2xl p-6 sm:p-8 shadow-2xl space-y-6 animate-scale-up max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#2e3146] pb-4">
              <h3 className="text-xl font-bold text-white flex items-center gap-2.5">
                <ImageIcon className="w-6 h-6 text-emerald-400" />
                <span>{editingItem ? 'Qalereya Resursunu Redaktə Et' : 'Yeni Qalereya Resursu Yüklə'}</span>
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-5">
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-200 flex items-center gap-1.5">
                  Başlıq
                  <span className="text-[10px] text-emerald-400 font-mono ml-1">(AZ / EN / RU)</span>
                </label>
                {(['az', 'en', 'ru'] as const).map((lang) => (
                  <div key={lang} className="flex items-center gap-2">
                    <span className="w-6 text-xs font-bold text-slate-400 uppercase shrink-0">{lang}</span>
                    <input
                      type="text"
                      value={title[lang]}
                      onChange={(e) => setTitle({ ...title, [lang]: e.target.value })}
                      placeholder={`məs. Fərdi Terapiya Otağı 102 (${lang.toUpperCase()})`}
                      className="flex-1 px-3 py-2 bg-[#1b1c2b] border border-[#2e3146] rounded-lg text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition-colors"
                    />
                  </div>
                ))}
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-200 flex items-center gap-1.5">
                  Alternativ Mətn (Alt)
                  <span className="text-[10px] text-emerald-400 font-mono ml-1">(AZ / EN / RU)</span>
                </label>
                {(['az', 'en', 'ru'] as const).map((lang) => (
                  <div key={lang} className="flex items-center gap-2">
                    <span className="w-6 text-xs font-bold text-slate-400 uppercase shrink-0">{lang}</span>
                    <input
                      type="text"
                      value={altText[lang]}
                      onChange={(e) => setAltText({ ...altText, [lang]: e.target.value })}
                      placeholder={`Əlçatanlıq üçün şəkil təsviri (${lang.toUpperCase()})`}
                      className="flex-1 px-3 py-2 bg-[#1b1c2b] border border-[#2e3146] rounded-lg text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition-colors"
                    />
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-200">Media Növü</label>
                  <select
                    value={mediaType}
                    onChange={(e) => setMediaType(e.target.value as any)}
                    className="w-full px-4 py-3 bg-[#1b1c2b] border border-[#2e3146] rounded-xl text-sm text-white focus:outline-none focus:border-emerald-500 transition-colors"
                  >
                    <option value="IMAGE">Şəkil</option>
                    <option value="VIDEO">Video</option>
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-200">Kateqoriya</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-4 py-3 bg-[#1b1c2b] border border-[#2e3146] rounded-xl text-sm text-white focus:outline-none focus:border-emerald-500 transition-colors"
                  >
                    <option value="TERAPIYALAR">Terapiyalar</option>
                    <option value="OTAQLAR">Otaqlar</option>
                    <option value="TELIMLER">Təlimlər</option>
                  </select>
                </div>
              </div>

              {mediaType === 'VIDEO' && (
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-200">
                    Video URL <span className="text-rose-400">*</span>
                  </label>
                  <input
                    type="url"
                    required
                    value={mediaUrl}
                    onChange={(e) => setMediaUrl(e.target.value)}
                    placeholder="https://... video faylının birbaşa linki"
                    className="w-full px-4 py-3 bg-[#1b1c2b] border border-[#2e3146] rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition-colors"
                  />
                </div>
              )}

              <MultiImageUploadInput
                label={mediaType === 'VIDEO' ? 'Video Önizləmə Şəkilləri' : 'Qalereya Şəkilləri'}
                ownerType="GALLERY"
                existingImages={existingImages}
                deletedImageIds={deletedImageIds}
                onMarkDeleteExisting={(id) =>
                  setDeletedImageIds((prev) => (prev.includes(id) ? prev : [...prev, id]))
                }
                onUndoDeleteExisting={(id) =>
                  setDeletedImageIds((prev) => prev.filter((item) => item !== id))
                }
                pendingFiles={pendingFiles}
                onPendingFilesChange={setPendingFiles}
                isLoadingExisting={isLoadingImages}
                maxImages={MAX_CONTENT_IMAGES}
                accentColor="emerald"
                required={mediaType === 'IMAGE'}
                disabled={isSaving}
                helperText="Hər qalereya elementi üçün maksimum 5 şəkil yükləyə bilərsiniz. İlk şəkil əsas önizləmə kimi istifadə olunur."
              />

              {imageSyncError && (
                <div className="p-3 bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs rounded-xl">
                  {imageSyncError}
                </div>
              )}

              <div className="flex justify-end gap-3.5 pt-4 border-t border-[#2e3146]">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-6 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-bold transition-colors cursor-pointer"
                >
                  Ləğv et
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-7 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-bold transition-all flex items-center gap-2.5 cursor-pointer shadow-[0_4px_16px_rgba(16,185,129,0.3)] disabled:opacity-50"
                >
                  {isSaving && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{editingItem ? 'Dəyişiklikləri Yadda Saxla' : 'Resursu Yadda Saxla'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
