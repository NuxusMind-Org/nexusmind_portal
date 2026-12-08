import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { 
  Plus, 
  Edit2, 
  Trash2, 
  FileText, 
  Loader2, 
  Search, 
  X, 
  Layers, 
  Tag, 
  Globe,
  Eye,
  LayoutGrid,
  List,
  User
} from 'lucide-react'
import { contentService } from '../../../../api/services/contentService'
import { imageService, MAX_CONTENT_IMAGES } from '../../../../api/services/imageService'
import type { BlogResponse, BlogRequest, BlogSectionRequest, ContentSection, ImageResponseDto } from '../../../../types/portalDtos'
import { MultiImageUploadInput, MultilingualContentInput } from '../../../../components/forms'
import { 
  createEmptyTitleDto, 
  createEmptyMultilingualContent, 
  normalizeTitleDto, 
  getLocalizedTitle, 
  isTitleValid 
} from '../../../../utils/multilingual'
import type { TitleDto, MultilingualContent } from '../../../../utils/multilingual'
import { getPrimaryMediaUrl, resolveMediaUrl, resolveMediaUrls } from '../../../../utils/mediaUrl'

export default function BlogManagement() {
  const navigate = useNavigate()
  const [items, setItems] = useState<BlogResponse[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [viewMode, setViewMode] = useState<'feed' | 'table'>('feed')
  const [brokenImageIds, setBrokenImageIds] = useState<Record<number, boolean>>({})

  // Modal States
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<BlogResponse | null>(null)
  const [viewingItem, setViewingItem] = useState<BlogResponse | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  // Multilingual Form Fields
  const [titles, setTitles] = useState<TitleDto>(createEmptyTitleDto())
  const [contents, setContents] = useState<MultilingualContent>(createEmptyMultilingualContent())

  // Form Fields matching exact Backend Schema
  const [shortDescription, setShortDescription] = useState('')
  const [introText, setIntroText] = useState('')
  const [category, setCategory] = useState('')
  const [authorName, setAuthorName] = useState('')
  const [imageUrls, setImageUrls] = useState<string[]>([])
  const [existingImages, setExistingImages] = useState<ImageResponseDto[]>([])
  const [deletedImageIds, setDeletedImageIds] = useState<number[]>([])
  const [pendingFiles, setPendingFiles] = useState<File[]>([])
  const [isLoadingImages, setIsLoadingImages] = useState(false)
  const [imageSyncError, setImageSyncError] = useState<string | null>(null)

  // SEO & Schema Markup Fields
  const [metaTitle, setMetaTitle] = useState('')
  const [metaDescription, setMetaDescription] = useState<TitleDto>(createEmptyTitleDto())
  const [slug, setSlug] = useState('')
  const [schemaMarkup, setSchemaMarkup] = useState('')
  const [metaKeywordsInput, setMetaKeywordsInput] = useState('')
  const [jsonError, setJsonError] = useState<string | null>(null)

  // Dynamic Sections Array
  const [sections, setSections] = useState<ContentSection[]>([{ title: 'Əsas Bölmə', text: '' }])

  const fetchItems = async () => {
    setIsLoading(true)
    setError(null)
    try {
      const data = await contentService.getAllBlogs()
      setItems(Array.isArray(data) ? data : (data as any)?.content || [])
      setBrokenImageIds({})
    } catch (err) {
      console.error('Failed to fetch blog posts', err)
      setError('Bloq yazıları yüklənə bilmədi.')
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
    setShortDescription('')
    setIntroText('')
    setCategory('Ümumi')
    setAuthorName('NexusMind Redaksiya')
    setImageUrls([])
    setExistingImages([])
    setDeletedImageIds([])
    setPendingFiles([])
    setIsLoadingImages(false)
    setImageSyncError(null)
    setSections([])
    setMetaTitle('')
    setMetaDescription(createEmptyTitleDto())
    setSlug('')
    setSchemaMarkup('')
    setMetaKeywordsInput('')
    setJsonError(null)
    setIsModalOpen(true)
  }

  const handleOpenEditModal = (item: BlogResponse) => {
    setEditingItem(item)
    setTitles(normalizeTitleDto(item.title))
    const firstSectionText = item.sections && item.sections.length > 0 ? (getLocalizedTitle(item.sections[0].text) || '') : (item.body || '')
    setContents({
      az: firstSectionText,
      en: '',
      ru: '',
    })
    setShortDescription(getLocalizedTitle(item.shortDescription) || '')
    setIntroText(getLocalizedTitle(item.introText) || '')
    setCategory(item.category || 'Ümumi')
    setAuthorName(item.authorName || 'NexusMind Redaksiya')
    const existingUrls = resolveMediaUrls(item.imageUrl)
    setImageUrls(
      existingUrls.length > 0
        ? existingUrls
        : item.coverImage
          ? resolveMediaUrls(item.coverImage)
          : []
    )
    setExistingImages([])
    setDeletedImageIds([])
    setPendingFiles([])
    setImageSyncError(null)
    setIsLoadingImages(true)
    imageService
      .getImages('BLOG', item.id)
      .then((imgs) => setExistingImages(imgs))
      .catch((err) => console.error('Failed to fetch blog images', err))
      .finally(() => setIsLoadingImages(false))
    setMetaTitle(item.metaTitle || '')
    setMetaDescription(normalizeTitleDto(item.metaDescription))
    setSlug(item.slug || '')
    setSchemaMarkup(item.schemaMarkup || item.schema_markup || '')
    
    const kw = item.metaKeywords || item.meta_keywords
    setMetaKeywordsInput(kw && Array.isArray(kw) ? kw.join(', ') : '')
    setJsonError(null)
    
    // Populate additional sections if more than 1, else empty
    if (item.sections && item.sections.length > 1) {
      setSections(
        item.sections.slice(1).map((s) => ({
          title: getLocalizedTitle(s.title) || '',
          text: getLocalizedTitle(s.text) || '',
        }))
      )
    } else {
      setSections([])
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

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!isTitleValid(titles)) {
      alert('Zəhmət olmasa ən azı Azərbaycan dilində başlıq daxil edin.')
      return
    }

    // Validate JSON-LD Schema syntax if provided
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

    const completeTitle: TitleDto = {
      az: titles.az.trim(),
      en: titles.en?.trim() || titles.az.trim(),
      ru: titles.ru?.trim() || titles.az.trim(),
    }

    const primaryContent = contents.az || contents.en || contents.ru || ''

    // Clean additional sections (BlogSectionRequest requires TitleDto for both title and text)
    const cleanedAdditionalSections: BlogSectionRequest[] = sections
      .filter((s) => s.text && s.text.trim().length > 0)
      .map((s) => {
        const sTitle = (typeof s.title === 'string' ? s.title : getLocalizedTitle(s.title) || 'Bölmə').trim()
        const sText = s.text.trim()
        return {
          title: { az: sTitle, en: sTitle, ru: sTitle },
          text: { az: sText, en: sText, ru: sText },
        }
      })

    const allSections: BlogSectionRequest[] = []
    if (primaryContent.trim()) {
      allSections.push({
        title: completeTitle,
        text: {
          az: contents.az.trim() || primaryContent.trim(),
          en: contents.en.trim() || primaryContent.trim(),
          ru: contents.ru.trim() || primaryContent.trim(),
        },
      })
    }
    allSections.push(...cleanedAdditionalSections)

    if (allSections.length === 0) {
      const fallbackText = introText.trim() || shortDescription.trim() || completeTitle.az
      allSections.push({
        title: completeTitle,
        text: { az: fallbackText, en: fallbackText, ru: fallbackText },
      })
    }

    const parsedKeywords = metaKeywordsInput
      .split(',')
      .map((k) => k.trim())
      .filter((k) => k.length > 0)

    const shortDescDto: TitleDto | undefined = shortDescription.trim()
      ? { az: shortDescription.trim(), en: shortDescription.trim(), ru: shortDescription.trim() }
      : undefined
    const introTextDto: TitleDto | undefined = introText.trim()
      ? { az: introText.trim(), en: introText.trim(), ru: introText.trim() }
      : undefined

    const payload: BlogRequest = {
      title: completeTitle,
      shortDescription: shortDescDto,
      introText: introTextDto,
      sections: allSections,
      imageUrl: imageUrls.length > 0 ? imageUrls : undefined,
      category: category.trim() || 'Ümumi',
      authorName: authorName.trim() || 'NexusMind Redaksiya',
      metaTitle: metaTitle.trim() || undefined,
      metaDescription: isTitleValid(metaDescription) ? metaDescription : undefined,
      slug: slug.trim() || undefined,
      schemaMarkup: schemaMarkup.trim() || undefined,
      metaKeywords: parsedKeywords.length > 0 ? parsedKeywords : undefined,
    }

    setImageSyncError(null)
    try {
      let savedItem: BlogResponse
      if (editingItem) {
        savedItem = await contentService.updateBlog(editingItem.id, payload)
      } else {
        savedItem = await contentService.createBlog(payload)
      }

      const ownerId = savedItem?.id ?? editingItem?.id
      if (ownerId && (deletedImageIds.length > 0 || pendingFiles.length > 0)) {
        try {
          const syncedImages = await imageService.syncOwnerImages({
            ownerType: 'BLOG',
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
              .updateBlog(ownerId, { ...payload, imageUrl: syncedUrls })
              .catch(() => null)
          }
        } catch (imgErr) {
          console.error('Failed to sync blog images', imgErr)
          setEditingItem(savedItem)
          setImageSyncError(
            'Bloq yazısı yadda saxlandı, lakin şəkillər sinxronlaşdırılarkən xəta baş verdi. Yenidən "Yadda Saxla" düyməsini klikləyərək təkrar cəhd edə bilərsiniz.'
          )
          imageService
            .getImages('BLOG', ownerId)
            .then((imgs) => setExistingImages(imgs))
            .catch(() => null)
          fetchItems()
          return
        }
      }

      setIsModalOpen(false)
      fetchItems()
    } catch (err) {
      console.error('Failed to save blog post', err)
      alert('Bloq yazısı yadda saxlanılmadı.')
    } finally {
      setIsSaving(false)
    }
  }

  const handleDelete = async (id: number) => {
    if (!window.confirm('Bu bloq yazısını silmək istədiyinizə əminsiniz?')) return
    try {
      await contentService.deleteBlog(id)
      setItems(items.filter((item) => item.id !== id))
      if (viewingItem && viewingItem.id === id) {
        setViewingItem(null)
      }
    } catch (err) {
      console.error('Failed to delete blog post', err)
      alert('Bloq yazısı silinə bilmədi.')
    }
  }

  const filteredItems = items.filter((item) => {
    const titleStr = getLocalizedTitle(item.title).toLowerCase()
    const shortDescStr = getLocalizedTitle(item.shortDescription).toLowerCase()
    return (
      titleStr.includes(searchQuery.toLowerCase()) ||
      shortDescStr.includes(searchQuery.toLowerCase()) ||
      (item.category && item.category.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (item.authorName && item.authorName.toLowerCase().includes(searchQuery.toLowerCase()))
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
            <FileText className="w-7 h-7 text-purple-400" />
            <span>Bloq İdarəetməsi</span>
          </h1>
          <p className="text-xs text-slate-400 font-medium mt-1">
            Bütün dərc edilmiş bloq yazılarını, ekspert fikirlərini və bələdçiləri dərc edin, redaktə edin və nəzərdən keçirin.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {/* View Mode Toggle */}
          <div className="flex items-center p-1 bg-[#141521] border border-[#2e3146] rounded-xl">
            <button
              onClick={() => setViewMode('feed')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                viewMode === 'feed'
                  ? 'bg-purple-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Vitrin və Oxuyucu</span>
            </button>
            <button
              onClick={() => setViewMode('table')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                viewMode === 'table'
                  ? 'bg-purple-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              <span>Cədvəl</span>
            </button>
          </div>

          <button
            onClick={handleOpenCreateModal}
            className="flex items-center justify-center gap-2 py-2.5 px-5 bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs uppercase tracking-wider rounded-xl shadow-[0_4px_16px_rgba(168,85,247,0.3)] transition-all cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Yeni Bloq Yazısı</span>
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
            placeholder="Bloq yazılarını başlıq, müəllif və ya kateqoriyaya görə axtarın..."
            className="w-full pl-9 pr-4 py-2 bg-[#1b1c2b] border border-[#2e3146] rounded-lg text-xs text-white placeholder-slate-500 focus:outline-none focus:border-purple-500 transition-colors"
          />
        </div>
        <div className="text-xs text-slate-400 font-semibold">
          Ümumi Bloq Yazıları: <span className="text-white font-bold">{filteredItems.length}</span>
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
          <Loader2 className="w-8 h-8 animate-spin text-purple-400" />
          <span className="text-xs font-semibold">Bloq yazıları yüklənir...</span>
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="p-16 bg-[#141521] border border-[#222437] rounded-xl text-center text-slate-500 space-y-3">
          <FileText className="w-12 h-12 mx-auto text-slate-600" />
          <p className="text-sm font-semibold text-slate-400">Bloq yazısı tapılmadı.</p>
          <p className="text-xs">İlk bloq yazınızı yaratmaq üçün yuxarıdakı «Yeni Bloq Yazısı» düyməsinə klikləyin.</p>
        </div>
      ) : viewMode === 'feed' ? (
        /* LIVE BLOG FEED VIEW */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredItems.map((item) => {
            const displayImg = getPrimaryMediaUrl(item.imageUrl) || resolveMediaUrl(item.coverImage)
            const sectionCount = item.sections ? item.sections.length : 0

            return (
              <div
                key={item.id}
                className="bg-[#141521] border border-[#222437] hover:border-purple-500/40 rounded-2xl overflow-hidden flex flex-col transition-all duration-300 hover:shadow-[0_8px_30px_rgba(168,85,247,0.15)] group"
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
                      <FileText className="w-10 h-10" />
                      <span className="text-[10px] font-semibold uppercase tracking-wider">Örtük Şəkli Yoxdur</span>
                    </div>
                  )}

                  {/* Badges Overlay */}
                  <div className="absolute top-3 left-3 flex items-center gap-2">
                    <span className="px-2.5 py-1 rounded-full bg-purple-600/90 text-white font-bold text-[10px] uppercase tracking-wider backdrop-blur-md shadow">
                      {item.category || 'Ümumi'}
                    </span>
                  </div>

                  {/* Author Byline */}
                  <div className="absolute bottom-3 left-3 px-2.5 py-1 rounded-lg bg-black/70 backdrop-blur-sm text-slate-200 text-[10px] font-medium flex items-center gap-1.5">
                    <User className="w-3 h-3 text-purple-400" />
                    <span>{item.authorName || 'NexusMind Redaksiya'}</span>
                  </div>
                </div>

                {/* Content Body */}
                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-2">
                    <h3 className="text-base font-bold text-white leading-snug line-clamp-2 group-hover:text-purple-300 transition-colors">
                      {getLocalizedTitle(item.title)}
                    </h3>
                    <p className="text-xs text-slate-400 line-clamp-3 leading-relaxed">
                      {getLocalizedTitle(item.shortDescription) || getLocalizedTitle(item.introText) || item.body || 'Xülasə mövcud deyil.'}
                    </p>

                    {sectionCount > 0 && (
                      <div className="pt-2">
                        <span className="px-2 py-0.5 rounded bg-slate-800 text-[10px] font-medium text-slate-300 flex items-center gap-1 w-fit">
                          <Layers className="w-2.5 h-2.5 text-purple-400" />
                          <span>{sectionCount} Bölmə</span>
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Footer & Actions */}
                  <div className="pt-3 border-t border-[#222437] flex items-center justify-between gap-2">
                    <button
                      onClick={() => navigate(`/org/blogs/${item.id}`)}
                      className="text-xs font-bold text-purple-400 hover:text-purple-300 flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Yazını Oxu</span>
                    </button>

                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => handleOpenEditModal(item)}
                        className="p-1.5 rounded-lg bg-[#1b1c2b] hover:bg-slate-800 text-slate-300 hover:text-white transition-colors cursor-pointer"
                        title="Yazını redaktə et"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDelete(item.id)}
                        className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 transition-colors cursor-pointer"
                        title="Yazını sil"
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
                  <th className="py-3.5 px-4">Slug</th>
                  <th className="py-3.5 px-4">Xülasə</th>
                  <th className="py-3.5 px-4 text-right">Əməliyyatlar</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#222437] text-slate-300">
                {filteredItems.map((item) => (
                  <tr key={item.id} className="hover:bg-[#191b2b] transition-colors">
                    <td 
                      onClick={() => navigate(`/org/blogs/${item.id}`)}
                      className="py-3.5 px-4 font-bold text-white max-w-xs truncate cursor-pointer hover:text-purple-300 transition-colors"
                    >
                      {getLocalizedTitle(item.title)}
                    </td>
                    <td className="py-3.5 px-4 text-slate-300 font-medium">
                      {item.authorName || 'NexusMind Redaksiya'}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="px-2.5 py-0.5 rounded bg-purple-500/10 border border-purple-500/20 text-purple-400 font-bold text-[10px] uppercase tracking-wider">
                        {item.category || 'Ümumi'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-[11px] text-slate-400">
                      {item.slug ? `/${item.slug}` : '—'}
                    </td>
                    <td className="py-3.5 px-4 text-slate-400 max-w-xs truncate">
                      {getLocalizedTitle(item.shortDescription) || getLocalizedTitle(item.introText) || item.body || 'Məlumat yoxdur'}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => navigate(`/org/blogs/${item.id}`)}
                          className="p-1.5 rounded-lg bg-purple-500/10 hover:bg-purple-500/20 text-purple-400 transition-colors cursor-pointer"
                          title="Tam Bloq Önizləməsini Aç"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleOpenEditModal(item)}
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
                          title="Yazını redaktə et"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDelete(item.id)}
                          className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 transition-colors cursor-pointer"
                          title="Yazını sil"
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

      {/* FULL BLOG READER / DETAIL MODAL */}
      {viewingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md overflow-y-auto">
          <div className="w-full max-w-4xl bg-[#141521] border border-[#2e3146] rounded-2xl shadow-2xl overflow-hidden my-8 max-h-[90vh] flex flex-col">
            {/* Header */}
            <div className="p-4 sm:p-5 border-b border-[#222437] flex items-center justify-between bg-[#10111a]">
              <div className="flex items-center gap-2.5">
                <FileText className="w-5 h-5 text-purple-400" />
                <span className="text-xs sm:text-sm font-bold text-white uppercase tracking-wider">Bloq Oxuyucusu</span>
              </div>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => {
                    const toEdit = viewingItem
                    setViewingItem(null)
                    handleOpenEditModal(toEdit)
                  }}
                  className="flex items-center gap-1.5 px-3.5 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs sm:text-sm font-bold transition-colors cursor-pointer"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                  <span>Redaktə et</span>
                </button>
                <button
                  onClick={() => setViewingItem(null)}
                  className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Modal Body */}
            <div className="p-6 sm:p-8 overflow-y-auto space-y-6">
              {/* Cover Image */}
              {(getPrimaryMediaUrl(viewingItem.imageUrl) || resolveMediaUrl(viewingItem.coverImage)) && (
                <div className="w-full h-80 rounded-xl overflow-hidden bg-[#0d0e17] border border-[#222437]">
                  <img
                    src={getPrimaryMediaUrl(viewingItem.imageUrl) || resolveMediaUrl(viewingItem.coverImage)}
                    alt={getLocalizedTitle(viewingItem.title)}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}

              {/* Tags & Metadata */}
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="px-3.5 py-1.5 rounded-full bg-purple-500/15 border border-purple-500/30 text-purple-300 font-bold text-xs sm:text-sm">
                  {viewingItem.category || 'Ümumi'}
                </span>
                <span className="px-3.5 py-1.5 rounded-full bg-slate-800 text-slate-300 text-xs sm:text-sm font-medium flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-purple-400" />
                  <span>{viewingItem.authorName || 'NexusMind Redaksiya'}</span>
                </span>
                {viewingItem.slug && (
                  <span className="px-3.5 py-1.5 rounded-full bg-slate-800/60 text-slate-400 font-mono text-xs">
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
                  <p className="text-sm sm:text-base text-slate-400 italic">
                    {getLocalizedTitle(viewingItem.shortDescription)}
                  </p>
                )}
              </div>

              {/* Intro Text */}
              {viewingItem.introText && (
                <div className="p-4 sm:p-5 rounded-xl bg-[#1a1b2b] border border-[#282a40] text-sm sm:text-base text-slate-200 leading-relaxed font-normal">
                  {getLocalizedTitle(viewingItem.introText)}
                </div>
              )}

              {/* Structured Post Sections Reader */}
              {viewingItem.sections && viewingItem.sections.length > 0 ? (
                <div className="space-y-4 pt-4 border-t border-[#222437]">
                  <h3 className="text-xs sm:text-sm font-bold text-purple-400 uppercase tracking-wider flex items-center gap-1.5">
                    <Layers className="w-4 h-4" />
                    <span>Yazı Bölmələri ({viewingItem.sections.length})</span>
                  </h3>
                  <div className="space-y-3">
                    {viewingItem.sections.map((sec, idx) => (
                      <div key={idx} className="p-4 rounded-xl bg-[#171827] border border-[#25283e] space-y-2">
                        {sec.title && (
                          <h4 className="text-sm sm:text-base font-bold text-white">
                            {typeof sec.title === 'string' ? sec.title : getLocalizedTitle(sec.title)}
                          </h4>
                        )}
                        <p className="text-xs sm:text-sm text-slate-300 whitespace-pre-wrap leading-relaxed">
                          {getLocalizedTitle(sec.text)}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              ) : viewingItem.body ? (
                <div className="prose prose-invert max-w-none text-sm sm:text-base text-slate-300 whitespace-pre-wrap leading-relaxed border-t border-[#222437] pt-5">
                  {viewingItem.body}
                </div>
              ) : null}

              {/* SEO / Meta Preview */}
              {(viewingItem.metaTitle || viewingItem.metaDescription || (viewingItem.metaKeywords && viewingItem.metaKeywords.length > 0)) && (
                <div className="p-4 rounded-xl bg-[#10111a] border border-[#222437] space-y-2 text-xs">
                  <div className="font-bold text-slate-400 flex items-center gap-1.5">
                    <Globe className="w-3.5 h-3.5 text-purple-400" />
                    <span>SEO Önizləmə</span>
                  </div>
                  {viewingItem.metaTitle && (
                    <div className="text-blue-400 font-medium sm:text-sm">{viewingItem.metaTitle}</div>
                  )}
                  {viewingItem.metaDescription && (
                    <div className="text-slate-400 sm:text-sm">{getLocalizedTitle(viewingItem.metaDescription)}</div>
                  )}
                  {viewingItem.metaKeywords && viewingItem.metaKeywords.length > 0 && (
                    <div className="flex flex-wrap gap-1 pt-1">
                      {viewingItem.metaKeywords.map((kw, i) => (
                        <span key={i} className="px-2 py-0.5 rounded bg-slate-800 text-slate-400 text-[10px] font-mono">
                          #{kw}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Detailed Create / Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md overflow-y-auto">
          <div className="w-full max-w-5xl bg-[#141521] border border-[#2e3146] rounded-2xl p-6 sm:p-8 shadow-2xl space-y-6 animate-scale-up max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#2e3146] pb-4">
              <h3 className="text-xl font-bold text-white flex items-center gap-2.5">
                <FileText className="w-6 h-6 text-purple-400" />
                <span>{editingItem ? 'Bloq Yazısını Redaktə Et' : 'Yeni Bloq Yazısı Yarat'}</span>
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-6">
              {/* Section 1: Multilingual Title & Content */}
              <div className="space-y-4">
                <h4 className="text-sm font-bold text-purple-400 uppercase tracking-wider">1. Çoxdilli Başlıq və Məzmun</h4>
                
                <MultilingualContentInput
                  title={titles}
                  onTitleChange={setTitles}
                  content={contents}
                  onContentChange={setContents}
                  accentColor="purple"
                  titleLabel="Bloq Başlığı"
                  contentLabel="Bloq Məzmunu"
                  contentPlaceholder="Tam bloq məqaləsinin məzmununu yazın..."
                  requiredLanguages={['az']}
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-slate-200">Müəllif Adı</label>
                    <input
                      type="text"
                      value={authorName}
                      onChange={(e) => setAuthorName(e.target.value)}
                      placeholder="məs. NexusMind Redaksiya"
                      className="w-full px-4 py-3 bg-[#1b1c2b] border border-[#2e3146] rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-purple-500 transition-colors"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-slate-200">Kateqoriya</label>
                    <input
                      type="text"
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      placeholder="məs. Terapiya, Düşüncə Tərzi, Araşdırma"
                      className="w-full px-4 py-3 bg-[#1b1c2b] border border-[#2e3146] rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-purple-500 transition-colors"
                    />
                  </div>
                </div>

                <MultiImageUploadInput
                  label="Bloq Şəkilləri"
                  ownerType="BLOG"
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
                  accentColor="purple"
                  disabled={isSaving}
                  helperText="Hər bloq yazısı üçün maksimum 5 şəkil yükləyə bilərsiniz. İlk şəkil əsas örtük şəkli kimi istifadə olunur."
                />
                {imageSyncError && (
                  <div className="p-3 bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs rounded-xl">
                    {imageSyncError}
                  </div>
                )}
              </div>

              {/* Section 2: Summary & Intro */}
              <div className="space-y-4 pt-4 border-t border-[#2e3146]">
                <h4 className="text-sm font-bold text-purple-400 uppercase tracking-wider">2. Giriş və Xülasə</h4>
                
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-200">Qısa Təsvir</label>
                  <input
                    type="text"
                    value={shortDescription}
                    onChange={(e) => setShortDescription(e.target.value)}
                    placeholder="Qısa xülasə..."
                    className="w-full px-4 py-3 bg-[#1b1c2b] border border-[#2e3146] rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-purple-500 transition-colors"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-200">Giriş Abzası</label>
                  <textarea
                    rows={3}
                    value={introText}
                    onChange={(e) => setIntroText(e.target.value)}
                    placeholder="Giriş mətni..."
                    className="w-full px-4 py-3 bg-[#1b1c2b] border border-[#2e3146] rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-purple-500 transition-colors"
                  />
                </div>
              </div>

              {/* Section 3: Additional Post Sections */}
              <div className="space-y-4 pt-4 border-t border-[#2e3146]">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-sm font-bold text-purple-400 uppercase tracking-wider flex items-center gap-2">
                      <Layers className="w-4 h-4" />
                      <span>Əlavə Bölmələr (İstəyə bağlı)</span>
                    </h4>
                    <p className="text-xs text-slate-400 mt-0.5">Bloqu bir neçə hissəyə bölmək istəsəniz, əlavə alt bölmələr yarada bilərsiniz.</p>
                  </div>
                  <button
                    type="button"
                    onClick={handleAddSection}
                    className="px-4 py-2 bg-purple-500/10 hover:bg-purple-500/20 text-purple-400 border border-purple-500/20 rounded-xl text-xs sm:text-sm font-bold transition-colors cursor-pointer flex items-center gap-1.5"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Bölmə Əlavə Et</span>
                  </button>
                </div>

                <div className="space-y-3">
                  {sections.map((section, idx) => (
                    <div key={idx} className="p-4 bg-[#1b1c2b] border border-[#2e3146] rounded-xl space-y-3 relative group">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-purple-400 uppercase tracking-wider">Bölmə #{idx + 1}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveSection(idx)}
                          className="text-rose-400 hover:text-rose-300 text-xs transition-colors cursor-pointer flex items-center gap-1"
                        >
                          <Trash2 className="w-4 h-4" />
                          <span>Sil</span>
                        </button>
                      </div>
                      <input
                        type="text"
                        value={typeof section.title === 'string' ? section.title : getLocalizedTitle(section.title)}
                        onChange={(e) => handleUpdateSection(idx, 'title', e.target.value)}
                        placeholder="Bölmə başlığı..."
                        className="w-full px-4 py-2.5 bg-[#141521] border border-[#2e3146] rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-purple-500 transition-colors"
                      />
                      <textarea
                        rows={5}
                        required
                        value={section.text}
                        onChange={(e) => handleUpdateSection(idx, 'text', e.target.value)}
                        placeholder="Bölmə məzmunu və əsas mətn..."
                        className="w-full px-4 py-3 bg-[#141521] border border-[#2e3146] rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-purple-500 transition-colors"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Section 4: SEO & Schema */}
              <div className="space-y-4 pt-4 border-t border-[#2e3146]">
                <h4 className="text-sm font-bold text-purple-400 uppercase tracking-wider flex items-center gap-2">
                  <Globe className="w-4 h-4" />
                  <span>SEO və Sxem Tənzimləmələri</span>
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-slate-200">Xüsusi Slug</label>
                    <input
                      type="text"
                      value={slug}
                      onChange={(e) => setSlug(e.target.value)}
                      placeholder="məs. kbt-stress-idareetmesi"
                      className="w-full px-4 py-3 bg-[#1b1c2b] border border-[#2e3146] rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-purple-500 transition-colors"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-slate-200">Meta Başlıq</label>
                    <input
                      type="text"
                      value={metaTitle}
                      onChange={(e) => setMetaTitle(e.target.value)}
                      placeholder="Axtarış sistemi başlığı..."
                      className="w-full px-4 py-3 bg-[#1b1c2b] border border-[#2e3146] rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-purple-500 transition-colors"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-200 flex items-center gap-1.5">
                    Meta Təsvir
                  </label>
                  {(['az', 'en', 'ru'] as const).map((lang) => (
                    <div key={lang} className="flex items-center gap-2">
                      <span className="w-6 text-xs font-bold text-slate-400 uppercase shrink-0">{lang}</span>
                      <textarea
                        rows={2}
                        value={metaDescription[lang]}
                        onChange={(e) => setMetaDescription({ ...metaDescription, [lang]: e.target.value })}
                        placeholder={`Axtarış sistemi önizləmə təsviri (${lang.toUpperCase()})...`}
                        className="flex-1 px-3 py-2 bg-[#1b1c2b] border border-[#2e3146] rounded-lg text-sm text-white placeholder-slate-500 focus:outline-none focus:border-purple-500 transition-colors"
                      />
                    </div>
                  ))}
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-200">Açar Sözlər (vergüllə ayrılmış)</label>
                  <input
                    type="text"
                    value={metaKeywordsInput}
                    onChange={(e) => setMetaKeywordsInput(e.target.value)}
                    placeholder="məs. bloq, psixi sağlamlıq, tövsiyələr"
                    className="w-full px-4 py-3 bg-[#1b1c2b] border border-[#2e3146] rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-purple-500 transition-colors"
                  />
                  {previewKeywords.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-1.5">
                      {previewKeywords.map((kw, i) => (
                        <span
                          key={i}
                          className="px-2.5 py-1 rounded-lg bg-purple-500/10 border border-purple-500/20 text-purple-300 text-xs font-mono flex items-center gap-1.5"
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
                    placeholder='{"@context": "https://schema.org", "@type": "BlogPosting", "headline": "..."}'
                    className="w-full px-4 py-3 bg-[#1b1c2b] border border-[#2e3146] rounded-xl text-xs text-emerald-400 font-mono placeholder-slate-600 focus:outline-none focus:border-purple-500 transition-colors"
                  />
                  {jsonError && (
                    <p className="text-xs text-rose-400 font-mono mt-1">{jsonError}</p>
                  )}
                </div>
              </div>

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
                  className="px-7 py-3 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-sm font-bold transition-all flex items-center gap-2.5 cursor-pointer shadow-[0_4px_16px_rgba(168,85,247,0.3)] disabled:opacity-50"
                >
                  {isSaving && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{editingItem ? 'Dəyişiklikləri Yadda Saxla' : 'Yazını Dərc Et'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
