import 'server-only'
import { GET_STORED_AVATAR_LOCATION, GET_STORED_FILE_LOCATION } from '@repo/codegen/query/file'
import {
  type GetStoredAvatarLocationQuery,
  type GetStoredAvatarLocationQueryVariables,
  type GetStoredFileLocationQuery,
  type GetStoredFileLocationQueryVariables,
  type StoredImageLocationFragment,
} from '@repo/codegen/src/schema'
import { isImageMimeType, normalizeMimeType } from '@/components/shared/file-preview/preview-mime'
import { getNodes } from '@/lib/graphql-hooks/connection'
import { coreFetch, isCoreUrl } from '@/lib/server/core-fetch'
import { queryGraphqlServer } from '@/lib/server/fetch-graphql'
import { coreCredentialHeaders, type TCoreCredentials } from '@/lib/server/server-credentials'
import { imageBucket } from '@/lib/server/storage/image-bucket'
import { type TStoredImageSize, type TStoredImageSource } from '@/lib/stored-image'

const SVG_MIME_TYPE = 'image/svg+xml'

const RESIZABLE_MIME_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp'])

const TEXT_MIME_TYPE = /^(?:text\/|application\/xml$)/

type TStoredImageFile = { source: TStoredImageSource; fileId: string; storagePath: string; mimeType: string; presignedURL?: string | null }

type TImageContent = { body: BodyInit; mimeType: string; resizeFailed?: boolean }

type TLookupVariables = GetStoredFileLocationQueryVariables & GetStoredAvatarLocationQueryVariables

const requestLocations = async <T>(document: string, variables: TLookupVariables, { accessToken, sessionCookie }: TCoreCredentials): Promise<T> => {
  const data = await queryGraphqlServer<T>(document, variables, accessToken, sessionCookie)
  if (!data) throw new Error('image lookup failed')
  return data
}

const LOCATION_LOOKUPS: Record<TStoredImageSource, (variables: TLookupVariables, credentials: TCoreCredentials) => Promise<(StoredImageLocationFragment | null | undefined)[]>> = {
  file: async (variables, credentials) => getNodes((await requestLocations<GetStoredFileLocationQuery>(GET_STORED_FILE_LOCATION, variables, credentials)).files),
  avatar: async (variables, credentials) => {
    const { orgMemberships, organizations, groups } = await requestLocations<GetStoredAvatarLocationQuery>(GET_STORED_AVATAR_LOCATION, variables, credentials)
    return [
      ...getNodes(orgMemberships).map((membership) => membership.user.avatarFile),
      ...getNodes(organizations).map((organization) => organization.avatarFile),
      ...getNodes(groups).map((group) => group.avatarFile),
    ]
  },
}

const findLocation = async (source: TStoredImageSource, variables: TLookupVariables, credentials: TCoreCredentials) =>
  (await LOCATION_LOOKUPS[source](variables, credentials)).find((location) => location?.id === variables.fileId)

const imageMimeType = ({ detectedMimeType, detectedContentType }: StoredImageLocationFragment): string | null => {
  const detected = normalizeMimeType(detectedMimeType)
  const uploaded = normalizeMimeType(detectedContentType)
  if (isImageMimeType(detected)) return detected
  if (!detected && isImageMimeType(uploaded)) return uploaded
  return TEXT_MIME_TYPE.test(detected) && uploaded === SVG_MIME_TYPE ? SVG_MIME_TYPE : null
}

export const findStoredImage = async (source: TStoredImageSource, fileId: string, credentials: TCoreCredentials): Promise<TStoredImageFile | null> => {
  const location = await findLocation(source, { fileId, withPresignedURL: !imageBucket }, credentials)
  const mimeType = location && imageMimeType(location)
  return location?.storagePath && mimeType ? { source, fileId, storagePath: location.storagePath, mimeType, presignedURL: location.presignedURL } : null
}

const readFromBucket = async ({ storagePath, mimeType }: TStoredImageFile, size: TStoredImageSize): Promise<TImageContent | null> => {
  try {
    const image = await imageBucket?.read(storagePath, { allowResize: size === 'display' && RESIZABLE_MIME_TYPES.has(mimeType) })
    return image ? { body: image.body, mimeType: image.resizedMimeType ?? mimeType, resizeFailed: image.resizeFailed } : null
  } catch (error) {
    console.error('[stored-image] bucket read failed, falling back to the presigned URL:', error)
    return null
  }
}

const readFromPresignedUrl = async ({ source, fileId, mimeType, ...file }: TStoredImageFile, credentials: TCoreCredentials): Promise<TImageContent | null> => {
  const presignedURL = file.presignedURL ?? (imageBucket && (await findLocation(source, { fileId, withPresignedURL: true }, credentials))?.presignedURL)
  if (!presignedURL) return null

  const headers = isCoreUrl(presignedURL) ? coreCredentialHeaders(credentials) : undefined
  const response = await coreFetch(presignedURL.replaceAll('#', '%23'), { headers })
  if (response.status === 404) return null
  if (!response.ok || !response.body) throw new Error(`storage answered ${response.status}`)
  return { body: response.body, mimeType }
}

export const readStoredImage = async (file: TStoredImageFile, size: TStoredImageSize, credentials: TCoreCredentials): Promise<TImageContent | null> =>
  (await readFromBucket(file, size)) ?? readFromPresignedUrl(file, credentials)
