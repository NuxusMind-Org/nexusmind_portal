import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { 
  Plus, 
  Edit2, 
  Trash2, 
  BookOpen, 
  Loader2, 
  Search, 
  X, 
  Sparkles, 
  Layers, 
  Tag, 
  Globe,
  Eye,
  LayoutGrid,
  List,
  Quote as QuoteIcon,
  CheckCircle2,
  User
} from 'lucide-react'
import { contentService } from '../../../../api/services/contentService'
import { imageService, MAX_CONTENT_IMAGES } from '../../../../api/services/imageService'
import type { MeqaleResponseDto, MeqaleRequestDto, HighlightCard, ContentSection, TitleDto, ImageResponseDto } from '../../../../types/portalDtos'
import { MultiImageUploadInput, MultilingualContentInput } from '../../../../components/forms'
import {
  getLocalizedTitle,
  createEmptyTitleDto,
  createEmptyMultilingualContent,
  normalizeTitleDto,
  isTitleValid,
  type MultilingualContent
} from '../../../../utils/multilingual'
import { resolveMediaUrl } from '../../../../utils/mediaUrl'

function getMeqaleStatusLabel(status?: string): string {
  switch (status) {
    case 'DRAFT':
      return 'Qaralama'
    case 'ARCHIVED':
      return 'Arxivlənib'
    case 'PUBLISHED':
    default:
      return 'Dərc edilib'
  }
}

export default function MeqaleManagement() {
  const navigate = useNavigate()
  const [items, setItems] = useState<MeqaleResponseDto[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [viewMode, setViewMode] = useState<'feed' | 'table'>('feed')
  const [brokenImageIds, setBrokenImageIds] = useState<Record<number, boolean>>({})

  // Modal States
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<MeqaleResponseDto | null>(null)
  const [viewingItem, setViewingItem] = useState<MeqaleResponseDto | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  // Form Fields matching exact Backend Schema
  const [titles, setTitles] = useState<TitleDto>(createEmptyTitleDto())
  const [contents, setContents] = useState<MultilingualContent>(createEmptyMultilingualContent())
  const [shortDescription, setShortDescription] = useState<TitleDto>(createEmptyTitleDto())
  const [introText, setIntroText] = useState<TitleDto>(createEmptyTitleDto())
  const [quote, setQuote] = useState('')
  const [imageUrl, setImageUrl] = useState('')
  const [existingImages, setExistingImages] = useState<ImageResponseDto[]>([])
  const [deletedImageIds, setDeletedImageIds] = useState<number[]>([])
  const [pendingFiles, setPendingFiles] = useState<File[]>([])
  const [isLoadingImages, setIsLoadingImages] = useState(false)
  const [imageSyncError, setImageSyncError] = useState<string | null>(null)
  const [category, setCategory] = useState('')
  const [doctorId, setDoctorId] = useState<number | string>('')
  const [status, setStatus] = useState<'DRAFT' | 'PUBLISHED' | 'ARCHIVED'>('PUBLISHED')
  const [author, setAuthor] = useState('')

  // SEO & Keywords State
  const [metaTitle, setMetaTitle] = useState('')
  const [metaDescription, setMetaDescription] = useState<TitleDto>(createEmptyTitleDto())
  const [slug, setSlug] = useState('')
  const [metaKeywordsInput, setMetaKeywordsInput] = useState('')
  const [schemaMarkup, setSchemaMarkup] = useState('')
  const [jsonError, setJsonError] = useState<string | null>(null)

  // Structured Sections & Highlight Cards Arrays
  const [sections, setSections] = useState<ContentSection[]>([{ title: 'Əsas Bölmə', text: '' }])
  const [highlightCards, setHighlightCards] = useState<HighlightCard[]>([])

  const fetchItems = async () => {
    setIsLoading(true)
    setError(null)
    try {
      // Use admin endpoint (GET /meqale/admin/all) so DRAFT and ARCHIVED articles are visible
      const pageData = await contentService
        .getAllMeqaleForAdmin({ page: 0, size: 100 })
        .catch(() => null)
      if (pageData && Array.isArray(pageData.content)) {
        setItems(pageData.content)
      } else {
        const data = await contentService.getAllMeqale()
        setItems(Array.isArray(data) ? data : (data as any)?.content || [])
      }
      setBrokenImageIds({})
    } catch (err) {
      console.error('Failed to fetch articles', err)
      setError('Məqalələr yüklənə bilmədi.')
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
    setQuote('')
    setImageUrl('')
    setExistingImages([])
    setDeletedImageIds([])
    setPendingFiles([])
    setIsLoadingImages(false)
    setImageSyncError(null)
    setCategory('Psixologiya')
    setDoctorId('')
    setStatus('PUBLISHED')
    setAuthor('BPM Redaksiya')
    setSections([{ title: 'Əsas Bölmə', text: '' }])
    setHighlightCards([])
    setMetaTitle('')
    setMetaDescription(createEmptyTitleDto())
    setSlug('')
    setMetaKeywordsInput('')
    setSchemaMarkup('')
    setJsonError(null)
    setIsModalOpen(true)
  }

  const handleOpenEditModal = (item: MeqaleResponseDto) => {
    setEditingItem(item)
    setTitles(normalizeTitleDto(item.title))
    const firstSection = item.sections && item.sections.length > 0 ? item.sections[0] : null
    const firstSectionText = firstSection
      ? (typeof firstSection.text === 'object' ? getLocalizedTitle(firstSection.text) : firstSection.text || '')
      : ''
    setContents({
      az: item.content || firstSectionText || '',
      en: (item.sections && item.sections.length > 1 ? (typeof item.sections[1].text === 'object' ? getLocalizedTitle(item.sections[1].text) : item.sections[1].text) : '') || '',
      ru: (item.sections && item.sections.length > 2 ? (typeof item.sections[2].text === 'object' ? getLocalizedTitle(item.sections[2].text) : item.sections[2].text) : '') || ''
    })
    setShortDescription(normalizeTitleDto(item.shortDescription))
    setIntroText(normalizeTitleDto(item.introText))
    setQuote(item.quote || '')
    setImageUrl(item.imageUrl || '')
    setExistingImages([])
    setDeletedImageIds([])
    setPendingFiles([])
    setImageSyncError(null)
    setIsLoadingImages(true)
    imageService
      .getImages('ARTICLE', item.id)
      .then((imgs) => setExistingImages(imgs))
      .catch((err) => console.error('Failed to fetch article images', err))
      .finally(() => setIsLoadingImages(false))
    setCategory(item.category || 'Psixologiya')
    setDoctorId(item.doctorId || '')
    setStatus((item.status as any) || 'PUBLISHED')
    setAuthor(item.author || 'BPM Redaksiya')
    setMetaTitle(item.metaTitle || '')
    setMetaDescription(normalizeTitleDto(item.metaDescription))
    setSlug(item.slug || '')
    setMetaKeywordsInput(item.metaKeywords ? item.metaKeywords.join(', ') : '')
    setSchemaMarkup(item.schemaMarkup || '')
    setJsonError(null)
    
    // Populate sections array or fallback from content
    if (item.sections && item.sections.length > 0) {
      setSections(
        item.sections.map((s) => ({
          title: typeof s.title === 'object' ? getLocalizedTitle(s.title) : s.title || '',
          text: typeof s.text === 'object' ? getLocalizedTitle(s.text) : s.text || '',
        }))
      )
    } else {
      setSections([{ title: 'Əsas Bölmə', text: item.content || '' }])
    }

    // Populate highlight cards
    if (item.highlightCards && item.highlightCards.length > 0) {
      setHighlightCards(
        item.highlightCards.map((c) => ({
          icon: c.icon || 'Sparkles',
          title: c.title || '',
          text: c.text || '',
        }))
      )
    } else {
      setHighlightCards([])
    }
    setIsModalOpen(true)
  }

  // Section Handlers
  const handleAddSection = () => {
    setSections([...sections, { title: '', text: '' }])
  }

  const handleUpdateSection = (index: number, field: keyof ContentSection, val: string) => {
    const updated = [...sections]
    updated[index] = { ...updated[index], [field]: val }
    setSections(updated)
  }

  const handleRemoveSection = (index: number) => {
    setSections(sections.filter((_, i) => i !== index))
  }

  // Highlight Card Handlers
  const handleAddHighlightCard = () => {
    setHighlightCards([...highlightCards, { icon: 'Sparkles', title: '', text: '' }])
  }

  const handleUpdateHighlightCard = (index: number, field: keyof HighlightCard, val: string) => {
    const updated = [...highlightCards]
    updated[index] = { ...updated[index], [field]: val }
    setHighlightCards(updated)
  }

  const handleRemoveHighlightCard = (index: number) => {
    setHighlightCards(highlightCards.filter((_, i) => i !== index))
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

    const primaryTitle = titles.az.trim() || titles.en.trim() || titles.ru.trim() || 'Məqalə Başlığı'
    const completeTitle: TitleDto = {
      az: titles.az.trim() || primaryTitle,
      en: titles.en.trim() || primaryTitle,
      ru: titles.ru.trim() || primaryTitle
    }

    // Filter out empty sections & cards
    const cleanedSections = sections
      .filter((s) => s.text && s.text.trim().length > 0)
      .map((s) => ({
        title: typeof s.title === 'object' ? s.title : { az: s.title || primaryTitle, en: s.title || primaryTitle, ru: s.title || primaryTitle },
        text: { az: s.text.trim(), en: s.text.trim(), ru: s.text.trim() } as TitleDto
      }))

    // Add multilingual content sections if provided
    if (contents.en.trim()) {
      cleanedSections.push({
        title: { ...completeTitle, az: `${completeTitle.az} (EN)` },
        text: { az: contents.en.trim(), en: contents.en.trim(), ru: contents.en.trim() } as TitleDto
      })
    }
    if (contents.ru.trim()) {
      cleanedSections.push({
        title: { ...completeTitle, az: `${completeTitle.az} (RU)` },
        text: { az: contents.ru.trim(), en: contents.ru.trim(), ru: contents.ru.trim() } as TitleDto
      })
    }

    const cleanedCards = highlightCards
      .filter((c) => c.title && c.title.trim().length > 0)
      .map((c) => ({ icon: c.icon?.trim() || 'Sparkles', title: c.title.trim(), text: c.text?.trim() || '' }))

    const mainContentFallback = contents.az.trim() || (cleanedSections.length > 0 ? getLocalizedTitle(cleanedSections[0].text) : '') || getLocalizedTitle(introText).trim() || getLocalizedTitle(shortDescription).trim() || primaryTitle

    const parsedKeywords = metaKeywordsInput
      .split(',')
      .map((k) => k.trim())
      .filter((k) => k.length > 0)

    const payload: MeqaleRequestDto = {
      title: completeTitle,
      shortDescription: isTitleValid(shortDescription) ? shortDescription : undefined,
      introText: isTitleValid(introText) ? introText : undefined,
      quote: quote.trim() || undefined,
      imageUrl: imageUrl.trim() || undefined,
      category: category.trim() || 'Psixologiya',
      author: author.trim() || 'BPM Redaksiya',
      doctorId: doctorId !== '' ? Number(doctorId) : undefined,
      status: status,
      sections: cleanedSections.length > 0 ? cleanedSections : [{ title: completeTitle, text: { az: mainContentFallback, en: mainContentFallback, ru: mainContentFallback } }],
      highlightCards: cleanedCards.length > 0 ? cleanedCards : undefined,
      content: mainContentFallback,
      metaTitle: metaTitle.trim() || undefined,
      metaDescription: isTitleValid(metaDescription) ? metaDescription : undefined,
      slug: slug.trim() || undefined,
      schemaMarkup: schemaMarkup.trim() || undefined,
      metaKeywords: parsedKeywords.length > 0 ? parsedKeywords : undefined,
    }

    setImageSyncError(null)
    try {
      let savedItem: MeqaleResponseDto
      if (editingItem) {
        savedItem = await contentService.updateMeqale(editingItem.id, payload)
      } else {
        savedItem = await contentService.createMeqale(payload)
      }

      const ownerId = savedItem?.id ?? editingItem?.id
      if (ownerId && (deletedImageIds.length > 0 || pendingFiles.length > 0)) {
        try {
          const syncedImages = await imageService.syncOwnerImages({
            ownerType: 'ARTICLE',
            ownerId,
            deletedImageIds,
            pendingFiles,
          })
          const primaryImageUrl = syncedImages[0]?.url
          if (primaryImageUrl !== (payload.imageUrl || undefined)) {
            await contentService
              .updateMeqale(ownerId, { ...payload, imageUrl: primaryImageUrl || '' })
              .catch(() => null)
          }
        } catch (imgErr) {
          console.error('Failed to sync article images', imgErr)
          setEditingItem(savedItem)
          setImageSyncError(
            'Məqalə yadda saxlandı, lakin şəkillər sinxronlaşdırılarkən xəta baş verdi. Yenidən "Yadda Saxla" düyməsini klikləyərək təkrar cəhd edə bilərsiniz.'
          )
          imageService
            .getImages('ARTICLE', ownerId)
            .then((imgs) => setExistingImages(imgs))
            .catch(() => null)
          fetchItems()
          return
        }
      }

      setIsModalOpen(false)
      fetchItems()
    } catch (err) {
      console.error('Failed to save article', err)
      alert('Məqalə yadda saxlanılmadı. Zəhmət olmasa bütün sahələri yoxlayın.')
    } finally {
      setIsSaving(false)
    }
  }

  const handleDelete = async (id: number) => {
    if (!window.confirm('Bu məqaləni silmək istədiyinizə əminsiniz?')) return
    try {
      await contentService.deleteMeqale(id)
      setItems(items.filter((item) => item.id !== id))
      if (viewingItem && viewingItem.id === id) {
        setViewingItem(null)
      }
    } catch (err) {
      console.error('Failed to delete article', err)
      alert('Məqalə silinə bilmədi.')
    }
  }

  const filteredItems = items.filter((item) => {
    const rawTitle = item.title
    const localizedTitle = getLocalizedTitle(rawTitle)
    const allTitles = typeof rawTitle === 'object' && rawTitle !== null
      ? `${rawTitle.az || ''} ${rawTitle.en || ''} ${rawTitle.ru || ''}`
      : rawTitle || ''
    const q = searchQuery.toLowerCase()
    return (
      localizedTitle.toLowerCase().includes(q) ||
      allTitles.toLowerCase().includes(q) ||
      (item.shortDescription && getLocalizedTitle(item.shortDescription).toLowerCase().includes(q)) ||
      (item.introText && getLocalizedTitle(item.introText).toLowerCase().includes(q)) ||
      (item.author && item.author.toLowerCase().includes(q)) ||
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
            <BookOpen className="w-7 h-7 text-indigo-400" />
            <span>Məqalə İdarəetməsi</span>
          </h1>
          <p className="text-xs text-slate-400 font-medium mt-1">
            Ətraflı məqalələri, əsas məqamları və klinik psixologiya yazılarını idarə edin, dərc edin və nəzərdən keçirin.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {/* View Mode Toggle */}
          <div className="flex items-center p-1 bg-[#141521] border border-[#2e3146] rounded-xl">
            <button
              onClick={() => setViewMode('feed')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                viewMode === 'feed'
                  ? 'bg-indigo-600 text-white shadow-sm'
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
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              <span>Cədvəl</span>
            </button>
          </div>

          <button
            onClick={handleOpenCreateModal}
            className="flex items-center justify-center gap-2 py-2.5 px-5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs uppercase tracking-wider rounded-xl shadow-[0_4px_16px_rgba(99,102,241,0.3)] transition-all cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Yeni Məqalə</span>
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
            placeholder="Məqalələri başlıq, müəllif, kateqoriya və ya xülasəyə görə axtarın..."
            className="w-full pl-9 pr-4 py-2 bg-[#1b1c2b] border border-[#2e3146] rounded-lg text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-colors"
          />
        </div>
        <div className="text-xs text-slate-400 font-semibold">
          Ümumi Məqalələr: <span className="text-white font-bold">{filteredItems.length}</span>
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
          <Loader2 className="w-8 h-8 animate-spin text-indigo-400" />
          <span className="text-xs font-semibold">Məqalələr yüklənir...</span>
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="p-16 bg-[#141521] border border-[#222437] rounded-xl text-center text-slate-500 space-y-3">
          <BookOpen className="w-12 h-12 mx-auto text-slate-600" />
          <p className="text-sm font-semibold text-slate-400">Məqalə tapılmadı.</p>
          <p className="text-xs">İlk məqalənizi hazırlamaq üçün yuxarıdakı «Yeni Məqalə» düyməsinə klikləyin.</p>
        </div>
      ) : viewMode === 'feed' ? (
        /* LIVE ARTICLES FEED VIEW */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredItems.map((item) => {
            const displayImg = resolveMediaUrl(item.imageUrl)
            const sectionCount = item.sections ? item.sections.length : 0
            const cardCount = item.highlightCards ? item.highlightCards.length : 0

            return (
              <div
                key={item.id}
                className="bg-[#141521] border border-[#222437] hover:border-indigo-500/40 rounded-2xl overflow-hidden flex flex-col transition-all duration-300 hover:shadow-[0_8px_30px_rgba(99,102,241,0.15)] group"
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
                      <BookOpen className="w-10 h-10" />
                      <span className="text-[10px] font-semibold uppercase tracking-wider">Örtük Şəkli Yoxdur</span>
                    </div>
                  )}

                  {/* Badges Overlay */}
                  <div className="absolute top-3 left-3 flex items-center gap-2">
                    <span className="px-2.5 py-1 rounded-full bg-indigo-600/90 text-white font-bold text-[10px] uppercase tracking-wider backdrop-blur-md shadow">
                      {item.category || 'Psixologiya'}
                    </span>
                    <span className={`px-2.5 py-1 rounded-full text-[9px] font-bold uppercase tracking-wider backdrop-blur-md shadow ${
                      item.status === 'PUBLISHED'
                        ? 'bg-emerald-500/90 text-white'
                        : item.status === 'ARCHIVED'
                        ? 'bg-slate-700/90 text-slate-200'
                        : 'bg-amber-500/90 text-white'
                    }`}>
                      {getMeqaleStatusLabel(item.status)}
                    </span>
                  </div>

                  {/* Author / Doctor */}
                  <div className="absolute bottom-3 left-3 px-2.5 py-1 rounded-lg bg-black/70 backdrop-blur-sm text-slate-200 text-[10px] font-medium flex items-center gap-1.5">
                    <User className="w-3 h-3 text-indigo-400" />
                    <span>{item.author || 'BPM Redaksiya'}</span>
                  </div>
                </div>

                {/* Card Header & Title */}
                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-2">
                    <h3 className="text-base font-bold text-white leading-snug line-clamp-2 group-hover:text-indigo-300 transition-colors">
                      {getLocalizedTitle(item.title)}
                    </h3>
                    <p className="text-xs text-slate-400 line-clamp-3 leading-relaxed">
                      {getLocalizedTitle(item.shortDescription) || getLocalizedTitle(item.introText) || item.content || 'Xülasə mövcud deyil.'}
                    </p>

                    {/* Section / Highlights Indicators */}
                    <div className="flex items-center gap-2 pt-2">
                      {sectionCount > 0 && (
                        <span className="px-2 py-0.5 rounded bg-slate-800 text-[10px] font-medium text-slate-300 flex items-center gap-1">
                          <Layers className="w-2.5 h-2.5 text-indigo-400" />
                          <span>{sectionCount} Bölmə</span>
                        </span>
                      )}
                      {cardCount > 0 && (
                        <span className="px-2 py-0.5 rounded bg-indigo-500/10 text-[10px] font-medium text-indigo-300 flex items-center gap-1">
                          <Sparkles className="w-2.5 h-2.5" />
                          <span>{cardCount} Əsas Məqam</span>
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Footer & Actions */}
                  <div className="pt-3 border-t border-[#222437] flex items-center justify-between gap-2">
                    <button
                      onClick={() => navigate(`/org/meqale/${item.id}`)}
                      className="text-xs font-bold text-indigo-400 hover:text-indigo-300 flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Tam Məqaləni Oxu</span>
                    </button>

                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => handleOpenEditModal(item)}
                        className="p-1.5 rounded-lg bg-[#1b1c2b] hover:bg-slate-800 text-slate-300 hover:text-white transition-colors cursor-pointer"
                        title="Məqaləni redaktə et"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDelete(item.id)}
                        className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 transition-colors cursor-pointer"
                        title="Məqaləni sil"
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
                  <th className="py-3.5 px-4">Müəllif</th>
                  <th className="py-3.5 px-4">Kateqoriya</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Bölmələr</th>
                  <th className="py-3.5 px-4 text-right">Əməliyyatlar</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#222437] text-slate-300">
                {filteredItems.map((item) => (
                  <tr key={item.id} className="hover:bg-[#191b2b] transition-colors">
                    <td 
                      onClick={() => navigate(`/org/meqale/${item.id}`)}
                      className="px-5 py-4 font-medium text-white max-w-xs truncate cursor-pointer hover:text-indigo-300 transition-colors"
                    >
                      {getLocalizedTitle(item.title)}
                    </td>
                    <td className="py-3.5 px-4 text-slate-300 font-medium">
                      {item.author || 'BPM Redaksiya'}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="px-2.5 py-0.5 rounded bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 font-bold text-[10px] uppercase tracking-wider">
                        {item.category || 'Psixologiya'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider ${
                        item.status === 'PUBLISHED' 
                          ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400' 
                          : item.status === 'ARCHIVED'
                          ? 'bg-slate-500/10 border border-slate-500/20 text-slate-400'
                          : 'bg-amber-500/10 border border-amber-500/20 text-amber-400'
                      }`}>
                        {getMeqaleStatusLabel(item.status)}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-400">
                      {item.sections ? `${item.sections.length} bölmə` : 'Tək bölmə'}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => navigate(`/org/meqale/${item.id}`)}
                          className="p-1.5 rounded-lg bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-400 transition-colors cursor-pointer"
                          title="Tam Məqalə Önizləməsini Aç"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleOpenEditModal(item)}
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
                          title="Məqaləni redaktə et"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDelete(item.id)}
                          className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 transition-colors cursor-pointer"
                          title="Məqaləni sil"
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

      {/* FULL ARTICLE READER / DETAIL MODAL */}
      {viewingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md overflow-y-auto">
          <div className="w-full max-w-4xl bg-[#141521] border border-[#2e3146] rounded-2xl shadow-2xl overflow-hidden my-8 max-h-[90vh] flex flex-col">
            {/* Header */}
            <div className="p-4 border-b border-[#222437] flex items-center justify-between bg-[#10111a]">
              <div className="flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-indigo-400" />
                <span className="text-xs font-bold text-white uppercase tracking-wider">Məqalə Oxuyucusu</span>
              </div>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => {
                    const toEdit = viewingItem
                    setViewingItem(null)
                    handleOpenEditModal(toEdit)
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-bold transition-colors cursor-pointer"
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
              {resolveMediaUrl(viewingItem.imageUrl) && (
                <div className="w-full h-72 rounded-xl overflow-hidden bg-[#0d0e17] border border-[#222437]">
                  <img
                    src={resolveMediaUrl(viewingItem.imageUrl)}
                    alt={getLocalizedTitle(viewingItem.title)}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}

              {/* Tags & Metadata */}
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="px-3 py-1 rounded-full bg-indigo-500/15 border border-indigo-500/30 text-indigo-300 font-bold text-xs">
                  {viewingItem.category || 'Psixologiya'}
                </span>
                <span className="px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-bold text-xs flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" />
                  {getMeqaleStatusLabel(viewingItem.status)}
                </span>
                <span className="px-3 py-1 rounded-full bg-slate-800 text-slate-300 text-xs font-medium flex items-center gap-1.5">
                  <User className="w-3 h-3 text-indigo-400" />
                  <span>{viewingItem.author || 'BPM Redaksiya'}</span>
                </span>
                {viewingItem.doctorId && (
                  <span className="px-3 py-1 rounded-full bg-indigo-950/60 border border-indigo-500/30 text-indigo-300 text-xs font-mono">
                    Həkim ID: #{viewingItem.doctorId}
                  </span>
                )}
              </div>

              {/* Title & Description */}
              <div className="space-y-2">
                <h1 className="text-2xl sm:text-3xl font-extrabold text-white leading-tight">
                  {getLocalizedTitle(viewingItem.title)}
                </h1>
                {viewingItem.shortDescription && (
                  <p className="text-sm font-medium text-indigo-300/90 leading-relaxed italic">
                    &quot;{getLocalizedTitle(viewingItem.shortDescription)}&quot;
                  </p>
                )}
              </div>

              {/* Intro Text */}
              {viewingItem.introText && (
                <div className="p-4 bg-[#1b1c2b] border-l-4 border-indigo-500 rounded-r-xl text-xs text-slate-300 leading-relaxed">
                  {getLocalizedTitle(viewingItem.introText)}
                </div>
              )}

              {/* Highlight Cards Grid (if present) */}
              {viewingItem.highlightCards && viewingItem.highlightCards.length > 0 && (
                <div className="space-y-3 pt-2">
                  <h4 className="text-xs font-bold text-indigo-400 uppercase tracking-wider flex items-center gap-2">
                    <Sparkles className="w-4 h-4" />
                    <span>Əsas Məqamlar və Nəticələr</span>
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {viewingItem.highlightCards.map((card, idx) => (
                      <div
                        key={idx}
                        className="p-4 rounded-xl bg-gradient-to-br from-indigo-950/20 to-[#1b1c2b] border border-indigo-500/20 space-y-1.5"
                      >
                        <div className="flex items-center gap-2 text-indigo-300 font-bold text-xs">
                          <Sparkles className="w-3.5 h-3.5 shrink-0 text-indigo-400" />
                          <span>{card.title}</span>
                        </div>
                        {card.text && (
                          <p className="text-xs text-slate-400 leading-relaxed">{card.text}</p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Structured Sections Reader */}
              {viewingItem.sections && viewingItem.sections.length > 0 ? (
                <div className="space-y-5 pt-2">
                  {viewingItem.sections.map((section, idx) => (
                    <div key={idx} className="space-y-2">
                      <h3 className="text-sm font-bold text-white flex items-center gap-2 pb-1 border-b border-[#222437]">
                        <span className="w-5 h-5 rounded-full bg-indigo-600/30 text-indigo-400 text-[10px] font-mono flex items-center justify-center shrink-0">
                          {idx + 1}
                        </span>
                        <span>{typeof section.title === 'object' ? getLocalizedTitle(section.title) : section.title}</span>
                      </h3>
                      <p className="text-xs sm:text-sm text-slate-300 leading-relaxed whitespace-pre-line">
                        {typeof section.text === 'object' ? getLocalizedTitle(section.text) : section.text}
                      </p>
                    </div>
                  ))}
                </div>
              ) : viewingItem.content ? (
                <div className="space-y-3 text-xs sm:text-sm text-slate-300 leading-relaxed whitespace-pre-line">
                  {viewingItem.content}
                </div>
              ) : null}

              {/* Featured Quote */}
              {viewingItem.quote && (
                <div className="p-5 bg-gradient-to-r from-indigo-950/30 to-[#141521] border border-indigo-500/30 rounded-2xl relative">
                  <QuoteIcon className="w-8 h-8 text-indigo-400/20 absolute right-4 top-4" />
                  <p className="text-sm font-medium text-white italic">
                    &quot;{viewingItem.quote}&quot;
                  </p>
                </div>
              )}

              {/* SEO & Technical Schema Preview */}
              {((viewingItem.metaKeywords && viewingItem.metaKeywords.length > 0) || viewingItem.schemaMarkup) && (
                <div className="pt-4 border-t border-[#222437] space-y-3">
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
                    <Globe className="w-3.5 h-3.5 text-indigo-400" />
                    <span>SEO və Metaməlumat Detalları</span>
                  </h4>
                  <div className="p-4 bg-[#10111a] rounded-xl border border-[#222437] space-y-2 text-xs">
                    {viewingItem.metaKeywords && viewingItem.metaKeywords.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-slate-400 font-semibold">Açar sözlər:</span>
                        {viewingItem.metaKeywords.map((kw, i) => (
                          <span key={i} className="px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-300 text-[10px] font-mono">
                            {kw}
                          </span>
                        ))}
                      </div>
                    )}
                    {viewingItem.schemaMarkup && (
                      <div className="pt-2">
                        <span className="text-slate-400 font-semibold block mb-1">Sxem İşarələməsi (JSON-LD):</span>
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
                <BookOpen className="w-6 h-6 text-indigo-400" />
                <span>{editingItem ? 'Məqaləni Redaktə Et' : 'Yeni Məqalə Yarat'}</span>
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-white transition-colors cursor-pointer rounded-lg hover:bg-[#1b1c2b]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-6">
              {/* Section 1: Core Multilingual Fields */}
              <div className="space-y-4">
                <MultilingualContentInput
                  title={titles}
                  onTitleChange={setTitles}
                  content={contents}
                  onContentChange={setContents}
                  accentColor="indigo"
                  contentRows={6}
                  requiredLanguages={['az']}
                  titleLabel="Məqalə Başlığı"
                  contentLabel="Əsas Məqalə Məzmunu"
                />
                
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6">
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-slate-200">Kateqoriya</label>
                    <input
                      type="text"
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      placeholder="məs. Psixologiya, Terapiya, Rifah"
                      className="w-full px-4 py-3 bg-[#1b1c2b] border border-[#2e3146] rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-colors"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-slate-200">Müəllif</label>
                    <input
                      type="text"
                      value={author}
                      onChange={(e) => setAuthor(e.target.value)}
                      placeholder="məs. Dr. Leyla Əliyeva və ya BPM Redaksiya"
                      className="w-full px-4 py-3 bg-[#1b1c2b] border border-[#2e3146] rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-colors"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-slate-200">Status</label>
                    <select
                      value={status}
                      onChange={(e) => setStatus(e.target.value as any)}
                      className="w-full px-4 py-3 bg-[#1b1c2b] border border-[#2e3146] rounded-xl text-sm text-white focus:outline-none focus:border-indigo-500 transition-colors"
                    >
                      <option value="PUBLISHED">Dərc edilib</option>
                      <option value="DRAFT">Qaralama</option>
                      <option value="ARCHIVED">Arxivlənib</option>
                    </select>
                  </div>
                </div>

                <MultiImageUploadInput
                  label="Məqalə Şəkilləri"
                  ownerType="ARTICLE"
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
                  accentColor="indigo"
                  disabled={isSaving}
                  helperText="Hər məqalə üçün maksimum 5 şəkil yükləyə bilərsiniz. İlk şəkil əsas örtük şəkli kimi istifadə olunur."
                />
                {imageSyncError && (
                  <div className="p-3 bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs rounded-xl">
                    {imageSyncError}
                  </div>
                )}
              </div>

              {/* Section 2: Summary & Quotes */}
              <div className="space-y-4 pt-4 border-t border-[#2e3146]">
                <h4 className="text-sm font-bold text-indigo-400 uppercase tracking-wider">2. Giriş və Seçilmiş Sitat</h4>
                
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-200 flex items-center gap-1.5">
                    <Globe className="w-3.5 h-3.5 text-indigo-400" />
                    Qısa Təsvir
                  </label>
                  {(['az', 'en', 'ru'] as const).map((lang) => (
                    <div key={lang} className="flex items-center gap-2">
                      <span className="w-6 text-xs font-bold text-slate-400 uppercase shrink-0">{lang}</span>
                      <input
                        type="text"
                        value={shortDescription[lang]}
                        onChange={(e) => setShortDescription({ ...shortDescription, [lang]: e.target.value })}
                        placeholder={`Kart önizləməsi üçün qısa xülasə (${lang.toUpperCase()})...`}
                        className="flex-1 px-3 py-2 bg-[#1b1c2b] border border-[#2e3146] rounded-lg text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-colors"
                      />
                    </div>
                  ))}
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-200 flex items-center gap-1.5">
                    <Globe className="w-3.5 h-3.5 text-indigo-400" />
                    Giriş Abzası
                  </label>
                  {(['az', 'en', 'ru'] as const).map((lang) => (
                    <div key={lang} className="flex items-center gap-2">
                      <span className="w-6 text-xs font-bold text-slate-400 uppercase shrink-0">{lang}</span>
                      <textarea
                        rows={2}
                        value={introText[lang]}
                        onChange={(e) => setIntroText({ ...introText, [lang]: e.target.value })}
                        placeholder={`Giriş abzası (${lang.toUpperCase()})...`}
                        className="flex-1 px-3 py-2 bg-[#1b1c2b] border border-[#2e3146] rounded-lg text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 leading-relaxed transition-colors"
                      />
                    </div>
                  ))}
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-200">Əsas Nəticə Sitatı</label>
                  <input
                    type="text"
                    value={quote}
                    onChange={(e) => setQuote(e.target.value)}
                    placeholder="İlhamverici və ya klinik nəticə sitatı..."
                    className="w-full px-4 py-3 bg-[#1b1c2b] border border-[#2e3146] rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-colors"
                  />
                </div>
              </div>

              {/* Section 3: Highlight Cards */}
              <div className="space-y-4 pt-4 border-t border-[#2e3146]">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-sm font-bold text-indigo-400 uppercase tracking-wider flex items-center gap-2">
                      <Sparkles className="w-4 h-4" />
                      <span>Vurğulanan Kartlar</span>
                    </h4>
                    <p className="text-xs text-slate-400">Başlıq və mətnlə vurğulanan əsas məqam kartları əlavə edin.</p>
                  </div>
                  <button
                    type="button"
                    onClick={handleAddHighlightCard}
                    className="px-4 py-2 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-400 border border-indigo-500/20 rounded-xl text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Kart Əlavə Et</span>
                  </button>
                </div>

                {highlightCards.length === 0 ? (
                  <p className="text-xs text-slate-500 italic py-2">Vurğulanan kart əlavə edilməyib. Əsas məqam qutuları yaratmaq üçün «Kart Əlavə Et» düyməsinə klikləyin.</p>
                ) : (
                  <div className="space-y-3">
                    {highlightCards.map((card, idx) => (
                      <div key={idx} className="p-4 bg-[#1b1c2b] border border-[#2e3146] rounded-xl space-y-3 relative group">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-indigo-400 uppercase">Kart #{idx + 1}</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveHighlightCard(idx)}
                            className="text-rose-400 hover:text-rose-300 text-xs transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <input
                            type="text"
                            value={card.title}
                            onChange={(e) => handleUpdateHighlightCard(idx, 'title', e.target.value)}
                            placeholder="Kart başlığı..."
                            className="w-full px-3.5 py-2.5 bg-[#141521] border border-[#2e3146] rounded-lg text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                          />
                          <input
                            type="text"
                            value={card.icon || 'Sparkles'}
                            onChange={(e) => handleUpdateHighlightCard(idx, 'icon', e.target.value)}
                            placeholder="İkon adı (məs. Sparkles, Brain, Heart)"
                            className="w-full px-3.5 py-2.5 bg-[#141521] border border-[#2e3146] rounded-lg text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                          />
                        </div>
                        <textarea
                          rows={2}
                          value={card.text}
                          onChange={(e) => handleUpdateHighlightCard(idx, 'text', e.target.value)}
                          placeholder="Kart təsviri və ya tövsiyələr..."
                          className="w-full px-3.5 py-2.5 bg-[#141521] border border-[#2e3146] rounded-lg text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 leading-relaxed"
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Section 4: Article Sections */}
              <div className="space-y-4 pt-4 border-t border-[#2e3146]">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-sm font-bold text-indigo-400 uppercase tracking-wider flex items-center gap-2">
                      <Layers className="w-4 h-4" />
                      <span>Məqalə Bölmələri</span>
                    </h4>
                    <p className="text-xs text-slate-400">Bölmə başlıqları ilə strukturlaşdırılmış abzaslar.</p>
                  </div>
                  <button
                    type="button"
                    onClick={handleAddSection}
                    className="px-4 py-2 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-400 border border-indigo-500/20 rounded-xl text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Bölmə Əlavə Et</span>
                  </button>
                </div>

                <div className="space-y-3">
                  {sections.map((section, idx) => (
                    <div key={idx} className="p-4 bg-[#1b1c2b] border border-[#2e3146] rounded-xl space-y-3 relative group">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-indigo-400 uppercase">Bölmə #{idx + 1}</span>
                        {sections.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveSection(idx)}
                            className="text-rose-400 hover:text-rose-300 text-xs transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                      <input
                        type="text"
                        value={typeof section.title === 'string' ? section.title : getLocalizedTitle(section.title)}
                        onChange={(e) => handleUpdateSection(idx, 'title', e.target.value)}
                        placeholder="Bölmə başlığı..."
                        className="w-full px-3.5 py-2.5 bg-[#141521] border border-[#2e3146] rounded-lg text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                      />
                      <textarea
                        rows={4}
                        required
                        value={section.text}
                        onChange={(e) => handleUpdateSection(idx, 'text', e.target.value)}
                        placeholder="Bölmə məzmunu və əsas mətn..."
                        className="w-full px-3.5 py-2.5 bg-[#141521] border border-[#2e3146] rounded-lg text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 leading-relaxed"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Section 5: SEO Metadata */}
              <div className="space-y-4 pt-4 border-t border-[#2e3146]">
                <h4 className="text-sm font-bold text-indigo-400 uppercase tracking-wider flex items-center gap-2">
                  <Globe className="w-4 h-4" />
                  <span>SEO və Axtarış Metaməlumatları</span>
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6">
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-slate-200">Xüsusi URL Slug</label>
                    <input
                      type="text"
                      value={slug}
                      onChange={(e) => setSlug(e.target.value)}
                      placeholder="məs. muasir-heyatda-narahatliq"
                      className="w-full px-4 py-3 bg-[#1b1c2b] border border-[#2e3146] rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-colors"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-slate-200">Meta Başlıq</label>
                    <input
                      type="text"
                      value={metaTitle}
                      onChange={(e) => setMetaTitle(e.target.value)}
                      placeholder="SEO başlığı..."
                      className="w-full px-4 py-3 bg-[#1b1c2b] border border-[#2e3146] rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-colors"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-slate-200 flex items-center gap-1.5">
                      Meta Təsvir
                    </label>
                    {(['az', 'en', 'ru'] as const).map((lang) => (
                      <div key={lang} className="flex items-center gap-2">
                        <span className="w-6 text-xs font-bold text-slate-400 uppercase shrink-0">{lang}</span>
                        <input
                          type="text"
                          value={metaDescription[lang]}
                          onChange={(e) => setMetaDescription({ ...metaDescription, [lang]: e.target.value })}
                          placeholder={`SEO təsviri (${lang.toUpperCase()})...`}
                          className="flex-1 px-3 py-2 bg-[#1b1c2b] border border-[#2e3146] rounded-lg text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-colors"
                        />
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-200">Meta Açar Sözlər (vergüllə ayrılmış)</label>
                  <input
                    type="text"
                    value={metaKeywordsInput}
                    onChange={(e) => setMetaKeywordsInput(e.target.value)}
                    placeholder="məs. psixologiya, terapiya, psixi sağlamlıq"
                    className="w-full px-4 py-3 bg-[#1b1c2b] border border-[#2e3146] rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-colors"
                  />
                  {previewKeywords.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-1.5">
                      {previewKeywords.map((kw, i) => (
                        <span
                          key={i}
                          className="px-2.5 py-1 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 text-xs font-mono flex items-center gap-1.5"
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
                    <span>Sxem İşarələməsi (JSON-LD)</span>
                    <span className="text-xs text-slate-400 font-mono">application/ld+json</span>
                  </label>
                  <textarea
                    rows={4}
                    value={schemaMarkup}
                    onChange={(e) => setSchemaMarkup(e.target.value)}
                    placeholder='{"@context": "https://schema.org", "@type": "Article", "headline": "..."}'
                    className="w-full px-4 py-3 bg-[#1b1c2b] border border-[#2e3146] rounded-xl text-sm text-emerald-400 font-mono placeholder-slate-600 focus:outline-none focus:border-indigo-500 leading-relaxed transition-colors"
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
                  className="px-7 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-bold transition-all flex items-center gap-2.5 cursor-pointer shadow-[0_4px_16px_rgba(99,102,241,0.3)]"
                >
                  {isSaving && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{editingItem ? 'Dəyişiklikləri Yadda Saxla' : 'Məqaləni Dərc Et'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
