import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { 
  Plus, 
  Edit2, 
  Trash2, 
  Newspaper, 
  Loader2, 
  Search, 
  X, 
  Tag, 
  Globe,
  Eye,
  LayoutGrid,
  List,
  Clock,
  Quote as QuoteIcon,
  CheckCircle2
} from 'lucide-react'
import { contentService } from '../../../../api/services/contentService'
import { imageService, MAX_CONTENT_IMAGES } from '../../../../api/services/imageService'
import type { XeberResponseDto, XeberRequestDto, TitleDto, ImageResponseDto } from '../../../../types/portalDtos'
import { MultiImageUploadInput, MultilingualContentInput } from '../../../../components/forms'
import {
  getLocalizedTitle,
  createEmptyTitleDto,
  createEmptyMultilingualContent,
  normalizeTitleDto,
  isTitleValid,
  type MultilingualContent
} from '../../../../utils/multilingual'
import { getPrimaryMediaUrl, resolveMediaUrls } from '../../../../utils/mediaUrl'

const getXeberStatusLabel = (status?: string) => {
  switch (status) {
    case 'PUBLISHED':
      return 'Dərc edilib'
    case 'DRAFT':
      return 'Qaralama'
    case 'ARCHIVED':
      return 'Arxivlənib'
    default:
      return 'Dərc edilib'
  }
}

export default function XeberManagement() {
  const navigate = useNavigate()
  const [items, setItems] = useState<XeberResponseDto[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [viewMode, setViewMode] = useState<'table' | 'feed'>('feed')
  const [brokenImageIds, setBrokenImageIds] = useState<Record<number, boolean>>({})

  // Modal States
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<XeberResponseDto | null>(null)
  const [viewingItem, setViewingItem] = useState<XeberResponseDto | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  // Detailed Form State
  const [titles, setTitles] = useState<TitleDto>(createEmptyTitleDto())
  const [contents, setContents] = useState<MultilingualContent>(createEmptyMultilingualContent())
  const [shortDescription, setShortDescription] = useState<TitleDto>(createEmptyTitleDto())
  const [introText, setIntroText] = useState<TitleDto>(createEmptyTitleDto())
  const [category, setCategory] = useState('')
  const [imageUrls, setImageUrls] = useState<string[]>([])
  const [existingImages, setExistingImages] = useState<ImageResponseDto[]>([])
  const [deletedImageIds, setDeletedImageIds] = useState<number[]>([])
  const [pendingFiles, setPendingFiles] = useState<File[]>([])
  const [isLoadingImages, setIsLoadingImages] = useState(false)
  const [imageSyncError, setImageSyncError] = useState<string | null>(null)
  const [quote, setQuote] = useState('')
  const [quoteAuthor, setQuoteAuthor] = useState('')
  const [readTimeMinutes, setReadTimeMinutes] = useState(5)
  const [status, setStatus] = useState<'DRAFT' | 'PUBLISHED' | 'ARCHIVED'>('PUBLISHED')

  // SEO & Keywords State
  const [metaTitle, setMetaTitle] = useState('')
  const [metaDescription, setMetaDescription] = useState<TitleDto>(createEmptyTitleDto())
  const [slug, setSlug] = useState('')
  const [metaKeywordsInput, setMetaKeywordsInput] = useState('')
  const [schemaMarkup, setSchemaMarkup] = useState('')
  const [jsonError, setJsonError] = useState<string | null>(null)

  const fetchItems = async () => {
    setIsLoading(true)
    setError(null)
    try {
      // Use admin endpoint (GET /xeber/admin/all) so DRAFT and ARCHIVED items are visible
      const pageData = await contentService
        .getAllXeberForAdmin({ page: 0, size: 100 })
        .catch(() => null)
      if (pageData && Array.isArray(pageData.content)) {
        setItems(pageData.content)
      } else {
        const data = await contentService.getAllXeber()
        setItems(Array.isArray(data) ? data : (data as any)?.content || [])
      }
      setBrokenImageIds({})
    } catch (err) {
      console.error('Failed to fetch news', err)
      setError('Xəbərləri yükləmək mümkün olmadı.')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchItems()
  }, [])

  const handleOpenCreateModal = () => {
    setEditingItem(null)
    setTitles(createEmptyTitleDto())
    setContents(createEmptyMultilingualContent())
    setShortDescription(createEmptyTitleDto())
    setIntroText(createEmptyTitleDto())
    setCategory('Ümumi')
    setImageUrls([])
    setExistingImages([])
    setDeletedImageIds([])
    setPendingFiles([])
    setIsLoadingImages(false)
    setImageSyncError(null)
    setQuote('')
    setQuoteAuthor('')
    setReadTimeMinutes(5)
    setStatus('PUBLISHED')
    setMetaTitle('')
    setMetaDescription(createEmptyTitleDto())
    setSlug('')
    setMetaKeywordsInput('')
    setSchemaMarkup('')
    setJsonError(null)
    setIsModalOpen(true)
  }

  const handleOpenEditModal = (item: XeberResponseDto) => {
    setEditingItem(item)
    setTitles(normalizeTitleDto(item.title))
    const firstSection = item.sections && item.sections.length > 0 ? item.sections[0] : null
    const firstSectionText = firstSection
      ? (typeof firstSection.text === 'object' ? getLocalizedTitle(firstSection.text) : firstSection.text)
      : ''
    setContents({
      az: item.content || firstSectionText || '',
      en: (item.sections && item.sections.length > 1 ? (typeof item.sections[1].text === 'object' ? getLocalizedTitle(item.sections[1].text) : item.sections[1].text) : '') || '',
      ru: (item.sections && item.sections.length > 2 ? (typeof item.sections[2].text === 'object' ? getLocalizedTitle(item.sections[2].text) : item.sections[2].text) : '') || ''
    })
    setShortDescription(normalizeTitleDto(item.shortDescription))
    setIntroText(normalizeTitleDto(item.introText))
    setCategory(item.category || 'Ümumi')
    setImageUrls(resolveMediaUrls(item.imageUrl))
    setExistingImages([])
    setDeletedImageIds([])
    setPendingFiles([])
    setImageSyncError(null)
    setIsLoadingImages(true)
    imageService
      .getImages('NEWS', item.id)
      .then((imgs) => setExistingImages(imgs))
      .catch((err) => console.error('Failed to fetch news images', err))
      .finally(() => setIsLoadingImages(false))
    setQuote(item.quote || '')
    setQuoteAuthor(item.quoteAuthor || '')
    setReadTimeMinutes(item.readTimeMinutes || 5)
    setStatus((item.status as any) || 'PUBLISHED')
    setMetaTitle(item.metaTitle || '')
    setMetaDescription(normalizeTitleDto(item.metaDescription))
    setSlug(item.slug || '')
    setMetaKeywordsInput(item.metaKeywords ? item.metaKeywords.join(', ') : '')
    setSchemaMarkup(item.schemaMarkup || '')
    setJsonError(null)
    setIsModalOpen(true)
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!titles.az.trim() && !titles.en.trim() && !titles.ru.trim()) return

    // Validate JSON-LD Schema markup syntax if provided
    if (schemaMarkup.trim()) {
      try {
        JSON.parse(schemaMarkup.trim())
        setJsonError(null)
      } catch (err: any) {
        setJsonError(`Yanlış JSON-LD sintaksisi: ${err.message}`)
        return
      }
    } else {
      setJsonError(null)
    }

    setIsSaving(true)
    const primaryTitle = titles.az.trim() || titles.en.trim() || titles.ru.trim() || 'Xəbər başlığı'
    const completeTitle: TitleDto = {
      az: titles.az.trim() || primaryTitle,
      en: titles.en.trim() || primaryTitle,
      ru: titles.ru.trim() || primaryTitle
    }

    const mainText = contents.az.trim() || contents.en.trim() || contents.ru.trim() || introText.az?.trim() || primaryTitle
    const sectionsPayload: XeberRequestDto['sections'] = [
      {
        title: completeTitle,
        text: {
          az: contents.az.trim() || mainText,
          en: contents.en.trim() || mainText,
          ru: contents.ru.trim() || mainText
        }
      }
    ]

    const parsedKeywords = metaKeywordsInput
      .split(',')
      .map((k) => k.trim())
      .filter((k) => k.length > 0)

    const payload: XeberRequestDto = {
      title: completeTitle,
      shortDescription: isTitleValid(shortDescription) ? shortDescription : undefined,
      introText: isTitleValid(introText) ? introText : undefined,
      sections: sectionsPayload,
      quote: quote.trim() || undefined,
      quoteAuthor: quoteAuthor.trim() || undefined,
      imageUrl: imageUrls.length > 0 ? imageUrls : undefined,
      category: category.trim() || 'Ümumi',
      readTimeMinutes: Number(readTimeMinutes) || 5,
      status: status,
      content: mainText,
      metaTitle: metaTitle.trim() || undefined,
      metaDescription: isTitleValid(metaDescription) ? metaDescription : undefined,
      slug: slug.trim() || undefined,
      schemaMarkup: schemaMarkup.trim() || undefined,
      metaKeywords: parsedKeywords.length > 0 ? parsedKeywords : undefined,
    }

    setImageSyncError(null)
    try {
      let savedItem: XeberResponseDto
      if (editingItem) {
        savedItem = await contentService.updateXeber(editingItem.id, payload)
      } else {
        savedItem = await contentService.createXeber(payload)
      }

      const ownerId = savedItem?.id ?? editingItem?.id
      if (ownerId && (deletedImageIds.length > 0 || pendingFiles.length > 0)) {
        try {
          const syncedImages = await imageService.syncOwnerImages({
            ownerType: 'NEWS',
            ownerId,
            deletedImageIds,
            pendingFiles,
          })
          const syncedUrls = syncedImages.map((img) => img.url).filter(Boolean)
          const prevUrls = payload.imageUrl ?? []
          const urlsChanged =
            syncedUrls.length !== prevUrls.length ||
            syncedUrls.some((url, idx) => url !== prevUrls[idx])
          if (urlsChanged) {
            await contentService
              .updateXeber(ownerId, { ...payload, imageUrl: syncedUrls })
              .catch(() => null)
          }
        } catch (imgErr) {
          console.error('Failed to sync news images', imgErr)
          setEditingItem(savedItem)
          setImageSyncError(
            'Xəbər yadda saxlandı, lakin şəkillər sinxronlaşdırılarkən xəta baş verdi. Yenidən "Yadda Saxla" düyməsini klikləyərək təkrar cəhd edə bilərsiniz.'
          )
          imageService
            .getImages('NEWS', ownerId)
            .then((imgs) => setExistingImages(imgs))
            .catch(() => null)
          fetchItems()
          return
        }
      }

      setIsModalOpen(false)
      fetchItems()
    } catch (err) {
      console.error('Failed to save news item', err)
      alert('Xəbəri yadda saxlamaq mümkün olmadı. Zəhmət olmasa yenidən cəhd edin.')
    } finally {
      setIsSaving(false)
    }
  }

  const handleDelete = async (id: number) => {
    if (!window.confirm('Bu xəbəri silmək istədiyinizdən əminsiniz?')) return
    try {
      await contentService.deleteXeber(id)
      setItems(items.filter((item) => item.id !== id))
      if (viewingItem && viewingItem.id === id) {
        setViewingItem(null)
      }
    } catch (err) {
      console.error('Failed to delete news item', err)
      alert('Xəbəri silmək mümkün olmadı.')
    }
  }

  const filteredItems = items.filter((item) => {
    const localizedTitle = getLocalizedTitle(item.title)
    const allTitles = typeof item.title === 'object' && item.title !== null
      ? `${item.title.az || ''} ${item.title.en || ''} ${item.title.ru || ''}`
      : item.title || ''
    const q = searchQuery.toLowerCase()
    const shortDescText = typeof item.shortDescription === 'object'
      ? `${item.shortDescription?.az || ''} ${item.shortDescription?.en || ''} ${item.shortDescription?.ru || ''}`
      : ''
    const introTextStr = typeof item.introText === 'object'
      ? `${item.introText?.az || ''} ${item.introText?.en || ''} ${item.introText?.ru || ''}`
      : ''
    return (
      localizedTitle.toLowerCase().includes(q) ||
      allTitles.toLowerCase().includes(q) ||
      shortDescText.toLowerCase().includes(q) ||
      introTextStr.toLowerCase().includes(q) ||
      (item.content && item.content.toLowerCase().includes(q)) ||
      (item.category && item.category.toLowerCase().includes(q))
    )
  })

  const previewKeywords = metaKeywordsInput
    .split(',')
    .map((k) => k.trim())
    .filter((k) => k.length > 0)

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight flex items-center gap-3">
            <Newspaper className="w-7 h-7 text-violet-400" />
            <span>Xəbər İdarəetməsi</span>
          </h1>
          <p className="text-xs text-slate-400 font-medium mt-1">
            Təşkilat xəbərlərini, press-relizləri və elanları yaradın, dərc edin və idarə edin.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {/* View Mode Toggle */}
          <div className="flex items-center p-1 bg-[#141521] border border-[#2e3146] rounded-xl">
            <button
              onClick={() => setViewMode('feed')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                viewMode === 'feed'
                  ? 'bg-violet-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Lent Görünüşü</span>
            </button>
            <button
              onClick={() => setViewMode('table')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                viewMode === 'table'
                  ? 'bg-violet-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              <span>Cədvəl</span>
            </button>
          </div>

          <button
            onClick={handleOpenCreateModal}
            className="flex items-center justify-center gap-2 py-2.5 px-5 bg-violet-600 hover:bg-violet-500 text-white font-bold text-xs uppercase tracking-wider rounded-xl shadow-[0_4px_16px_rgba(124,58,237,0.3)] transition-all cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Yeni Xəbər</span>
          </button>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <div className="bg-[#141521] border border-[#222437] p-4 rounded-xl flex items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Başlıq, kateqoriya və ya mətnə görə xəbər axtar..."
            className="w-full pl-9 pr-4 py-2 bg-[#1b1c2b] border border-[#2e3146] rounded-lg text-xs text-white placeholder-slate-500 focus:outline-none focus:border-violet-500 transition-colors"
          />
        </div>
        <div className="text-xs text-slate-400 font-semibold">
          Cəmi Xəbərlər: <span className="text-white font-bold">{filteredItems.length}</span>
        </div>
      </div>

      {/* Error notification */}
      {error && (
        <div className="p-3 bg-amber-500/10 border border-amber-500/20 text-amber-400 text-xs rounded-xl">
          {error}
        </div>
      )}

      {/* Main Content Area */}
      {isLoading ? (
        <div className="p-16 bg-[#141521] border border-[#222437] rounded-xl flex flex-col items-center justify-center gap-3 text-slate-400">
          <Loader2 className="w-8 h-8 animate-spin text-violet-400" />
          <span className="text-xs font-semibold">Xəbərlər yüklənir...</span>
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="p-16 bg-[#141521] border border-[#222437] rounded-xl text-center text-slate-500 space-y-3">
          <Newspaper className="w-12 h-12 mx-auto text-slate-600" />
          <p className="text-sm font-semibold text-slate-400">Heç bir xəbər tapılmadı.</p>
          <p className="text-xs">İlk elanınızı dərc etmək üçün yuxarıdakı &quot;Yeni Xəbər&quot; düyməsinə klikləyin.</p>
        </div>
      ) : viewMode === 'feed' ? (
        /* LIVE NEWS FEED VIEW */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredItems.map((item) => {
            const displayImg = getPrimaryMediaUrl(item.imageUrl)
            return (
              <div
                key={item.id}
                className="bg-[#141521] border border-[#222437] hover:border-violet-500/40 rounded-2xl overflow-hidden flex flex-col transition-all duration-300 hover:shadow-[0_8px_30px_rgba(124,58,237,0.15)] group"
              >
                {/* Hero / Cover Image */}
                <div className="h-48 bg-[#10111a] relative overflow-hidden flex items-center justify-center">
                  {displayImg && !brokenImageIds[item.id] ? (
                    <img
                      src={displayImg}
                      alt={getLocalizedTitle(item.title)}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      onError={() =>
                        setBrokenImageIds((prev) => ({ ...prev, [item.id]: true }))
                      }
                    />
                  ) : (
                    <div className="flex flex-col items-center justify-center gap-2 text-slate-600">
                      <Newspaper className="w-10 h-10" />
                      <span className="text-[10px] font-semibold uppercase tracking-wider">Üz Qabığı Şəkli Yoxdur</span>
                    </div>
                  )}

                  {/* Badges Overlay */}
                  <div className="absolute top-3 left-3 flex items-center gap-2">
                    <span className="px-2.5 py-1 rounded-full bg-violet-600/90 text-white font-bold text-[10px] uppercase tracking-wider backdrop-blur-md shadow">
                      {item.category || 'Ümumi'}
                    </span>
                    <span className={`px-2.5 py-1 rounded-full text-[9px] font-bold uppercase tracking-wider backdrop-blur-md shadow ${
                      item.status === 'PUBLISHED'
                        ? 'bg-emerald-500/90 text-white'
                        : item.status === 'ARCHIVED'
                        ? 'bg-slate-700/90 text-slate-200'
                        : 'bg-amber-500/90 text-white'
                    }`}>
                      {getXeberStatusLabel(item.status)}
                    </span>
                  </div>

                  {/* Read Time */}
                  <div className="absolute bottom-3 right-3 px-2 py-0.5 rounded-md bg-black/60 backdrop-blur-sm text-slate-300 text-[10px] font-medium flex items-center gap-1">
                    <Clock className="w-3 h-3 text-violet-400" />
                    <span>{item.readTimeMinutes || 5} dəq oxunma</span>
                  </div>
                </div>

                {/* Content Body */}
                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-2">
                    <h3 className="text-base font-bold text-white leading-snug line-clamp-2 group-hover:text-violet-300 transition-colors">
                      {getLocalizedTitle(item.title)}
                    </h3>
                    <p className="text-xs text-slate-400 line-clamp-3 leading-relaxed">
                      {getLocalizedTitle(item.shortDescription) || getLocalizedTitle(item.introText) || item.content || 'Xülasə əlavə edilməyib.'}
                    </p>
                  </div>

                  {/* Footer & Actions */}
                  <div className="pt-3 border-t border-[#222437] flex items-center justify-between gap-2">
                    <button
                      onClick={() => navigate(`/org/xeber/${item.id}`)}
                      className="text-xs font-bold text-violet-400 hover:text-violet-300 flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Tam Xəbəri Oxu</span>
                    </button>

                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => handleOpenEditModal(item)}
                        className="p-1.5 rounded-lg bg-[#1b1c2b] hover:bg-slate-800 text-slate-300 hover:text-white transition-colors cursor-pointer"
                        title="Xəbəri redaktə et"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDelete(item.id)}
                        className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 transition-colors cursor-pointer"
                        title="Xəbəri sil"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        /* TABLE VIEW */
        <div className="bg-[#141521] border border-[#222437] rounded-xl shadow-md overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#222437] text-slate-500 font-bold uppercase tracking-wider bg-[#10111a]">
                  <th className="py-3.5 px-4">Başlıq</th>
                  <th className="py-3.5 px-4">Kateqoriya</th>
                  <th className="py-3.5 px-4">Oxunma Müddəti</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Xülasə</th>
                  <th className="py-3.5 px-4 text-right">Əməliyyatlar</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#222437] text-slate-300">
                {filteredItems.map((item) => (
                  <tr key={item.id} className="hover:bg-[#191b2b] transition-colors">
                    <td 
                      onClick={() => navigate(`/org/xeber/${item.id}`)}
                      className="py-3.5 px-4 font-bold text-white max-w-xs truncate cursor-pointer hover:text-violet-300 transition-colors"
                    >
                      {getLocalizedTitle(item.title)}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="px-2.5 py-0.5 rounded bg-violet-500/10 border border-violet-500/20 text-violet-400 font-bold text-[10px] uppercase tracking-wider">
                        {item.category || 'Ümumi'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-400 font-medium">
                      {item.readTimeMinutes || 5} dəq
                    </td>
                    <td className="py-3.5 px-4">
                      <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider ${
                        item.status === 'PUBLISHED' 
                          ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400' 
                          : item.status === 'ARCHIVED'
                          ? 'bg-slate-500/10 border border-slate-500/20 text-slate-400'
                          : 'bg-amber-500/10 border border-amber-500/20 text-amber-400'
                      }`}>
                        {getXeberStatusLabel(item.status)}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-400 max-w-xs truncate">
                      {getLocalizedTitle(item.shortDescription) || getLocalizedTitle(item.introText) || item.content || '—'}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => navigate(`/org/xeber/${item.id}`)}
                          className="p-1.5 rounded-lg bg-violet-500/10 hover:bg-violet-500/20 text-violet-400 transition-colors cursor-pointer"
                          title="Xəbər önizləməsini aç"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleOpenEditModal(item)}
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
                          title="Xəbəri redaktə et"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDelete(item.id)}
                          className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 transition-colors cursor-pointer"
                          title="Xəbəri sil"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* FULL NEWS READER / DETAIL MODAL */}
      {viewingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md overflow-y-auto">
          <div className="w-full max-w-4xl bg-[#141521] border border-[#2e3146] rounded-2xl shadow-2xl overflow-hidden my-8 max-h-[90vh] flex flex-col">
            {/* Modal Header */}
            <div className="p-4 border-b border-[#222437] flex items-center justify-between bg-[#10111a]">
              <div className="flex items-center gap-2">
                <Newspaper className="w-5 h-5 text-violet-400" />
                <span className="text-xs font-bold text-white uppercase tracking-wider">Xəbər Oxuyucusu</span>
              </div>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => {
                    const toEdit = viewingItem
                    setViewingItem(null)
                    handleOpenEditModal(toEdit)
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-violet-600 hover:bg-violet-500 text-white rounded-lg text-xs font-bold transition-colors cursor-pointer"
                >
                  <Edit2 className="w-3 h-3" />
                  <span>Redaktə et</span>
                </button>
                <button
                  onClick={() => setViewingItem(null)}
                  className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto space-y-6">
              {/* Cover Image */}
              {getPrimaryMediaUrl(viewingItem.imageUrl) && (
                <div className="w-full h-72 rounded-xl overflow-hidden bg-[#0d0e17] border border-[#222437]">
                  <img
                    src={getPrimaryMediaUrl(viewingItem.imageUrl)}
                    alt={getLocalizedTitle(viewingItem.title)}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}

              {/* Tags & Metadata */}
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="px-3 py-1 rounded-full bg-violet-500/15 border border-violet-500/30 text-violet-300 font-bold text-xs">
                  {viewingItem.category || 'Ümumi'}
                </span>
                <span className="px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-bold text-xs flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" />
                  {getXeberStatusLabel(viewingItem.status)}
                </span>
                <span className="px-3 py-1 rounded-full bg-slate-800 text-slate-300 text-xs font-medium flex items-center gap-1">
                  <Clock className="w-3 h-3 text-slate-400" />
                  {viewingItem.readTimeMinutes || 5} dəq oxunma
                </span>
                {viewingItem.slug && (
                  <span className="px-3 py-1 rounded-full bg-slate-800/60 text-slate-400 font-mono text-[11px]">
                    slug: /{viewingItem.slug}
                  </span>
                )}
              </div>

              {/* Title & Short Description */}
              <div className="space-y-2">
                <h1 className="text-2xl sm:text-3xl font-extrabold text-white leading-tight">
                  {getLocalizedTitle(viewingItem.title)}
                </h1>
                {viewingItem.shortDescription && (
                  <p className="text-sm font-medium text-violet-300/90 leading-relaxed italic">
                    &quot;{getLocalizedTitle(viewingItem.shortDescription)}&quot;
                  </p>
                )}
              </div>

              {/* Intro Text */}
              {viewingItem.introText && (
                <div className="p-4 bg-[#1b1c2b] border-l-4 border-violet-500 rounded-r-xl text-xs text-slate-300 leading-relaxed">
                  {getLocalizedTitle(viewingItem.introText)}
                </div>
              )}

              {/* Main Content */}
              <div className="space-y-4 text-xs sm:text-sm text-slate-300 leading-relaxed whitespace-pre-line">
                {viewingItem.content || (viewingItem.sections && viewingItem.sections.map((s) => s.text).join('\n\n')) || 'Ətraflı mətn əlavə edilməyib.'}
              </div>

              {/* Featured Quote */}
              {viewingItem.quote && (
                <div className="p-5 bg-gradient-to-r from-violet-950/30 to-[#141521] border border-violet-500/30 rounded-2xl relative">
                  <QuoteIcon className="w-8 h-8 text-violet-400/20 absolute right-4 top-4" />
                  <p className="text-sm font-medium text-white italic">
                    "{viewingItem.quote}"
                  </p>
                  {viewingItem.quoteAuthor && (
                    <p className="text-xs font-bold text-violet-400 mt-2">
                      — {viewingItem.quoteAuthor}
                    </p>
                  )}
                </div>
              )}

              {/* SEO & Technical Schema Preview */}
              {(viewingItem.metaTitle || viewingItem.metaDescription || (viewingItem.metaKeywords && viewingItem.metaKeywords.length > 0) || viewingItem.schemaMarkup) && (
                <div className="pt-4 border-t border-[#222437] space-y-3">
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
                    <Globe className="w-3.5 h-3.5 text-violet-400" />
                    <span>SEO və Metaməlumat Təfərrüatları</span>
                  </h4>
                  <div className="p-4 bg-[#10111a] rounded-xl border border-[#222437] space-y-2 text-xs">
                    {viewingItem.metaTitle && (
                      <p><span className="text-slate-400 font-semibold">Meta Başlıq:</span> <span className="text-white">{viewingItem.metaTitle}</span></p>
                    )}
                    {viewingItem.metaDescription && (
                      <p><span className="text-slate-400 font-semibold">Meta Təsvir:</span> <span className="text-white">{getLocalizedTitle(viewingItem.metaDescription)}</span></p>
                    )}
                    {viewingItem.metaKeywords && viewingItem.metaKeywords.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5 pt-1">
                        <span className="text-slate-400 font-semibold">Açar Sözlər:</span>
                        {viewingItem.metaKeywords.map((kw, i) => (
                          <span key={i} className="px-2 py-0.5 rounded bg-violet-500/10 text-violet-300 text-[10px] font-mono">
                            {kw}
                          </span>
                        ))}
                      </div>
                    )}
                    {viewingItem.schemaMarkup && (
                      <div className="pt-2">
                        <span className="text-slate-400 font-semibold block mb-1">Sxem Qeydi (JSON-LD):</span>
                        <pre className="p-2.5 bg-[#0a0b12] rounded-lg text-[10px] font-mono text-emerald-400 overflow-x-auto border border-[#1b1c2b]">
                          {viewingItem.schemaMarkup}
                        </pre>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Detailed Create / Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm overflow-y-auto">
          <div className="w-full max-w-5xl bg-[#141521] border border-[#2e3146] rounded-2xl p-6 sm:p-8 shadow-2xl space-y-6 animate-scale-up max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#2e3146] pb-4">
              <h3 className="text-xl font-bold text-white flex items-center gap-2.5">
                <Newspaper className="w-6 h-6 text-violet-400" />
                <span>{editingItem ? 'Xəbəri Redaktə Et' : 'Yeni Xəbər Yarat'}</span>
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-white transition-colors cursor-pointer rounded-lg hover:bg-[#1b1c2b]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-6">
              {/* Multilingual Title & Content with Separate Textareas for AZ, EN, RU */}
              <MultilingualContentInput
                title={titles}
                onTitleChange={setTitles}
                content={contents}
                onContentChange={setContents}
                accentColor="violet"
                contentRows={6}
                requiredLanguages={['az']}
                titleLabel="Xəbər Başlığı"
                contentLabel="Xəbərin Mətni"
              />

              {/* Category, Read Time, and Status */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6">
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-200">Kateqoriya</label>
                  <input
                    type="text"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    placeholder="məs. Sağlamlıq, Elanlar"
                    className="w-full px-4 py-3 bg-[#1b1c2b] border border-[#2e3146] rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-violet-500 transition-colors"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-200">Oxunma Müddəti (dəqiqə)</label>
                  <input
                    type="number"
                    min={1}
                    value={readTimeMinutes}
                    onChange={(e) => setReadTimeMinutes(Number(e.target.value))}
                    className="w-full px-4 py-3 bg-[#1b1c2b] border border-[#2e3146] rounded-xl text-sm text-white focus:outline-none focus:border-violet-500 transition-colors"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-200">Status</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as any)}
                    className="w-full px-4 py-3 bg-[#1b1c2b] border border-[#2e3146] rounded-xl text-sm text-white focus:outline-none focus:border-violet-500 transition-colors"
                  >
                    <option value="PUBLISHED">Dərc edilib</option>
                    <option value="DRAFT">Qaralama</option>
                    <option value="ARCHIVED">Arxivlənib</option>
                  </select>
                </div>
              </div>

              <MultiImageUploadInput
                label="Xəbər Şəkilləri"
                ownerType="NEWS"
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
                accentColor="violet"
                disabled={isSaving}
                helperText="Hər xəbər üçün maksimum 5 şəkil yükləyə bilərsiniz. İlk şəkil əsas üz qabığı kimi istifadə olunur."
              />
              {imageSyncError && (
                <div className="p-3 bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs rounded-xl">
                  {imageSyncError}
                </div>
              )}

              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-200 flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5 text-violet-400" />
                  Qısa Təsvir
                  <span className="text-[10px] text-violet-400 font-mono ml-1">(AZ / EN / RU)</span>
                </label>
                {(['az', 'en', 'ru'] as const).map((lang) => (
                  <div key={lang} className="flex items-center gap-2">
                    <span className="w-6 text-xs font-bold text-slate-400 uppercase shrink-0">{lang}</span>
                    <input
                      type="text"
                      value={shortDescription[lang]}
                      onChange={(e) => setShortDescription({ ...shortDescription, [lang]: e.target.value })}
                      placeholder={`Qısa xülasə (${lang.toUpperCase()})...`}
                      className="flex-1 px-3 py-2 bg-[#1b1c2b] border border-[#2e3146] rounded-lg text-sm text-white placeholder-slate-500 focus:outline-none focus:border-violet-500 transition-colors"
                    />
                  </div>
                ))}
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-200 flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5 text-violet-400" />
                  Giriş Mətni
                  <span className="text-[10px] text-violet-400 font-mono ml-1">(AZ / EN / RU)</span>
                </label>
                {(['az', 'en', 'ru'] as const).map((lang) => (
                  <div key={lang} className="flex items-center gap-2">
                    <span className="w-6 text-xs font-bold text-slate-400 uppercase shrink-0">{lang}</span>
                    <textarea
                      rows={2}
                      value={introText[lang]}
                      onChange={(e) => setIntroText({ ...introText, [lang]: e.target.value })}
                      placeholder={`Giriş paraqrafı (${lang.toUpperCase()})...`}
                      className="flex-1 px-3 py-2 bg-[#1b1c2b] border border-[#2e3146] rounded-lg text-sm text-white placeholder-slate-500 focus:outline-none focus:border-violet-500 leading-relaxed transition-colors"
                    />
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-200">Seçilmiş Sitat</label>
                  <input
                    type="text"
                    value={quote}
                    onChange={(e) => setQuote(e.target.value)}
                    placeholder="Önə çıxarılan sitat..."
                    className="w-full px-4 py-3 bg-[#1b1c2b] border border-[#2e3146] rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-violet-500 transition-colors"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-200">Sitat Müəllifi</label>
                  <input
                    type="text"
                    value={quoteAuthor}
                    onChange={(e) => setQuoteAuthor(e.target.value)}
                    placeholder="Müəllifin adı..."
                    className="w-full px-4 py-3 bg-[#1b1c2b] border border-[#2e3146] rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-violet-500 transition-colors"
                  />
                </div>
              </div>

              {/* SEO & Metadata Section */}
              <div className="space-y-4 pt-4 border-t border-[#2e3146]">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-bold text-violet-400 uppercase tracking-wider flex items-center gap-2">
                    <Globe className="w-4 h-4" />
                    <span>SEO və Metaməlumat Sahələri</span>
                  </h4>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-slate-200">Xüsusi URL Slug</label>
                    <input
                      type="text"
                      value={slug}
                      onChange={(e) => setSlug(e.target.value)}
                      placeholder="məs. psixi-saglamliq-seminari-2026"
                      className="w-full px-4 py-3 bg-[#1b1c2b] border border-[#2e3146] rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-violet-500 transition-colors"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-slate-200">Meta Başlıq</label>
                    <input
                      type="text"
                      value={metaTitle}
                      onChange={(e) => setMetaTitle(e.target.value)}
                      placeholder="Axtarış mühərrikləri üçün başlıq..."
                      className="w-full px-4 py-3 bg-[#1b1c2b] border border-[#2e3146] rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-violet-500 transition-colors"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-200 flex items-center gap-1.5">
                    Meta Təsvir
                    <span className="text-[10px] text-violet-400 font-mono ml-1">(AZ / EN / RU)</span>
                  </label>
                  {(['az', 'en', 'ru'] as const).map((lang) => (
                    <div key={lang} className="flex items-center gap-2">
                      <span className="w-6 text-xs font-bold text-slate-400 uppercase shrink-0">{lang}</span>
                      <textarea
                        rows={2}
                        value={metaDescription[lang]}
                        onChange={(e) => setMetaDescription({ ...metaDescription, [lang]: e.target.value })}
                        placeholder={`Axtarış mühərriki təsviri (${lang.toUpperCase()})...`}
                        className="flex-1 px-3 py-2 bg-[#1b1c2b] border border-[#2e3146] rounded-lg text-sm text-white placeholder-slate-500 focus:outline-none focus:border-violet-500 leading-relaxed transition-colors"
                      />
                    </div>
                  ))}
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-200">Meta Açar Sözlər (vergüllə ayrılmış)</label>
                  <input
                    type="text"
                    value={metaKeywordsInput}
                    onChange={(e) => setMetaKeywordsInput(e.target.value)}
                    placeholder="məs. psixologiya, təlim, seminar, sağlamlıq"
                    className="w-full px-4 py-3 bg-[#1b1c2b] border border-[#2e3146] rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-violet-500 transition-colors"
                  />
                  {previewKeywords.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-1.5">
                      {previewKeywords.map((kw, i) => (
                        <span
                          key={i}
                          className="px-2.5 py-1 rounded-lg bg-violet-500/10 border border-violet-500/20 text-violet-300 text-xs font-mono flex items-center gap-1.5"
                        >
                          <Tag className="w-3 h-3" />
                          {kw}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-200 flex items-center justify-between">
                    <span>Sxem Qeydi (JSON-LD)</span>
                    <span className="text-xs text-slate-400 font-mono">application/ld+json</span>
                  </label>
                  <textarea
                    rows={4}
                    value={schemaMarkup}
                    onChange={(e) => setSchemaMarkup(e.target.value)}
                    placeholder='{"@context": "https://schema.org", "@type": "NewsArticle", "headline": "..."}'
                    className="w-full px-4 py-3 bg-[#1b1c2b] border border-[#2e3146] rounded-xl text-sm text-emerald-400 font-mono placeholder-slate-600 focus:outline-none focus:border-violet-500 leading-relaxed transition-colors"
                  />
                  {jsonError && (
                    <p className="text-xs text-rose-400 font-mono mt-1">{jsonError}</p>
                  )}
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-[#2e3146]">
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
                  className="px-7 py-3 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-sm font-bold transition-all flex items-center gap-2.5 cursor-pointer shadow-[0_4px_16px_rgba(124,58,237,0.3)]"
                >
                  {isSaving && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{editingItem ? 'Dəyişiklikləri Yadda Saxla' : 'Xəbəri Dərc Et'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
