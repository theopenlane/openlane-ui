import { isOneOf } from '@/utils/type-guards'

const STORED_IMAGE_SOURCES = ['avatar', 'file'] as const

const STORED_IMAGE_SIZES = ['display', 'original'] as const

export type TStoredImageSource = (typeof STORED_IMAGE_SOURCES)[number]

export type TStoredImageSize = (typeof STORED_IMAGE_SIZES)[number]

export const isStoredImageSource = isOneOf(STORED_IMAGE_SOURCES)

export const isStoredImageSize = isOneOf(STORED_IMAGE_SIZES)

export const storedImageUrl = (source: TStoredImageSource, fileId?: string | null, size: TStoredImageSize = 'display'): string | undefined =>
  fileId ? `/api/stored-image/${source}/${fileId}?size=${size}` : undefined

export const storedLogoUrl = (fileId?: string | null, size?: TStoredImageSize): string | undefined => storedImageUrl('file', fileId, size)
