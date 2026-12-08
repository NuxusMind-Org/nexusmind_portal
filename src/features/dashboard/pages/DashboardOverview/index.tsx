import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useUserStore } from '../../../../store/userStore'
import { contentService } from '../../../../api/services/contentService'
import { imageService, MAX_CONTENT_IMAGES } from '../../../../api/services/imageService'
import type {
  XeberResponseDto,
  XeberRequestDto,
  MeqaleResponseDto,
  MeqaleRequestDto,
  BlogResponse,
  BlogRequest,
  GalleryItemResponse,
  GalleryItemRequest,
  ImageOwnerType,
  ImageResponseDto,
} from '../../../../types/portalDtos'
import { 
  ArrowRight,
  FileText,
  Plus,
  Newspaper,
  BookOpen,
  Image as ImageIcon,
  Edit2,
  Trash2,
  Loader2,
  X,
  Tag,
  Globe,
  Code
} from 'lucide-react'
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

export default function DashboardOverview() {
  const profile = useUserStore((state) => state.profile)
  const navigate = useNavigate()
  const { t } = useTranslation()

  // Content State
  const [xeberList, setXeberList] = useState<XeberResponseDto[]>([])
  const [meqaleList, setMeqaleList] = useState<MeqaleResponseDto[]>([])
  const [blogList, setBlogList] = useState<BlogResponse[]>([])
  const [galleryList, setGalleryList] = useState<GalleryItemResponse[]>([])
  const [isContentLoading, setIsContentLoading] = useState(false)
  const [contentTab, setContentTab] = useState<'xeber' | 'meqale' | 'blogs' | 'gallery'>('xeber')

  // Content Modal States
  const [activeModal, setActiveModal] = useState<'xeber' | 'meqale' | 'blog' | 'gallery' | null>(null)
  const [editingItem, setEditingItem] = useState<any | null>(null)
  const [isSavingContent, setIsSavingContent] = useState(false)

  // Multilingual Form Fields
  const [multilingualTitle, setMultilingualTitle] = useState<TitleDto>(createEmptyTitleDto())
  const [multilingualContent, setMultilingualContent] = useState<MultilingualContent>(createEmptyMultilingualContent())

  // Content Form Fields
  const [formTitle, setFormTitle] = useState('')
  const [formShortDesc, setFormShortDesc] = useState('')
  const [formIntroText, setFormIntroText] = useState('')
  const [formContent, setFormContent] = useState('')
  const [formCategory, setFormCategory] = useState('')
  const [formAuthor, setFormAuthor] = useState('')
  const [formQuote, setFormQuote] = useState('')
  const [formImageUrl, setFormImageUrl] = useState('')
  const [formImageUrls, setFormImageUrls] = useState<string[]>([])
  const [existingImages, setExistingImages] = useState<ImageResponseDto[]>([])
  const [deletedImageIds, setDeletedImageIds] = useState<number[]>([])
  const [pendingFiles, setPendingFiles] = useState<File[]>([])
  const [isLoadingImages, setIsLoadingImages] = useState(false)
  const [imageSyncError, setImageSyncError] = useState<string | null>(null)
  const [formStatus, setFormStatus] = useState<'DRAFT' | 'PUBLISHED' | 'ARCHIVED'>('PUBLISHED')
  const [formReadTime, setFormReadTime] = useState(5)
  const [formMediaType, setFormMediaType] = useState<'IMAGE' | 'VIDEO'>('IMAGE')

  // SEO Form Fields
  const [formMetaKeywords, setFormMetaKeywords] = useState('')
  const [formMetaTitle, setFormMetaTitle] = useState('')
  const [formMetaDesc, setFormMetaDesc] = useState('')
  const [formSlug, setFormSlug] = useState('')
  const [formSchemaMarkup, setFormSchemaMarkup] = useState('')
  const [formDoctorId, setFormDoctorId] = useState<number | string>('')

  const fetchContentData = async () => {
    setIsContentLoading(true)
    try {
      const [xeberData, meqaleData, blogData, galleryData] = await Promise.allSettled([
        contentService.getAllXeber(),
        contentService.getAllMeqale(),
        contentService.getAllBlogs(),
        contentService.getGalleryItems(),
      ])

      if (xeberData.status === 'fulfilled') {
        const val = xeberData.value
        setXeberList(Array.isArray(val) ? val : (val as any)?.content || [])
      }
      if (meqaleData.status === 'fulfilled') {
        const val = meqaleData.value
        setMeqaleList(Array.isArray(val) ? val : (val as any)?.content || [])
      }
      if (blogData.status === 'fulfilled') {
        const val = blogData.value
        setBlogList(Array.isArray(val) ? val : (val as any)?.content || [])
      }
      if (galleryData.status === 'fulfilled') {
        const val = galleryData.value
        setGalleryList(Array.isArray(val) ? val : (val as any)?.content || [])
      }
    } catch (err) {
      console.error('Failed to fetch dashboard content', err)
    } finally {
      setIsContentLoading(false)
    }
  }

  useEffect(() => {
    if (profile?.role === 'psychologist') {
      navigate('/psy', { replace: true })
      return
    }
    fetchContentData()
  }, [profile?.role, navigate])

  const resetImageState = () => {
    setFormImageUrls([])
    setExistingImages([])
    setDeletedImageIds([])
    setPendingFiles([])
    setIsLoadingImages(false)
    setImageSyncError(null)
  }

  const loadOwnerImages = (ownerType: ImageOwnerType, ownerId: number | string) => {
    setExistingImages([])
    setDeletedImageIds([])
    setPendingFiles([])
    setImageSyncError(null)
    setIsLoadingImages(true)
    imageService
      .getImages(ownerType, ownerId)
      .then((imgs) => setExistingImages(imgs))
      .catch((err) => console.error(`Failed to fetch ${ownerType} images`, err))
      .finally(() => setIsLoadingImages(false))
  }

  // Open Create Modals
  const handleOpenCreateXeber = () => {
    setEditingItem(null)
    resetImageState()
    setFormTitle('')
    setMultilingualTitle(createEmptyTitleDto())
    setMultilingualContent(createEmptyMultilingualContent())
    setFormShortDesc('')
    setFormIntroText('')
    setFormContent('')
    setFormCategory('Elanlar')
    setFormQuote('')
    setFormImageUrl('')
    setFormStatus('PUBLISHED')
    setFormReadTime(5)
    setFormMetaKeywords('')
    setFormMetaTitle('')
    setFormMetaDesc('')
    setFormSlug('')
    setFormSchemaMarkup('')
    setActiveModal('xeber')
  }

  const handleOpenCreateMeqale = () => {
    setEditingItem(null)
    resetImageState()
    setFormTitle('')
    setMultilingualTitle(createEmptyTitleDto())
    setMultilingualContent(createEmptyMultilingualContent())
    setFormShortDesc('')
    setFormIntroText('')
    setFormContent('')
    setFormAuthor('Super Admin')
    setFormCategory('Psixologiya')
    setFormQuote('')
    setFormImageUrl('')
    setFormStatus('PUBLISHED')
    setFormDoctorId('')
    setFormMetaKeywords('')
    setFormSchemaMarkup('')
    setActiveModal('meqale')
  }

  const handleOpenCreateBlog = () => {
    setEditingItem(null)
    resetImageState()
    setFormTitle('')
    setMultilingualTitle(createEmptyTitleDto())
    setMultilingualContent(createEmptyMultilingualContent())
    setFormShortDesc('')
    setFormIntroText('')
    setFormContent('')
    setFormAuthor('NexusMind Redaksiya')
    setFormCategory('Ümumi')
    setFormImageUrl('')
    setFormMetaKeywords('')
    setFormMetaTitle('')
    setFormMetaDesc('')
    setFormSlug('')
    setFormSchemaMarkup('')
    setActiveModal('blog')
  }

  const handleOpenCreateGallery = () => {
    setEditingItem(null)
    resetImageState()
    setFormTitle('')
    setFormImageUrl('')
    setFormCategory('TERAPIYALAR')
    setFormMediaType('IMAGE')
    setActiveModal('gallery')
  }

  // Open Edit Modals
  const handleOpenEditItem = (type: 'xeber' | 'meqale' | 'blog' | 'gallery', item: any) => {
    setEditingItem(item)
    const ownerTypeMap: Record<'xeber' | 'meqale' | 'blog' | 'gallery', ImageOwnerType> = {
      xeber: 'NEWS',
      meqale: 'ARTICLE',
      blog: 'BLOG',
      gallery: 'GALLERY',
    }
    loadOwnerImages(ownerTypeMap[type], item.id)
    if (type === 'xeber') {
      const normalizedTitle = normalizeTitleDto(item.title)
      setFormTitle(getLocalizedTitle(item.title, 'az'))
      setMultilingualTitle(normalizedTitle)
      const primaryText = item.content || (item.sections && getLocalizedTitle(item.sections[0]?.text, 'az')) || ''
      setMultilingualContent({ az: primaryText, en: '', ru: '' })
      setFormShortDesc(getLocalizedTitle(item.shortDescription, 'az') || '')
      setFormIntroText(getLocalizedTitle(item.introText, 'az') || '')
      setFormContent(primaryText)
      setFormCategory(item.category || 'Ümumi')
      setFormQuote(item.quote || '')
      setFormImageUrl(getPrimaryMediaUrl(item.imageUrl))
      setFormImageUrls(resolveMediaUrls(item.imageUrl))
      setFormStatus(item.status || 'PUBLISHED')
      setFormReadTime(item.readTimeMinutes || 5)
      setFormMetaTitle(item.metaTitle || '')
      setFormMetaDesc(getLocalizedTitle(item.metaDescription, 'az') || '')
      setFormSlug(item.slug || '')
      setFormSchemaMarkup(item.schemaMarkup || '')
      const kw = item.metaKeywords
      setFormMetaKeywords(kw && Array.isArray(kw) ? kw.join(', ') : '')
    } else if (type === 'meqale') {
      const titleObj = (item as any).titleDto || item.title
      const normalizedTitle = normalizeTitleDto(titleObj)
      setFormTitle(getLocalizedTitle(titleObj, 'az'))
      setMultilingualTitle(normalizedTitle)
      const primaryText = item.content || (item.sections && getLocalizedTitle(item.sections[0]?.text, 'az')) || ''
      setMultilingualContent({ az: primaryText, en: '', ru: '' })
      setFormShortDesc(getLocalizedTitle(item.shortDescription, 'az') || '')
      setFormIntroText(getLocalizedTitle(item.introText, 'az') || '')
      setFormContent(primaryText)
      setFormAuthor(item.author || 'Super Admin')
      setFormCategory(item.category || 'Psixologiya')
      setFormQuote(item.quote || '')
      setFormImageUrl(item.imageUrl || '')
      setFormImageUrls([])
      setFormStatus(item.status || 'PUBLISHED')
      setFormDoctorId(item.doctorId || '')
      setFormSchemaMarkup(item.schemaMarkup || '')
      const kw = item.metaKeywords
      setFormMetaKeywords(kw && Array.isArray(kw) ? kw.join(', ') : '')
    } else if (type === 'blog') {
      const normalizedTitle = normalizeTitleDto(item.title)
      setFormTitle(getLocalizedTitle(item.title, 'az'))
      setMultilingualTitle(normalizedTitle)
      const primaryText = item.body || (item.sections && getLocalizedTitle(item.sections[0]?.text, 'az')) || ''
      setMultilingualContent({ az: primaryText, en: '', ru: '' })
      setFormShortDesc(getLocalizedTitle(item.shortDescription, 'az') || '')
      setFormIntroText(getLocalizedTitle(item.introText, 'az') || '')
      setFormContent(primaryText)
      setFormAuthor(item.authorName || 'NexusMind Redaksiya')
      setFormCategory(item.category || 'Ümumi')
      const blogUrls = resolveMediaUrls(item.imageUrl)
      setFormImageUrl(blogUrls[0] || item.coverImage || '')
      setFormImageUrls(blogUrls.length > 0 ? blogUrls : item.coverImage ? resolveMediaUrls(item.coverImage) : [])
      setFormMetaTitle(item.metaTitle || '')
      setFormMetaDesc(getLocalizedTitle(item.metaDescription, 'az') || '')
      setFormSlug(item.slug || '')
      setFormSchemaMarkup(item.schemaMarkup || item.schema_markup || '')
      const kw = item.metaKeywords || item.meta_keywords
      setFormMetaKeywords(kw && Array.isArray(kw) ? kw.join(', ') : '')
    } else if (type === 'gallery') {
      setFormTitle(getLocalizedTitle(item.title, 'az') || item.title || '')
      setFormImageUrl(item.mediaUrl || item.imageUrl || '')
      setFormCategory(item.category || 'TERAPIYALAR')
      setFormMediaType(item.mediaType || 'IMAGE')
    }
    setActiveModal(type)
  }

  // Delete Content Item
  const handleDeleteContentItem = async (type: 'xeber' | 'meqale' | 'blog' | 'gallery', id: number) => {
    if (!window.confirm(t('adminDashboard.confirmDelete'))) return
    try {
      if (type === 'xeber') {
        await contentService.deleteXeber(id)
        setXeberList(xeberList.filter((i) => i.id !== id))
      } else if (type === 'meqale') {
        await contentService.deleteMeqale(id)
        setMeqaleList(meqaleList.filter((i) => i.id !== id))
      } else if (type === 'blog') {
        await contentService.deleteBlog(id)
        setBlogList(blogList.filter((i) => i.id !== id))
      } else if (type === 'gallery') {
        await contentService.deleteGalleryItem(id)
        setGalleryList(galleryList.filter((i) => i.id !== id))
      }
    } catch (err) {
      console.error('Failed to delete item', err)
      alert(t('adminDashboard.deleteFailed'))
    }
  }

  // Save Handlers
  const handleSaveXeber = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!isTitleValid(multilingualTitle) && !formTitle.trim()) {
      alert(t('adminDashboard.promptTitleRequired'))
      return
    }
    setIsSavingContent(true)

    const azTitle = multilingualTitle.az.trim() || formTitle.trim()
    const completeTitle: TitleDto = {
      az: azTitle,
      en: multilingualTitle.en?.trim() || azTitle,
      ru: multilingualTitle.ru?.trim() || azTitle,
    }

    const mainText = (multilingualContent.az || multilingualContent.en || multilingualContent.ru || formContent || formIntroText || formTitle).trim()
    const contentDto: TitleDto = {
      az: multilingualContent.az?.trim() || mainText,
      en: multilingualContent.en?.trim() || mainText,
      ru: multilingualContent.ru?.trim() || mainText,
    }
    const shortDescDto: TitleDto | undefined = formShortDesc.trim() ? {
      az: formShortDesc.trim(),
      en: formShortDesc.trim(),
      ru: formShortDesc.trim(),
    } : undefined
    const introTextDto: TitleDto | undefined = formIntroText.trim() ? {
      az: formIntroText.trim(),
      en: formIntroText.trim(),
      ru: formIntroText.trim(),
    } : undefined
    const metaDescDto: TitleDto | undefined = formMetaDesc.trim() ? {
      az: formMetaDesc.trim(),
      en: formMetaDesc.trim(),
      ru: formMetaDesc.trim(),
    } : undefined

    const parsedKeywords = formMetaKeywords
      .split(',')
      .map((k) => k.trim())
      .filter((k) => k.length > 0)

    const initialXeberImageUrls =
      formImageUrls.length > 0
        ? formImageUrls
        : formImageUrl.trim()
          ? [formImageUrl.trim()]
          : undefined

    const payload: XeberRequestDto = {
      title: completeTitle,
      shortDescription: shortDescDto,
      introText: introTextDto,
      sections: mainText ? [{ title: completeTitle, text: contentDto }] : undefined,
      quote: formQuote.trim() || undefined,
      category: formCategory.trim() || 'Ümumi',
      imageUrl: initialXeberImageUrls,
      readTimeMinutes: Number(formReadTime) || 5,
      status: formStatus,
      content: mainText,
      metaTitle: formMetaTitle.trim() || undefined,
      metaDescription: metaDescDto,
      slug: formSlug.trim() || undefined,
      schemaMarkup: formSchemaMarkup.trim() || undefined,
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
          setImageSyncError(t('adminDashboard.imageSyncFailed'))
          loadOwnerImages('NEWS', ownerId)
          fetchContentData()
          return
        }
      }
      setActiveModal(null)
      fetchContentData()
    } catch (err) {
      console.error('Failed to save news', err)
      alert(t('adminDashboard.saveNewsFailed'))
    } finally {
      setIsSavingContent(false)
    }
  }

  const handleSaveMeqale = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!isTitleValid(multilingualTitle) && !formTitle.trim()) {
      alert(t('adminDashboard.promptTitleRequired'))
      return
    }
    setIsSavingContent(true)

    const azTitle = multilingualTitle.az.trim() || formTitle.trim()
    const completeTitle: TitleDto = {
      az: azTitle,
      en: multilingualTitle.en?.trim() || azTitle,
      ru: multilingualTitle.ru?.trim() || azTitle,
    }

    const mainText = (multilingualContent.az || multilingualContent.en || multilingualContent.ru || formContent || formIntroText || formTitle).trim()
    const contentDto: TitleDto = {
      az: multilingualContent.az?.trim() || mainText,
      en: multilingualContent.en?.trim() || mainText,
      ru: multilingualContent.ru?.trim() || mainText,
    }
    const shortDescDto: TitleDto | undefined = formShortDesc.trim() ? {
      az: formShortDesc.trim(),
      en: formShortDesc.trim(),
      ru: formShortDesc.trim(),
    } : undefined
    const introTextDto: TitleDto | undefined = formIntroText.trim() ? {
      az: formIntroText.trim(),
      en: formIntroText.trim(),
      ru: formIntroText.trim(),
    } : undefined
    const metaDescDto: TitleDto | undefined = formMetaDesc.trim() ? {
      az: formMetaDesc.trim(),
      en: formMetaDesc.trim(),
      ru: formMetaDesc.trim(),
    } : undefined

    const parsedKeywords = formMetaKeywords
      .split(',')
      .map((k) => k.trim())
      .filter((k) => k.length > 0)

    const payload: MeqaleRequestDto = {
      title: completeTitle,
      shortDescription: shortDescDto,
      introText: introTextDto,
      sections: mainText ? [{ title: completeTitle, text: contentDto }] : undefined,
      quote: formQuote.trim() || undefined,
      category: formCategory.trim() || 'Psixologiya',
      doctorId: formDoctorId ? Number(formDoctorId) : undefined,
      author: formAuthor.trim() || 'Super Admin',
      imageUrl: formImageUrl.trim() || undefined,
      status: formStatus,
      content: mainText,
      metaTitle: formMetaTitle.trim() || undefined,
      metaDescription: metaDescDto,
      schemaMarkup: formSchemaMarkup.trim() || undefined,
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
          setImageSyncError(t('adminDashboard.imageSyncFailed'))
          loadOwnerImages('ARTICLE', ownerId)
          fetchContentData()
          return
        }
      }
      setActiveModal(null)
      fetchContentData()
    } catch (err) {
      console.error('Failed to save article', err)
      alert(t('adminDashboard.saveArticleFailed'))
    } finally {
      setIsSavingContent(false)
    }
  }

  const handleSaveBlog = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!isTitleValid(multilingualTitle) && !formTitle.trim()) {
      alert(t('adminDashboard.promptTitleRequired'))
      return
    }
    setIsSavingContent(true)

    const azTitle = multilingualTitle.az.trim() || formTitle.trim()
    const completeTitle: TitleDto = {
      az: azTitle,
      en: multilingualTitle.en?.trim() || azTitle,
      ru: multilingualTitle.ru?.trim() || azTitle,
    }

    const mainText = (multilingualContent.az || multilingualContent.en || multilingualContent.ru || formContent || formIntroText || formTitle).trim()
    const contentDto: TitleDto = {
      az: multilingualContent.az?.trim() || mainText,
      en: multilingualContent.en?.trim() || mainText,
      ru: multilingualContent.ru?.trim() || mainText,
    }
    const shortDescDto: TitleDto | undefined = formShortDesc.trim()
      ? { az: formShortDesc.trim(), en: formShortDesc.trim(), ru: formShortDesc.trim() }
      : undefined
    const introTextDto: TitleDto | undefined = formIntroText.trim()
      ? { az: formIntroText.trim(), en: formIntroText.trim(), ru: formIntroText.trim() }
      : undefined
    const parsedKeywords = formMetaKeywords
      .split(',')
      .map((k) => k.trim())
      .filter((k) => k.length > 0)

    const initialBlogImageUrls =
      formImageUrls.length > 0
        ? formImageUrls
        : formImageUrl.trim()
          ? [formImageUrl.trim()]
          : undefined

    const payload: BlogRequest = {
      title: completeTitle,
      shortDescription: shortDescDto,
      introText: introTextDto,
      sections: mainText ? [{ title: completeTitle, text: contentDto }] : undefined,
      category: formCategory.trim() || 'Ümumi',
      authorName: formAuthor.trim() || 'NexusMind Redaksiya',
      imageUrl: initialBlogImageUrls,
      metaTitle: formMetaTitle.trim() || undefined,
      metaDescription: formMetaDesc.trim() ? {
        az: formMetaDesc.trim(),
        en: formMetaDesc.trim(),
        ru: formMetaDesc.trim(),
      } : undefined,
      slug: formSlug.trim() || undefined,
      schemaMarkup: formSchemaMarkup.trim() || undefined,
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
          setImageSyncError(t('adminDashboard.imageSyncFailed'))
          loadOwnerImages('BLOG', ownerId)
          fetchContentData()
          return
        }
      }
      setActiveModal(null)
      fetchContentData()
    } catch (err) {
      console.error('Failed to save blog post', err)
      alert(t('adminDashboard.saveBlogFailed'))
    } finally {
      setIsSavingContent(false)
    }
  }

  const handleSaveGallery = async (e: React.FormEvent) => {
    e.preventDefault()
    setImageSyncError(null)

    const remainingExisting = existingImages.filter((img) => !deletedImageIds.includes(img.id))
    const hasImages = remainingExisting.length + pendingFiles.length > 0

    if (formMediaType === 'IMAGE' && !hasImages && !formImageUrl.trim()) {
      setImageSyncError(t('adminDashboard.galleryImageRequired'))
      return
    }
    if (formMediaType === 'VIDEO' && !formImageUrl.trim()) {
      setImageSyncError(t('adminDashboard.galleryVideoRequired'))
      return
    }

    setIsSavingContent(true)
    const fallbackTitle = formTitle.trim() || 'Qalereya elementi'
    const validCategory = (
      ['TERAPIYALAR', 'OTAQLAR', 'TELIMLER'].includes(formCategory.trim())
        ? formCategory.trim()
        : 'TERAPIYALAR'
    ) as GalleryItemRequest['category']
    const fallbackThumb =
      remainingExisting[0]?.url ||
      formImageUrl.trim() ||
      'https://api.nexusmind.az/images/pending'

    const payload: GalleryItemRequest = {
      title: {
        az: fallbackTitle,
        en: fallbackTitle,
        ru: fallbackTitle,
      },
      thumbnailUrl: fallbackThumb,
      mediaUrl: formMediaType === 'VIDEO' ? formImageUrl.trim() : (remainingExisting[0]?.url || formImageUrl.trim() || undefined),
      mediaType: formMediaType,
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
                mediaUrl: formMediaType === 'VIDEO' ? formImageUrl.trim() : primaryUrl,
              })
              .catch(() => null)
          }
        } catch (imgErr) {
          console.error('Failed to sync gallery images', imgErr)
          setEditingItem(savedItem)
          setImageSyncError(t('adminDashboard.imageSyncFailed'))
          loadOwnerImages('GALLERY', ownerId)
          fetchContentData()
          return
        }
      }
      setActiveModal(null)
      fetchContentData()
    } catch (err) {
      console.error('Failed to save gallery item', err)
      alert(t('adminDashboard.saveGalleryFailed'))
    } finally {
      setIsSavingContent(false)
    }
  }

  const renderSuperAdminDashboard = () => (
    <div className="space-y-8">
      {/* Title & Subtitle Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white">{t('adminDashboard.superAdminTitle')}</h2>
          <p className="text-xs text-slate-400 font-medium mt-1">
            {t('adminDashboard.superAdminSubtitle')}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={fetchContentData}
            className="flex items-center gap-2 py-2 px-4 bg-[#141521] hover:bg-[#1a1c2d] border border-[#2e3146] text-slate-300 hover:text-white rounded-lg text-xs font-bold uppercase tracking-wider transition-all cursor-pointer"
          >
            <span>{t('adminDashboard.refreshContent')}</span>
          </button>
        </div>
      </div>

      {/* KPI Cards Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        {/* Card 1: News Count */}
        <div 
          onClick={() => navigate('/org/xeber')}
          className="bg-[#141521] border border-[#222437] p-5 rounded-xl shadow-md space-y-4 hover:border-violet-500/50 cursor-pointer transition-colors relative overflow-hidden group"
        >
          <div className="flex justify-between items-start">
            <div className="p-2.5 bg-violet-600/10 text-violet-400 rounded-lg group-hover:text-white group-hover:bg-violet-600 transition-all">
              <Newspaper className="w-5 h-5" />
            </div>
            <span className="text-[10px] font-bold text-violet-400 bg-violet-500/10 border border-violet-500/20 px-2 py-0.5 rounded uppercase tracking-wider">
              {t('adminDashboard.newsController')}
            </span>
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">{t('adminDashboard.totalNewsArticles')}</p>
            <h3 className="text-2xl font-extrabold text-white mt-1">{xeberList.length}</h3>
          </div>
        </div>

        {/* Card 2: Articles Count */}
        <div 
          onClick={() => navigate('/org/meqale')}
          className="bg-[#141521] border border-[#222437] p-5 rounded-xl shadow-md space-y-4 hover:border-indigo-500/50 cursor-pointer transition-colors relative overflow-hidden group"
        >
          <div className="flex justify-between items-start">
            <div className="p-2.5 bg-indigo-600/10 text-indigo-400 rounded-lg group-hover:text-white group-hover:bg-indigo-600 transition-all">
              <BookOpen className="w-5 h-5" />
            </div>
            <span className="text-[10px] font-bold text-indigo-400 bg-indigo-500/10 border border-indigo-500/20 px-2 py-0.5 rounded uppercase tracking-wider">
              {t('adminDashboard.articleController')}
            </span>
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">{t('adminDashboard.publishedArticles')}</p>
            <h3 className="text-2xl font-extrabold text-white mt-1">{meqaleList.length}</h3>
          </div>
        </div>

        {/* Card 3: Blog Posts Count */}
        <div 
          onClick={() => navigate('/org/blogs')}
          className="bg-[#141521] border border-[#222437] p-5 rounded-xl shadow-md space-y-4 hover:border-purple-500/50 cursor-pointer transition-colors relative overflow-hidden group"
        >
          <div className="flex justify-between items-start">
            <div className="p-2.5 bg-purple-600/10 text-purple-400 rounded-lg group-hover:text-white group-hover:bg-purple-600 transition-all">
              <FileText className="w-5 h-5" />
            </div>
            <span className="text-[10px] font-bold text-purple-400 bg-purple-500/10 border border-purple-500/20 px-2 py-0.5 rounded uppercase tracking-wider">
              {t('adminDashboard.blogController')}
            </span>
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">{t('adminDashboard.totalBlogPosts')}</p>
            <h3 className="text-2xl font-extrabold text-white mt-1">{blogList.length}</h3>
          </div>
        </div>

        {/* Card 4: Gallery Items Count */}
        <div 
          onClick={() => navigate('/org/gallery')}
          className="bg-[#141521] border border-[#222437] p-5 rounded-xl shadow-md space-y-4 hover:border-emerald-500/50 cursor-pointer transition-colors relative overflow-hidden group"
        >
          <div className="flex justify-between items-start">
            <div className="p-2.5 bg-emerald-600/10 text-emerald-400 rounded-lg group-hover:text-white group-hover:bg-emerald-600 transition-all">
              <ImageIcon className="w-5 h-5" />
            </div>
            <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded uppercase tracking-wider">
              {t('adminDashboard.galleryController')}
            </span>
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">{t('adminDashboard.galleryAssets')}</p>
            <h3 className="text-2xl font-extrabold text-white mt-1">{galleryList.length}</h3>
          </div>
        </div>
      </div>

      {/* Quick Action Bar for Super Admin Content Publishing */}
      <div className="bg-[#141521] border border-[#222437] p-6 rounded-xl shadow-md space-y-4">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">{t('adminDashboard.quickActionsTitle')}</h4>
          <span className="text-[10px] font-bold text-violet-400 bg-violet-500/10 border border-violet-500/20 px-2 py-0.5 rounded uppercase tracking-wider">
            {t('adminDashboard.quickActionsBadge')}
          </span>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <button
            onClick={handleOpenCreateXeber}
            className="bg-[#1b1c2b] border border-[#222437] p-4 rounded-xl flex flex-col items-center justify-center text-center space-y-2 hover:border-violet-500/40 hover:bg-violet-500/5 cursor-pointer transition-colors group"
          >
            <div className="p-2.5 bg-violet-600/10 text-violet-400 border border-violet-500/20 rounded-lg group-hover:bg-violet-600 group-hover:text-white transition-all">
              <Plus className="w-4 h-4" />
            </div>
            <span className="text-[10px] font-bold text-slate-300 uppercase tracking-wider leading-tight">{t('adminDashboard.createNews')}</span>
          </button>

          <button
            onClick={handleOpenCreateMeqale}
            className="bg-[#1b1c2b] border border-[#222437] p-4 rounded-xl flex flex-col items-center justify-center text-center space-y-2 hover:border-indigo-500/40 hover:bg-indigo-500/5 cursor-pointer transition-colors group"
          >
            <div className="p-2.5 bg-indigo-600/10 text-indigo-400 border border-indigo-500/20 rounded-lg group-hover:bg-indigo-600 group-hover:text-white transition-all">
              <Plus className="w-4 h-4" />
            </div>
            <span className="text-[10px] font-bold text-slate-300 uppercase tracking-wider leading-tight">{t('adminDashboard.createArticle')}</span>
          </button>

          <button
            onClick={handleOpenCreateBlog}
            className="bg-[#1b1c2b] border border-[#222437] p-4 rounded-xl flex flex-col items-center justify-center text-center space-y-2 hover:border-purple-500/40 hover:bg-purple-500/5 cursor-pointer transition-colors group"
          >
            <div className="p-2.5 bg-purple-600/10 text-purple-400 border border-purple-500/20 rounded-lg group-hover:bg-purple-600 group-hover:text-white transition-all">
              <Plus className="w-4 h-4" />
            </div>
            <span className="text-[10px] font-bold text-slate-300 uppercase tracking-wider leading-tight">{t('adminDashboard.createBlog')}</span>
          </button>

          <button
            onClick={handleOpenCreateGallery}
            className="bg-[#1b1c2b] border border-[#222437] p-4 rounded-xl flex flex-col items-center justify-center text-center space-y-2 hover:border-emerald-500/40 hover:bg-emerald-500/5 cursor-pointer transition-colors group"
          >
            <div className="p-2.5 bg-emerald-600/10 text-emerald-400 border border-emerald-500/20 rounded-lg group-hover:bg-emerald-600 group-hover:text-white transition-all">
              <Plus className="w-4 h-4" />
            </div>
            <span className="text-[10px] font-bold text-slate-300 uppercase tracking-wider leading-tight">{t('adminDashboard.uploadAsset')}</span>
          </button>
        </div>
      </div>

      {/* Live Content Registry Section */}
      <div className="bg-[#141521] border border-[#222437] rounded-xl shadow-md p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#222437] pb-4">
          <div className="flex items-center gap-3">
            <h4 className="text-sm font-bold text-white uppercase tracking-wider">{t('adminDashboard.liveRegistryTitle')}</h4>
          </div>

          {/* Navigation Tabs */}
          <div className="flex items-center gap-2 bg-[#1b1c2b] p-1 rounded-xl border border-[#222437]">
            <button
              onClick={() => setContentTab('xeber')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                contentTab === 'xeber' ? 'bg-violet-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Newspaper className="w-3.5 h-3.5" />
              <span>{t('adminDashboard.newsTab', { count: xeberList.length })}</span>
            </button>

            <button
              onClick={() => setContentTab('meqale')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                contentTab === 'meqale' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>{t('adminDashboard.articlesTab', { count: meqaleList.length })}</span>
            </button>

            <button
              onClick={() => setContentTab('blogs')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                contentTab === 'blogs' ? 'bg-purple-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>{t('adminDashboard.blogsTab', { count: blogList.length })}</span>
            </button>

            <button
              onClick={() => setContentTab('gallery')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                contentTab === 'gallery' ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              <ImageIcon className="w-3.5 h-3.5" />
              <span>{t('adminDashboard.galleryTab', { count: galleryList.length })}</span>
            </button>
          </div>
        </div>

        {/* Tab Content Display */}
        {isContentLoading ? (
          <div className="p-12 flex flex-col items-center justify-center gap-3 text-slate-400">
            <Loader2 className="w-8 h-8 animate-spin text-violet-400" />
            <span className="text-xs font-semibold">{t('adminDashboard.loadingContent')}</span>
          </div>
        ) : (
          <div>
            {/* XEBER TAB */}
            {contentTab === 'xeber' && (
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-semibold text-slate-400">{t('adminDashboard.manageNews')}</span>
                  <button
                    onClick={() => navigate('/org/xeber')}
                    className="text-xs font-bold text-violet-400 hover:text-violet-300 transition-colors uppercase tracking-wider flex items-center gap-1 cursor-pointer"
                  >
                    <span>{t('adminDashboard.fullNewsView')}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>

                {xeberList.length === 0 ? (
                  <div className="p-8 text-center text-slate-500 text-xs bg-[#10111a] rounded-xl">
                    {t('adminDashboard.noNews')}
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-[#222437] text-slate-500 font-bold uppercase tracking-wider bg-[#10111a]">
                          <th className="py-3 px-4">{t('adminDashboard.thTitle')}</th>
                          <th className="py-3 px-4">{t('adminDashboard.thCategory')}</th>
                          <th className="py-3 px-4">{t('adminDashboard.thStatus')}</th>
                          <th className="py-3 px-4">{t('adminDashboard.thSummary')}</th>
                          <th className="py-3 px-4 text-right">{t('adminDashboard.thActions')}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#222437] text-slate-300">
                        {xeberList.map((item) => (
                          <tr key={item.id} className="hover:bg-[#191b2b] transition-colors">
                            <td className="py-3 px-4 font-bold text-white max-w-xs truncate">{getLocalizedTitle(item.title, 'az')}</td>
                            <td className="py-3 px-4">
                              <span className="px-2 py-0.5 rounded bg-violet-500/10 border border-violet-500/20 text-violet-400 font-bold text-[9px] uppercase tracking-wider">
                                {item.category || 'Ümumi'}
                              </span>
                            </td>
                            <td className="py-3 px-4">
                              <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider ${
                                item.status === 'PUBLISHED' 
                                  ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400' 
                                  : 'bg-amber-500/10 border border-amber-500/20 text-amber-400'
                              }`}>
                                {item.status === 'PUBLISHED' 
                                  ? t('adminDashboard.statusPublished') 
                                  : item.status === 'DRAFT' 
                                  ? t('adminDashboard.statusDraft') 
                                  : t('adminDashboard.statusArchived')}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-slate-400 max-w-md truncate">
                              {getLocalizedTitle(item.shortDescription, 'az') || getLocalizedTitle(item.introText, 'az') || item.content || '—'}
                            </td>
                            <td className="py-3 px-4 text-right">
                              <div className="flex items-center justify-end gap-2">
                                <button
                                  onClick={() => handleOpenEditItem('xeber', item)}
                                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
                                  title="Redaktə et"
                                >
                                  <Edit2 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => handleDeleteContentItem('xeber', item.id)}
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
                )}
              </div>
            )}

            {/* MEQALE TAB */}
            {contentTab === 'meqale' && (
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-semibold text-slate-400">{t('adminDashboard.manageArticles')}</span>
                  <button
                    onClick={() => navigate('/org/meqale')}
                    className="text-xs font-bold text-indigo-400 hover:text-indigo-300 transition-colors uppercase tracking-wider flex items-center gap-1 cursor-pointer"
                  >
                    <span>{t('adminDashboard.fullArticlesView')}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>

                {meqaleList.length === 0 ? (
                  <div className="p-8 text-center text-slate-500 text-xs bg-[#10111a] rounded-xl">
                    {t('adminDashboard.noArticles')}
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-[#222437] text-slate-500 font-bold uppercase tracking-wider bg-[#10111a]">
                          <th className="py-3 px-4">{t('adminDashboard.thTitle')}</th>
                          <th className="py-3 px-4">{t('adminDashboard.thAuthor')}</th>
                          <th className="py-3 px-4">{t('adminDashboard.thCategory')}</th>
                          <th className="py-3 px-4">{t('adminDashboard.thSummary')}</th>
                          <th className="py-3 px-4 text-right">{t('adminDashboard.thActions')}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#222437] text-slate-300">
                        {meqaleList.map((item) => (
                          <tr key={item.id} className="hover:bg-[#191b2b] transition-colors">
                            <td className="py-3 px-4 font-bold text-white max-w-xs truncate">{getLocalizedTitle(item.title, 'az')}</td>
                            <td className="py-3 px-4">
                              <span className="px-2 py-0.5 rounded bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 font-bold text-[9px] uppercase tracking-wider">
                                {item.author || 'Super Admin'}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-slate-400">{item.category || 'Psixologiya'}</td>
                            <td className="py-3 px-4 text-slate-400 max-w-md truncate">
                              {getLocalizedTitle(item.shortDescription, 'az') || getLocalizedTitle(item.introText, 'az') || item.content || '—'}
                            </td>
                            <td className="py-3 px-4 text-right">
                              <div className="flex items-center justify-end gap-2">
                                <button
                                  onClick={() => handleOpenEditItem('meqale', item)}
                                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
                                  title="Redaktə et"
                                >
                                  <Edit2 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => handleDeleteContentItem('meqale', item.id)}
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
                )}
              </div>
            )}

            {/* BLOGS TAB */}
            {contentTab === 'blogs' && (
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-semibold text-slate-400">{t('adminDashboard.manageBlogs')}</span>
                  <button
                    onClick={() => navigate('/org/blogs')}
                    className="text-xs font-bold text-purple-400 hover:text-purple-300 transition-colors uppercase tracking-wider flex items-center gap-1 cursor-pointer"
                  >
                    <span>{t('adminDashboard.fullBlogsView')}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>

                {blogList.length === 0 ? (
                  <div className="p-8 text-center text-slate-500 text-xs bg-[#10111a] rounded-xl">
                    {t('adminDashboard.noBlogs')}
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-[#222437] text-slate-500 font-bold uppercase tracking-wider bg-[#10111a]">
                          <th className="py-3 px-4">{t('adminDashboard.thTitle')}</th>
                          <th className="py-3 px-4">{t('adminDashboard.thAuthor')}</th>
                          <th className="py-3 px-4">{t('adminDashboard.thCategory')}</th>
                          <th className="py-3 px-4">{t('adminDashboard.thSummary')}</th>
                          <th className="py-3 px-4 text-right">{t('adminDashboard.thActions')}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#222437] text-slate-300">
                        {blogList.map((item) => (
                          <tr key={item.id} className="hover:bg-[#191b2b] transition-colors">
                            <td className="py-3 px-4 font-bold text-white max-w-xs truncate">{getLocalizedTitle(item.title, 'az')}</td>
                            <td className="py-3 px-4">
                              <span className="px-2 py-0.5 rounded bg-purple-500/10 border border-purple-500/20 text-purple-400 font-bold text-[9px] uppercase tracking-wider">
                                {item.authorName || 'NexusMind Redaksiya'}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-slate-400">{item.category || 'Ümumi'}</td>
                            <td className="py-3 px-4 text-slate-400 max-w-md truncate">
                              {getLocalizedTitle(item.shortDescription, 'az') || getLocalizedTitle(item.introText, 'az') || item.body || '—'}
                            </td>
                            <td className="py-3 px-4 text-right">
                              <div className="flex items-center justify-end gap-2">
                                <button
                                  onClick={() => handleOpenEditItem('blog', item)}
                                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
                                  title="Redaktə et"
                                >
                                  <Edit2 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => handleDeleteContentItem('blog', item.id)}
                                  className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 transition-colors cursor-pointer"
                                  title="Bloqu sil"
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
                )}
              </div>
            )}

            {/* GALLERY TAB */}
            {contentTab === 'gallery' && (
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-semibold text-slate-400">{t('adminDashboard.manageGallery')}</span>
                  <button
                    onClick={() => navigate('/org/gallery')}
                    className="text-xs font-bold text-emerald-400 hover:text-emerald-300 transition-colors uppercase tracking-wider flex items-center gap-1 cursor-pointer"
                  >
                    <span>{t('adminDashboard.fullGalleryView')}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>

                {galleryList.length === 0 ? (
                  <div className="p-8 text-center text-slate-500 text-xs bg-[#10111a] rounded-xl">
                    {t('adminDashboard.noGallery')}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                    {galleryList.map((item) => {
                      const displayImg = resolveMediaUrl(item.mediaUrl || item.thumbnailUrl || item.imageUrl)
                      return (
                        <div key={item.id} className="bg-[#10111a] border border-[#222437] rounded-xl p-3 space-y-2 flex flex-col justify-between">
                          <div className="aspect-video w-full rounded-lg overflow-hidden bg-slate-900 relative flex items-center justify-center">
                            {displayImg ? (
                              <img
                                src={displayImg}
                                alt={getLocalizedTitle(item.title, 'az') || 'Qalereya elementi'}
                                className="w-full h-full object-cover"
                                onError={(e) => {
                                  ;(e.target as HTMLImageElement).src =
                                    'https://images.unsplash.com/photo-1579684385127-1ef15d508118?w=800&auto=format&fit=crop&q=60'
                                }}
                              />
                            ) : (
                              <ImageIcon className="w-8 h-8 text-slate-600" />
                            )}
                          </div>
                          <div className="flex items-center justify-between pt-1">
                            <span className="text-xs font-bold text-white truncate">{getLocalizedTitle(item.title, 'az') || 'Resurs'}</span>
                            <div className="flex items-center gap-1">
                              <button
                                onClick={() => handleOpenEditItem('gallery', item)}
                                className="p-1 rounded bg-slate-800 text-slate-300 hover:text-white"
                              >
                                <Edit2 className="w-3 h-3" />
                              </button>
                              <button
                                onClick={() => handleDeleteContentItem('gallery', item.id)}
                                className="p-1 rounded bg-rose-500/10 text-rose-400 hover:bg-rose-500/20"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* MODAL HANDLERS */}
      {/* XEBER MODAL */}
      {activeModal === 'xeber' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md overflow-y-auto">
          <div className="w-full max-w-5xl bg-[#141521] border border-[#2e3146] rounded-2xl p-6 sm:p-8 shadow-2xl space-y-6 animate-scale-up max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#2e3146] pb-4">
              <h3 className="text-xl font-bold text-white">
                {editingItem ? t('adminDashboard.editNewsTitle') : t('adminDashboard.createNewsTitle')}
              </h3>
              <button onClick={() => setActiveModal(null)} className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveXeber} className="space-y-5">
              <MultilingualContentInput
                title={multilingualTitle}
                onTitleChange={setMultilingualTitle}
                content={multilingualContent}
                onContentChange={setMultilingualContent}
                accentColor="violet"
                titleLabel={t('adminDashboard.newsTitleLabel')}
                contentLabel={t('adminDashboard.newsBodyLabel')}
                requiredLanguages={['az']}
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-200">{t('adminDashboard.categoryLabel')}</label>
                  <input
                    type="text"
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value)}
                    placeholder="Kateqoriya..."
                    className="w-full px-4 py-3 bg-[#1b1c2b] border border-[#2e3146] rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-violet-500 transition-colors"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-200">{t('adminDashboard.readTimeLabel')}</label>
                  <input
                    type="number"
                    value={formReadTime}
                    onChange={(e) => setFormReadTime(Number(e.target.value))}
                    className="w-full px-4 py-3 bg-[#1b1c2b] border border-[#2e3146] rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-violet-500 transition-colors"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-200">{t('adminDashboard.statusLabel')}</label>
                  <select
                    value={formStatus}
                    onChange={(e) => setFormStatus(e.target.value as any)}
                    className="w-full px-4 py-3 bg-[#1b1c2b] border border-[#2e3146] rounded-xl text-sm text-white focus:outline-none focus:border-violet-500 transition-colors"
                  >
                    <option value="PUBLISHED">{t('adminDashboard.statusPublished')}</option>
                    <option value="DRAFT">{t('adminDashboard.statusDraft')}</option>
                    <option value="ARCHIVED">{t('adminDashboard.statusArchived')}</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-200">{t('adminDashboard.shortDescLabel')}</label>
                  <input
                    type="text"
                    value={formShortDesc}
                    onChange={(e) => setFormShortDesc(e.target.value)}
                    placeholder={t('adminDashboard.shortDescPlaceholder')}
                    className="w-full px-4 py-3 bg-[#1b1c2b] border border-[#2e3146] rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-violet-500 transition-colors"
                  />
                </div>
              </div>

              <MultiImageUploadInput
                label={t('adminDashboard.newsImageLabel')}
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
                disabled={isSavingContent}
                helperText={t('adminDashboard.maxImagesHelper')}
              />
              {imageSyncError && (
                <div className="p-3 bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs rounded-xl">
                  {imageSyncError}
                </div>
              )}

              {/* SEO Section */}
              <div className="space-y-4 pt-4 border-t border-[#2e3146]">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-bold text-violet-400 uppercase tracking-wider flex items-center gap-2">
                    <Globe className="w-4 h-4" />
                    <span>{t('adminDashboard.seoTitle')}</span>
                  </h4>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-slate-200">{t('adminDashboard.metaTitleLabel')}</label>
                    <input
                      type="text"
                      value={formMetaTitle}
                      onChange={(e) => setFormMetaTitle(e.target.value)}
                      placeholder={t('adminDashboard.metaTitlePlaceholder')}
                      className="w-full px-4 py-3 bg-[#1b1c2b] border border-[#2e3146] rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-violet-500 transition-colors"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-slate-200">{t('adminDashboard.slugLabel')}</label>
                    <input
                      type="text"
                      value={formSlug}
                      onChange={(e) => setFormSlug(e.target.value)}
                      placeholder={t('adminDashboard.slugPlaceholderNews')}
                      className="w-full px-4 py-3 bg-[#1b1c2b] border border-[#2e3146] rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-violet-500 transition-colors"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-200 flex items-center gap-1.5">
                    <Tag className="w-3.5 h-3.5 text-violet-400" />
                    <span>{t('adminDashboard.keywordsLabel')}</span>
                  </label>
                  <input
                    type="text"
                    value={formMetaKeywords}
                    onChange={(e) => setFormMetaKeywords(e.target.value)}
                    placeholder={t('adminDashboard.keywordsPlaceholderNews')}
                    className="w-full px-4 py-3 bg-[#1b1c2b] border border-[#2e3146] rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-violet-500 transition-colors"
                  />
                  {formMetaKeywords.split(',').map((k) => k.trim()).filter((k) => k.length > 0).length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {formMetaKeywords.split(',').map((k) => k.trim()).filter((k) => k.length > 0).map((tag, idx) => (
                        <span key={idx} className="px-2.5 py-1 rounded-lg bg-violet-500/10 border border-violet-500/20 text-violet-300 text-xs">
                          #{tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-200 flex items-center gap-1.5">
                    <Code className="w-3.5 h-3.5 text-cyan-400" />
                    <span>{t('adminDashboard.schemaMarkupLabel')}</span>
                  </label>
                  <textarea
                    rows={3}
                    value={formSchemaMarkup}
                    onChange={(e) => setFormSchemaMarkup(e.target.value)}
                    placeholder='{"@context": "https://schema.org", "@type": "NewsArticle"}'
                    className="w-full px-4 py-3 bg-[#10111a] border border-[#2e3146] rounded-xl text-xs text-cyan-300 font-mono placeholder-slate-600 focus:outline-none focus:border-cyan-500 transition-colors"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3.5 pt-4 border-t border-[#2e3146]">
                <button
                  type="button"
                  onClick={() => setActiveModal(null)}
                  className="px-6 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-bold transition-colors cursor-pointer"
                >
                  {t('common.cancel')}
                </button>
                <button
                  type="submit"
                  disabled={isSavingContent}
                  className="px-7 py-3 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-sm font-bold transition-all flex items-center gap-2.5 cursor-pointer shadow-[0_4px_16px_rgba(139,92,246,0.3)] disabled:opacity-50"
                >
                  {isSavingContent && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{editingItem ? t('adminDashboard.saveNewsBtn') : t('adminDashboard.createNewsBtn')}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MEQALE MODAL */}
      {activeModal === 'meqale' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md overflow-y-auto">
          <div className="w-full max-w-5xl bg-[#141521] border border-[#2e3146] rounded-2xl p-6 sm:p-8 shadow-2xl space-y-6 animate-scale-up max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#2e3146] pb-4">
              <h3 className="text-xl font-bold text-white">
                {editingItem ? t('adminDashboard.editArticleTitle') : t('adminDashboard.createArticleTitle')}
              </h3>
              <button onClick={() => setActiveModal(null)} className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveMeqale} className="space-y-5">
              <MultilingualContentInput
                title={multilingualTitle}
                onTitleChange={setMultilingualTitle}
                content={multilingualContent}
                onContentChange={setMultilingualContent}
                accentColor="indigo"
                titleLabel={t('adminDashboard.articleTitleLabel')}
                contentLabel={t('adminDashboard.articleBodyLabel')}
                requiredLanguages={['az']}
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-200">{t('adminDashboard.authorLabel')}</label>
                  <input
                    type="text"
                    value={formAuthor}
                    onChange={(e) => setFormAuthor(e.target.value)}
                    placeholder="Müəllif..."
                    className="w-full px-4 py-3 bg-[#1b1c2b] border border-[#2e3146] rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-colors"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-200">{t('adminDashboard.categoryLabel')}</label>
                  <input
                    type="text"
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value)}
                    placeholder="Kateqoriya..."
                    className="w-full px-4 py-3 bg-[#1b1c2b] border border-[#2e3146] rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-colors"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-200">{t('adminDashboard.doctorIdLabel')}</label>
                  <input
                    type="number"
                    value={formDoctorId}
                    onChange={(e) => setFormDoctorId(e.target.value)}
                    placeholder={t('adminDashboard.doctorIdPlaceholder')}
                    className="w-full px-4 py-3 bg-[#1b1c2b] border border-[#2e3146] rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 font-mono transition-colors"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-200">{t('adminDashboard.statusLabel')}</label>
                  <select
                    value={formStatus}
                    onChange={(e) => setFormStatus(e.target.value as any)}
                    className="w-full px-4 py-3 bg-[#1b1c2b] border border-[#2e3146] rounded-xl text-sm text-white focus:outline-none focus:border-indigo-500 transition-colors"
                  >
                    <option value="PUBLISHED">{t('adminDashboard.statusPublished')}</option>
                    <option value="DRAFT">{t('adminDashboard.statusDraft')}</option>
                    <option value="ARCHIVED">{t('adminDashboard.statusArchived')}</option>
                  </select>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-200">{t('adminDashboard.shortDescLabel')}</label>
                <input
                  type="text"
                  value={formShortDesc}
                  onChange={(e) => setFormShortDesc(e.target.value)}
                  placeholder={t('adminDashboard.shortDescPlaceholder')}
                  className="w-full px-4 py-3 bg-[#1b1c2b] border border-[#2e3146] rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-colors"
                />
              </div>
              <MultiImageUploadInput
                label={t('adminDashboard.articleImageLabel')}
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
                disabled={isSavingContent}
                helperText={t('adminDashboard.maxImagesHelper')}
              />
              {imageSyncError && (
                <div className="p-3 bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs rounded-xl">
                  {imageSyncError}
                </div>
              )}

              {/* SEO Section */}
              <div className="space-y-4 pt-4 border-t border-[#2e3146]">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-bold text-indigo-400 uppercase tracking-wider flex items-center gap-2">
                    <Globe className="w-4 h-4" />
                    <span>{t('adminDashboard.seoTitle')}</span>
                  </h4>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-200 flex items-center gap-1.5">
                    <Tag className="w-3.5 h-3.5 text-indigo-400" />
                    <span>{t('adminDashboard.keywordsLabel')}</span>
                  </label>
                  <input
                    type="text"
                    value={formMetaKeywords}
                    onChange={(e) => setFormMetaKeywords(e.target.value)}
                    placeholder={t('adminDashboard.keywordsPlaceholderArticle')}
                    className="w-full px-4 py-3 bg-[#1b1c2b] border border-[#2e3146] rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-colors"
                  />
                  {formMetaKeywords.split(',').map((k) => k.trim()).filter((k) => k.length > 0).length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {formMetaKeywords.split(',').map((k) => k.trim()).filter((k) => k.length > 0).map((tag, idx) => (
                        <span key={idx} className="px-2.5 py-1 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 text-xs">
                          #{tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-200 flex items-center gap-1.5">
                    <Code className="w-3.5 h-3.5 text-cyan-400" />
                    <span>{t('adminDashboard.schemaMarkupLabel')}</span>
                  </label>
                  <textarea
                    rows={3}
                    value={formSchemaMarkup}
                    onChange={(e) => setFormSchemaMarkup(e.target.value)}
                    placeholder='{"@context": "https://schema.org", "@type": "MedicalScholarlyArticle"}'
                    className="w-full px-4 py-3 bg-[#10111a] border border-[#2e3146] rounded-xl text-xs text-cyan-300 font-mono placeholder-slate-600 focus:outline-none focus:border-cyan-500 transition-colors"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3.5 pt-4 border-t border-[#2e3146]">
                <button
                  type="button"
                  onClick={() => setActiveModal(null)}
                  className="px-6 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-bold transition-colors cursor-pointer"
                >
                  {t('common.cancel')}
                </button>
                <button
                  type="submit"
                  disabled={isSavingContent}
                  className="px-7 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-bold transition-all flex items-center gap-2.5 cursor-pointer shadow-[0_4px_16px_rgba(99,102,241,0.3)] disabled:opacity-50"
                >
                  {isSavingContent && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{editingItem ? t('adminDashboard.saveArticleBtn') : t('adminDashboard.createArticleBtn')}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* BLOG MODAL */}
      {activeModal === 'blog' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md overflow-y-auto">
          <div className="w-full max-w-5xl bg-[#141521] border border-[#2e3146] rounded-2xl p-6 sm:p-8 shadow-2xl space-y-6 animate-scale-up max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#2e3146] pb-4">
              <h3 className="text-xl font-bold text-white">
                {editingItem ? t('adminDashboard.editBlogTitle') : t('adminDashboard.createBlogTitle')}
              </h3>
              <button onClick={() => setActiveModal(null)} className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveBlog} className="space-y-5">
              <MultilingualContentInput
                title={multilingualTitle}
                onTitleChange={setMultilingualTitle}
                content={multilingualContent}
                onContentChange={setMultilingualContent}
                accentColor="purple"
                titleLabel={t('adminDashboard.blogTitleLabel')}
                contentLabel={t('adminDashboard.blogBodyLabel')}
                requiredLanguages={['az']}
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-200">{t('adminDashboard.authorNameLabel')}</label>
                  <input
                    type="text"
                    value={formAuthor}
                    onChange={(e) => setFormAuthor(e.target.value)}
                    placeholder="Müəllif..."
                    className="w-full px-4 py-3 bg-[#1b1c2b] border border-[#2e3146] rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-purple-500 transition-colors"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-200">{t('adminDashboard.categoryLabel')}</label>
                  <input
                    type="text"
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value)}
                    placeholder="məs. Psixologiya, Terapiya"
                    className="w-full px-4 py-3 bg-[#1b1c2b] border border-[#2e3146] rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-purple-500 transition-colors"
                  />
                </div>
              </div>

              <MultiImageUploadInput
                label={t('adminDashboard.blogImageLabel')}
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
                disabled={isSavingContent}
                helperText={t('adminDashboard.maxImagesHelper')}
              />
              {imageSyncError && (
                <div className="p-3 bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs rounded-xl">
                  {imageSyncError}
                </div>
              )}

              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-200">{t('adminDashboard.shortDescLabel')}</label>
                <input
                  type="text"
                  value={formShortDesc}
                  onChange={(e) => setFormShortDesc(e.target.value)}
                  placeholder={t('adminDashboard.shortDescPlaceholder')}
                  className="w-full px-4 py-3 bg-[#1b1c2b] border border-[#2e3146] rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-purple-500 transition-colors"
                />
              </div>

              {/* SEO Section */}
              <div className="space-y-4 pt-4 border-t border-[#2e3146]">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-bold text-purple-400 uppercase tracking-wider flex items-center gap-2">
                    <Globe className="w-4 h-4" />
                    <span>{t('adminDashboard.seoTitle')}</span>
                  </h4>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-slate-200">{t('adminDashboard.metaTitleLabel')}</label>
                    <input
                      type="text"
                      value={formMetaTitle}
                      onChange={(e) => setFormMetaTitle(e.target.value)}
                      placeholder={t('adminDashboard.metaTitlePlaceholder')}
                      className="w-full px-4 py-3 bg-[#1b1c2b] border border-[#2e3146] rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-purple-500 transition-colors"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-slate-200">{t('adminDashboard.slugLabel')}</label>
                    <input
                      type="text"
                      value={formSlug}
                      onChange={(e) => setFormSlug(e.target.value)}
                      placeholder={t('adminDashboard.slugPlaceholderBlog')}
                      className="w-full px-4 py-3 bg-[#1b1c2b] border border-[#2e3146] rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-purple-500 transition-colors"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-200 flex items-center gap-1.5">
                    <Tag className="w-3.5 h-3.5 text-purple-400" />
                    <span>{t('adminDashboard.keywordsLabel')}</span>
                  </label>
                  <input
                    type="text"
                    value={formMetaKeywords}
                    onChange={(e) => setFormMetaKeywords(e.target.value)}
                    placeholder={t('adminDashboard.keywordsPlaceholderBlog')}
                    className="w-full px-4 py-3 bg-[#1b1c2b] border border-[#2e3146] rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-purple-500 transition-colors"
                  />
                  {formMetaKeywords.split(',').map((k) => k.trim()).filter((k) => k.length > 0).length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {formMetaKeywords.split(',').map((k) => k.trim()).filter((k) => k.length > 0).map((tag, idx) => (
                        <span key={idx} className="px-2.5 py-1 rounded-lg bg-purple-500/10 border border-purple-500/20 text-purple-300 text-xs">
                          #{tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-200 flex items-center gap-1.5">
                    <Code className="w-3.5 h-3.5 text-cyan-400" />
                    <span>{t('adminDashboard.schemaMarkupLabel')}</span>
                  </label>
                  <textarea
                    rows={3}
                    value={formSchemaMarkup}
                    onChange={(e) => setFormSchemaMarkup(e.target.value)}
                    placeholder='{"@context": "https://schema.org", "@type": "BlogPosting"}'
                    className="w-full px-4 py-3 bg-[#10111a] border border-[#2e3146] rounded-xl text-xs text-cyan-300 font-mono placeholder-slate-600 focus:outline-none focus:border-cyan-500 transition-colors"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3.5 pt-4 border-t border-[#2e3146]">
                <button
                  type="button"
                  onClick={() => setActiveModal(null)}
                  className="px-6 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-bold transition-colors cursor-pointer"
                >
                  {t('common.cancel')}
                </button>
                <button
                  type="submit"
                  disabled={isSavingContent}
                  className="px-7 py-3 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-sm font-bold transition-all flex items-center gap-2.5 cursor-pointer shadow-[0_4px_16px_rgba(168,85,247,0.3)] disabled:opacity-50"
                >
                  {isSavingContent && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{editingItem ? t('adminDashboard.saveBlogBtn') : t('adminDashboard.createBlogBtn')}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* GALLERY MODAL */}
      {activeModal === 'gallery' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md overflow-y-auto">
          <div className="w-full max-w-3xl bg-[#141521] border border-[#2e3146] rounded-2xl p-6 sm:p-8 shadow-2xl space-y-6 animate-scale-up max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#2e3146] pb-4">
              <h3 className="text-xl font-bold text-white">
                {editingItem ? t('adminDashboard.editGalleryTitle') : t('adminDashboard.createGalleryTitle')}
              </h3>
              <button onClick={() => setActiveModal(null)} className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveGallery} className="space-y-5">
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-200">{t('adminDashboard.assetTitleLabel')}</label>
                <input
                  type="text"
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder={t('adminDashboard.assetTitlePlaceholder')}
                  className="w-full px-4 py-3 bg-[#1b1c2b] border border-[#2e3146] rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition-colors"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-200">{t('adminDashboard.mediaTypeLabel')}</label>
                  <select
                    value={formMediaType}
                    onChange={(e) => setFormMediaType(e.target.value as any)}
                    className="w-full px-4 py-3 bg-[#1b1c2b] border border-[#2e3146] rounded-xl text-sm text-white focus:outline-none focus:border-emerald-500 transition-colors"
                  >
                    <option value="IMAGE">Şəkil</option>
                    <option value="VIDEO">Video</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-200">{t('adminDashboard.categoryLabel')}</label>
                  <select
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value)}
                    className="w-full px-4 py-3 bg-[#1b1c2b] border border-[#2e3146] rounded-xl text-sm text-white focus:outline-none focus:border-emerald-500 transition-colors"
                  >
                    <option value="TERAPIYALAR">Terapiyalar</option>
                    <option value="OTAQLAR">Otaqlar</option>
                    <option value="TELIMLER">Təlimlər</option>
                  </select>
                </div>
              </div>
              {formMediaType === 'VIDEO' && (
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-200">
                    {t('adminDashboard.videoUrlLabel')} <span className="text-rose-400">*</span>
                  </label>
                  <input
                    type="url"
                    required
                    value={formImageUrl}
                    onChange={(e) => setFormImageUrl(e.target.value)}
                    placeholder={t('adminDashboard.videoUrlPlaceholder')}
                    className="w-full px-4 py-3 bg-[#1b1c2b] border border-[#2e3146] rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition-colors"
                  />
                </div>
              )}
              <MultiImageUploadInput
                label={t('adminDashboard.galleryImageLabel')}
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
                required={formMediaType === 'IMAGE'}
                disabled={isSavingContent}
                helperText={t('adminDashboard.maxImagesHelper')}
              />
              {imageSyncError && (
                <div className="p-3 bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs rounded-xl">
                  {imageSyncError}
                </div>
              )}
              <div className="flex justify-end gap-3.5 pt-4 border-t border-[#2e3146]">
                <button
                  type="button"
                  onClick={() => setActiveModal(null)}
                  className="px-6 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-bold transition-colors cursor-pointer"
                >
                  {t('common.cancel')}
                </button>
                <button
                  type="submit"
                  disabled={isSavingContent}
                  className="px-7 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-bold transition-all flex items-center gap-2.5 cursor-pointer shadow-[0_4px_16px_rgba(16,185,129,0.3)] disabled:opacity-50"
                >
                  {isSavingContent && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{editingItem ? t('adminDashboard.saveAssetBtn') : t('adminDashboard.createAssetBtn')}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )

  const renderOrgAdminDashboard = () => (
    <div className="space-y-8">
      {/* Title & Subtitle Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-extrabold text-white tracking-tight">{t('adminDashboard.orgAdminTitle')}</h2>
          <p className="text-xs text-slate-400 font-semibold mt-1">
            {t('adminDashboard.orgAdminSubtitle')}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={() => navigate('/org/xeber')}
            className="flex items-center gap-2 py-2 px-3.5 bg-violet-600 hover:bg-violet-500 text-white rounded-lg text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{t('adminDashboard.newContent')}</span>
          </button>
        </div>
      </div>

      {/* Content KPI Cards Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div 
          onClick={() => navigate('/org/xeber')}
          className="bg-[#141521] border border-[#222437] p-5 rounded-xl shadow-md space-y-4 hover:border-violet-500/50 cursor-pointer transition-colors relative overflow-hidden group"
        >
          <div className="flex justify-between items-start">
            <div className="p-2 bg-violet-600/10 text-violet-400 rounded-lg group-hover:bg-violet-600 group-hover:text-white transition-all">
              <Newspaper className="w-4.5 h-4.5" />
            </div>
            <span className="text-[9px] font-bold text-violet-400 bg-violet-500/10 border border-violet-500/20 px-2 py-0.5 rounded uppercase tracking-wider">
              {t('adminDashboard.newsController')}
            </span>
          </div>
          <div>
            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">{t('adminDashboard.totalNewsArticles')}</p>
            <h3 className="text-2xl font-extrabold text-white mt-1">{t('adminDashboard.newsAnnouncements', { count: xeberList.length })}</h3>
          </div>
        </div>

        <div 
          onClick={() => navigate('/org/meqale')}
          className="bg-[#141521] border border-[#222437] p-5 rounded-xl shadow-md space-y-4 hover:border-indigo-500/50 cursor-pointer transition-colors relative overflow-hidden group"
        >
          <div className="flex justify-between items-start">
            <div className="p-2 bg-indigo-600/10 text-indigo-400 rounded-lg group-hover:bg-indigo-600 group-hover:text-white transition-all">
              <BookOpen className="w-4.5 h-4.5" />
            </div>
            <span className="text-[9px] font-bold text-indigo-400 bg-indigo-500/10 border border-indigo-500/20 px-2 py-0.5 rounded uppercase tracking-wider">
              {t('adminDashboard.articleController')}
            </span>
          </div>
          <div>
            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">{t('adminDashboard.publishedArticles')}</p>
            <h3 className="text-2xl font-extrabold text-white mt-1">{t('adminDashboard.articlesCount', { count: meqaleList.length })}</h3>
          </div>
        </div>

        <div 
          onClick={() => navigate('/org/blogs')}
          className="bg-[#141521] border border-[#222437] p-5 rounded-xl shadow-md space-y-4 hover:border-purple-500/50 cursor-pointer transition-colors relative overflow-hidden group"
        >
          <div className="flex justify-between items-start">
            <div className="p-2 bg-purple-600/10 text-purple-400 rounded-lg group-hover:bg-purple-600 group-hover:text-white transition-all">
              <FileText className="w-4.5 h-4.5" />
            </div>
            <span className="text-[9px] font-bold text-purple-400 bg-purple-500/10 border border-purple-500/20 px-2 py-0.5 rounded uppercase tracking-wider">
              {t('adminDashboard.blogController')}
            </span>
          </div>
          <div>
            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">{t('adminDashboard.totalBlogPosts')}</p>
            <h3 className="text-2xl font-extrabold text-white mt-1">{t('adminDashboard.blogsCount', { count: blogList.length })}</h3>
          </div>
        </div>

        <div 
          onClick={() => navigate('/org/gallery')}
          className="bg-[#141521] border border-[#222437] p-5 rounded-xl shadow-md space-y-4 hover:border-emerald-500/50 cursor-pointer transition-colors relative overflow-hidden group"
        >
          <div className="flex justify-between items-start">
            <div className="p-2 bg-emerald-600/10 text-emerald-400 rounded-lg group-hover:bg-emerald-600 group-hover:text-white transition-all">
              <ImageIcon className="w-4.5 h-4.5" />
            </div>
            <span className="text-[9px] font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded uppercase tracking-wider">
              {t('adminDashboard.galleryController')}
            </span>
          </div>
          <div>
            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">{t('adminDashboard.galleryAssets')}</p>
            <h3 className="text-2xl font-extrabold text-white mt-1">{t('adminDashboard.galleryPhotos', { count: galleryList.length })}</h3>
          </div>
        </div>
      </div>
    </div>
  )

  const renderDashboard = () => {
    switch (profile?.role) {
      case 'platform_admin':
        return renderSuperAdminDashboard()
      case 'org_admin':
        return renderOrgAdminDashboard()
      default:
        return renderSuperAdminDashboard()
    }
  }

  if (profile?.role === 'psychologist') {
    return null
  }

  return (
    <div className="space-y-6">
      {profile?.role !== 'platform_admin' && (
        <div className="bg-slate-900/40 rounded-2xl p-8 border border-slate-800 text-white relative overflow-hidden shadow-md">
          <div className="relative z-10 space-y-2">
            <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight">
              {t('adminDashboard.welcomeTitle', { name: profile?.name || 'İstifadəçi' })}
            </h2>
            <p className="text-slate-400 text-sm font-medium">
              {t('adminDashboard.welcomeSubtitle')}
            </p>
          </div>
          <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-gradient-to-l from-violet-600/10 to-transparent pointer-events-none"></div>
          <div className="absolute -right-16 -top-16 w-48 h-48 rounded-full bg-violet-500/5 blur-3xl pointer-events-none"></div>
        </div>
      )}

      {renderDashboard()}
    </div>
  )
}
