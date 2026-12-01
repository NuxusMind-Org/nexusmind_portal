import api from '../axios'
import { API_ENDPOINTS } from '../endpoints'
import type { ImageOwnerType, ImageResponseDto } from '../../types/portalDtos'
import { resolveMediaUrl } from '../../utils/mediaUrl'

export const MAX_CONTENT_IMAGES = 5

const MULTI_IMAGE_UPLOAD_TIMEOUT_MS = 60_000

function sortImages(images: unknown): ImageResponseDto[] {
  if (!Array.isArray(images)) return []
  return (images as ImageResponseDto[])
    .map((img) => ({
      ...img,
      url: resolveMediaUrl(img.url),
    }))
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0) || a.id - b.id)
}

export interface SyncOwnerImagesParams {
  ownerType: ImageOwnerType
  ownerId: number | string
  deletedImageIds?: number[]
  pendingFiles?: File[]
}

export const imageService = {
  /**
   * Fetch all images associated with a content owner (GET /images/{ownerType}/{ownerId})
   */
  getImages: async (
    ownerType: ImageOwnerType,
    ownerId: number | string
  ): Promise<ImageResponseDto[]> => {
    const response = await api.get<ImageResponseDto[]>(
      API_ENDPOINTS.IMAGES.BY_OWNER(ownerType, ownerId)
    )
    return sortImages(response.data)
  },

  /**
   * Upload one or more image files to a content owner (POST /images/{ownerType}/{ownerId})
   * Sends multipart/form-data with field name `files`.
   */
  uploadImages: async (
    ownerType: ImageOwnerType,
    ownerId: number | string,
    files: File[]
  ): Promise<ImageResponseDto[]> => {
    if (!files.length) return []

    const formData = new FormData()
    files.slice(0, MAX_CONTENT_IMAGES).forEach((file) => {
      formData.append('files', file)
    })

    const response = await api.post<ImageResponseDto[]>(
      API_ENDPOINTS.IMAGES.BY_OWNER(ownerType, ownerId),
      formData,
      {
        timeout: MULTI_IMAGE_UPLOAD_TIMEOUT_MS,
      }
    )
    return sortImages(response.data)
  },

  /**
   * Delete a single image by ID (DELETE /images/{imageId})
   */
  deleteImage: async (imageId: number | string): Promise<void> => {
    await api.delete(API_ENDPOINTS.IMAGES.BY_ID(imageId))
  },

  /**
   * Synchronize deletions and new uploads for an owner in safe order:
   * 1. Delete removed server images first so max-5 slots are freed.
   * 2. Upload any newly staged files.
   * 3. Return the authoritative sorted list of images for the owner.
   */
  syncOwnerImages: async ({
    ownerType,
    ownerId,
    deletedImageIds = [],
    pendingFiles = [],
  }: SyncOwnerImagesParams): Promise<ImageResponseDto[]> => {
    const uniqueDeleteIds = Array.from(new Set(deletedImageIds))
    for (const imageId of uniqueDeleteIds) {
      await imageService.deleteImage(imageId)
    }

    if (pendingFiles.length > 0) {
      await imageService.uploadImages(ownerType, ownerId, pendingFiles)
    }

    return imageService.getImages(ownerType, ownerId)
  },
}
