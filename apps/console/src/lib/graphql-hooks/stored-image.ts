import { useCallback } from 'react'
import { type QueryCache, QueryObserver, queryOptions, useQueries, useQuery, type UseQueryResult } from '@tanstack/react-query'
import { type GraphQLClient } from 'graphql-request'
import { type GetAvatarDownloadLinksQuery, type GetAvatarDownloadLinksQueryVariables, type GetFileDownloadLinksQuery, type GetFileDownloadLinksQueryVariables } from '@repo/codegen/src/schema'
import { GET_AVATAR_DOWNLOAD_LINKS, GET_FILE_DOWNLOAD_LINKS } from '@repo/codegen/query/file'
import { useGraphQLClient } from '@/hooks/useGraphQLClient'
import { getNodes } from '@/lib/graphql-hooks/connection'
import { loadStoredFile, StoredFileError } from '@/lib/graphql-hooks/stored-file'
import { chunk, createConcurrencyLimiter, mapWithConcurrency } from '@/utils/async'
import { MAX_CONNECTION_RESULTS } from '@/constants/pagination'

const AVATAR_BATCH_SIZE = 10

const LINK_BATCH_CONCURRENCY = 3

const MAX_CONCURRENT_DOWNLOADS = 6

const MISSING_IMAGE_STALE_TIME_MS = 15 * 60 * 1000 // 15min

const IMAGE_GC_TIME_MS = 30 * 60 * 1000 // 30min

const SVG_SNIFF_BYTES = 4096

const MISSING_IMAGE_STATUSES = new Set([403, 404])

const STORED_IMAGE_QUERY_ROOT = 'storedImage'

export type TStoredImageSource = 'file' | 'avatar'

type TLinkedFile = { id: string; downloadURL?: string | null } | null | undefined

type TPendingLink = { fileId: string; resolve: (downloadURL: string | null) => void; reject: (reason: unknown) => void }

const toLinkEntries = (files: TLinkedFile[]) => files.flatMap((file): [string, string][] => (file?.downloadURL ? [[file.id, file.downloadURL]] : []))

type TRequestLinks = (client: GraphQLClient, fileIds: string[], signal?: AbortSignal) => Promise<Map<string, string>>

const requestFileLinks: TRequestLinks = async (client, fileIds, signal) => {
  const { files } = await client.request<GetFileDownloadLinksQuery, GetFileDownloadLinksQueryVariables>({
    document: GET_FILE_DOWNLOAD_LINKS,
    variables: { where: { idIn: fileIds }, first: fileIds.length },
    signal,
  })
  return new Map(toLinkEntries(getNodes(files)))
}

const requestAvatarLinks: TRequestLinks = async (client, fileIds, signal) => {
  const { orgMemberships, organizations, groups } = await client.request<GetAvatarDownloadLinksQuery, GetAvatarDownloadLinksQueryVariables>({
    document: GET_AVATAR_DOWNLOAD_LINKS,
    variables: { fileIds, first: MAX_CONNECTION_RESULTS },
    signal,
  })
  return new Map(
    toLinkEntries([
      ...getNodes(orgMemberships).map((membership) => membership.user.avatarFile),
      ...getNodes(organizations).map((organization) => organization.avatarFile),
      ...getNodes(groups).map((group) => group.avatarFile),
    ]),
  )
}

const createLinkBatcher = (requestLinks: TRequestLinks, batchSize: number) => {
  let pendingLinks: TPendingLink[] = []

  const loadBatch = async (client: GraphQLClient, batch: TPendingLink[]) => {
    try {
      const links = await requestLinks(client, Array.from(new Set(batch.map(({ fileId }) => fileId))))
      batch.forEach(({ fileId, resolve }) => resolve(links.get(fileId) ?? null))
    } catch (error) {
      batch.forEach(({ reject }) => reject(error))
    }
  }

  const flush = (client: GraphQLClient) => {
    const batches = chunk(pendingLinks, batchSize)
    pendingLinks = []
    void mapWithConcurrency(batches, LINK_BATCH_CONCURRENCY, (batch) => loadBatch(client, batch))
  }

  return (client: GraphQLClient, fileId: string) =>
    new Promise<string | null>((resolve, reject) => {
      if (pendingLinks.length === 0) setTimeout(() => flush(client), 0)
      pendingLinks.push({ fileId, resolve, reject })
    })
}

const IMAGE_SOURCES = {
  file: { requestLinks: requestFileLinks, queueLink: createLinkBatcher(requestFileLinks, MAX_CONNECTION_RESULTS) },
  avatar: { requestLinks: requestAvatarLinks, queueLink: createLinkBatcher(requestAvatarLinks, AVATAR_BATCH_SIZE) },
} satisfies Record<TStoredImageSource, { requestLinks: TRequestLinks; queueLink: ReturnType<typeof createLinkBatcher> }>

const limitDownloads = createConcurrencyLimiter(MAX_CONCURRENT_DOWNLOADS)

const revokingCaches = new WeakSet<QueryCache>()

const revokeImagesOnRemoval = (cache: QueryCache) => {
  if (revokingCaches.has(cache)) return
  revokingCaches.add(cache)
  cache.subscribe(({ type, query }) => {
    if (type === 'removed' && query.queryKey[0] === STORED_IMAGE_QUERY_ROOT && typeof query.state.data === 'string') URL.revokeObjectURL(query.state.data)
  })
}

const withImageType = async (blob: Blob): Promise<Blob> => {
  if (blob.type.startsWith('image/')) return blob
  const start = await blob.slice(0, SVG_SNIFF_BYTES).text()
  return /<svg[\s>]/i.test(start) ? blob.slice(0, blob.size, 'image/svg+xml') : blob
}

const loadImageBlob = async (client: GraphQLClient, source: TStoredImageSource, fileId: string, signal: AbortSignal): Promise<Blob | null> => {
  const { requestLinks, queueLink } = IMAGE_SOURCES[source]
  const downloadURL = await queueLink(client, fileId)
  if (!downloadURL) return null

  const requestFreshLink = async (refreshSignal: AbortSignal) => (await requestLinks(client, [fileId], refreshSignal)).get(fileId)

  try {
    return await withImageType(await limitDownloads(() => loadStoredFile(downloadURL, requestFreshLink, signal), signal))
  } catch (error) {
    if (error instanceof StoredFileError && MISSING_IMAGE_STATUSES.has(error.status)) return null
    throw error
  }
}

const storedImageQuery = (client: GraphQLClient, source: TStoredImageSource, fileId: string) =>
  queryOptions({
    queryKey: [STORED_IMAGE_QUERY_ROOT, source, fileId],
    queryFn: async ({ client: queryClient, signal }) => {
      const blob = await loadImageBlob(client, source, fileId, signal)
      signal.throwIfAborted()
      if (!blob) return null
      revokeImagesOnRemoval(queryClient.getQueryCache())
      return URL.createObjectURL(blob)
    },
    staleTime: ({ state }) => (state.data ? 'static' : MISSING_IMAGE_STALE_TIME_MS),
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
  return async (fileId?: string | null): Promise<string | null> => {
    if (!fileId) return null
    const query = storedImageQuery(client, 'file', fileId)
    const releaseImage = new QueryObserver(queryClient, query).subscribe(() => {})
    try {
      return await queryClient.fetchQuery(query)
    } finally {
      releaseImage()
    }
  }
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
