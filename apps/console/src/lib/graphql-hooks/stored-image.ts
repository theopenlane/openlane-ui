import { useCallback } from 'react'
import { queryOptions, useQueries, useQuery, type UseQueryResult } from '@tanstack/react-query'
import { type GraphQLClient } from 'graphql-request'
import { type GetAvatarFileContentsQuery, type GetAvatarFileContentsQueryVariables, type GetFileContentsQuery, type GetFileContentsQueryVariables } from '@repo/codegen/src/schema'
import { GET_AVATAR_FILE_CONTENTS, GET_FILE_CONTENTS } from '@repo/codegen/query/file'
import { useGraphQLClient } from '@/hooks/useGraphQLClient'
import { getNodes } from '@/lib/graphql-hooks/connection'
import { toBase64DataUri } from '@/lib/image-utils'
import { chunk, mapWithConcurrency } from '@/utils/async'
import { MAX_CONNECTION_RESULTS } from '@/constants/pagination'

const IMAGE_BATCH_SIZE = 10

const IMAGE_BATCH_CONCURRENCY = 3

const MISSING_IMAGE_STALE_TIME_MS = 15 * 60 * 1000 // 15min

const IMAGE_GC_TIME_MS = 30 * 60 * 1000 // 30min

export type TStoredImageSource = 'file' | 'avatar'

type TImageFile = { id: string; base64?: string | null } | null | undefined

type TPendingImage = { fileId: string; resolve: (imageUrl: string | null) => void; reject: (reason: unknown) => void }

const toImageUrlEntries = (files: TImageFile[]) => files.flatMap((file): [string, string][] => (file?.base64 ? [[file.id, toBase64DataUri(file.base64)]] : []))

const loadFileImages = async (client: GraphQLClient, fileIds: string[]) => {
  const { files } = await client.request<GetFileContentsQuery, GetFileContentsQueryVariables>(GET_FILE_CONTENTS, { where: { idIn: fileIds }, first: fileIds.length })
  return new Map(toImageUrlEntries(getNodes(files)))
}

const loadAvatarImages = async (client: GraphQLClient, fileIds: string[]) => {
  const { orgMemberships, groups } = await client.request<GetAvatarFileContentsQuery, GetAvatarFileContentsQueryVariables>(GET_AVATAR_FILE_CONTENTS, { fileIds, first: MAX_CONNECTION_RESULTS })
  return new Map([...toImageUrlEntries(getNodes(orgMemberships).map((membership) => membership.user.avatarFile)), ...toImageUrlEntries(getNodes(groups).map((group) => group.avatarFile))])
}

const createImageBatcher = (loadImages: (client: GraphQLClient, fileIds: string[]) => Promise<Map<string, string>>) => {
  let pendingImages: TPendingImage[] = []

  const loadBatch = async (client: GraphQLClient, batch: TPendingImage[]) => {
    try {
      const imageUrls = await loadImages(
        client,
        batch.map(({ fileId }) => fileId),
      )
      batch.forEach(({ fileId, resolve }) => resolve(imageUrls.get(fileId) ?? null))
    } catch (error) {
      batch.forEach(({ reject }) => reject(error))
    }
  }

  const flush = (client: GraphQLClient) => {
    const batches = chunk(pendingImages, IMAGE_BATCH_SIZE)
    pendingImages = []
    void mapWithConcurrency(batches, IMAGE_BATCH_CONCURRENCY, (batch) => loadBatch(client, batch))
  }

  return (client: GraphQLClient, fileId: string) =>
    new Promise<string | null>((resolve, reject) => {
      if (pendingImages.length === 0) setTimeout(() => flush(client), 0)
      pendingImages.push({ fileId, resolve, reject })
    })
}

const IMAGE_FETCHERS: Record<TStoredImageSource, (client: GraphQLClient, fileId: string) => Promise<string | null>> = {
  file: createImageBatcher(loadFileImages),
  avatar: createImageBatcher(loadAvatarImages),
}

const storedImageQuery = (client: GraphQLClient, source: TStoredImageSource, fileId: string) =>
  queryOptions({
    queryKey: ['storedImage', source, fileId],
    queryFn: () => IMAGE_FETCHERS[source](client, fileId),
    staleTime: ({ state }) => (state.data ? Infinity : MISSING_IMAGE_STALE_TIME_MS),
    gcTime: IMAGE_GC_TIME_MS,
    placeholderData: undefined,
  })

export type TStoredImage = { src?: string; isLoading: boolean }

export const useStoredImage = (source: TStoredImageSource, fileId?: string | null, fallbackUrl?: string | null): TStoredImage => {
  const { client } = useGraphQLClient()
  const { data, isPending } = useQuery({ ...storedImageQuery(client, source, fileId ?? ''), enabled: !!fileId })
  if (fileId && isPending) return { isLoading: true }
  return { src: data ?? fallbackUrl ?? undefined, isLoading: false }
}

export const useStoredImageSrc = (source: TStoredImageSource, fileId?: string | null, fallbackUrl?: string | null): string | undefined => useStoredImage(source, fileId, fallbackUrl).src

export const useStoredFileUrl = (fileId?: string | null): string | undefined => useStoredImageSrc('file', fileId)

export const useLoadStoredFileUrl = () => {
  const { client, queryClient } = useGraphQLClient()
  return async (fileId?: string | null): Promise<string | null> => (fileId ? queryClient.fetchQuery(storedImageQuery(client, 'file', fileId)) : null)
}

export type TStoredImages = { urls: Record<string, string>; isLoading: boolean }

export const useStoredImages = (source: TStoredImageSource, fileIds: string[]): TStoredImages => {
  const { client } = useGraphQLClient()
  const combine = useCallback(
    (results: UseQueryResult<string | null>[]): TStoredImages => ({
      urls: Object.fromEntries(results.flatMap((result, index): [string, string][] => (result.data ? [[fileIds[index], result.data]] : []))),
      isLoading: results.some((result) => result.isPending),
    }),
    [fileIds],
  )
  return useQueries({ queries: fileIds.map((fileId) => storedImageQuery(client, source, fileId)), combine })
}
