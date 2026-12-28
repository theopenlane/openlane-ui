import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { type GraphQLClient } from 'graphql-request'
import { type GetFileDownloadUrlQuery, type GetFileDownloadUrlQueryVariables } from '@repo/codegen/src/schema'
import { GET_FILE_DOWNLOAD_URL } from '@repo/codegen/query/file'
import { openlaneAPIUrl } from '@repo/dally/auth'
import { useGraphQLClient } from '@/hooks/useGraphQLClient'
import { currentAccessToken } from '@/lib/graphqlClient'
import { SessionUnavailableError } from '@/lib/auth/utils/session-health'
import { getIsSessionInvalid } from '@/lib/auth/utils/session-status'
import { useNotification } from '@/hooks/useNotification'
import { downloadFile } from '@/utils/downloadFile'
import { parseErrorMessage, UserFacingError } from '@/utils/graphQlErrorMatcher'

const FILE_LINK_PREFIX = `${openlaneAPIUrl}/v1/storage/files/`

const STALLED_TRANSFER_MS = 30_000 // 30s

const MAX_SESSION_RETRIES = 3

const REFRESHABLE_STATUSES = new Set([401, 403])

const STATUS_MESSAGES = new Map([
  [401, 'Your session could not be verified. Please sign in again.'],
  [403, 'You do not have access to this file.'],
  [404, 'This file is no longer available.'],
])

const UNAVAILABLE_MESSAGE = 'The file could not be loaded. Please try again later.'
const STALLED_MESSAGE = 'The file stopped loading. Check your connection and try again.'

export class StoredFileError extends UserFacingError {
  constructor(readonly status: number) {
    super(STATUS_MESSAGES.get(status) ?? UNAVAILABLE_MESSAGE)
  }
}

export const isRefusedStoredFile = (error: Error): boolean => error instanceof StoredFileError && error.status < 500

type TStoredFile = { id: string; downloadURL?: string | null }

export type TDownloadableFile = TStoredFile & { providedFileName: string }

const storedFileBlobKey = (fileId: string) => ['storedFileBlob', fileId]

const requestStoredFile = async (downloadURL: string, signal: AbortSignal) => {
  if (!downloadURL.startsWith(FILE_LINK_PREFIX)) return fetch(downloadURL, { signal })

  return fetch(downloadURL, { headers: { Authorization: `Bearer ${await currentAccessToken()}` }, signal })
}

type TRequestLink = (signal: AbortSignal) => Promise<string | null | undefined>

const requestFileLink =
  (client: GraphQLClient, fileId: string): TRequestLink =>
  async (signal) => {
    const { file } = await client.request<GetFileDownloadUrlQuery, GetFileDownloadUrlQueryVariables>({ document: GET_FILE_DOWNLOAD_URL, variables: { fileId }, signal })
    return file.downloadURL
  }

const requestWithFreshLink = async (requestLink: TRequestLink, signal: AbortSignal) => {
  const downloadURL = await requestLink(signal)
  if (!downloadURL) throw new UserFacingError(UNAVAILABLE_MESSAGE)
  return requestStoredFile(downloadURL, signal)
}

const createStallGuard = (cancelSignal: AbortSignal) => {
  const controller = new AbortController()
  const cancel = () => controller.abort(cancelSignal.reason)
  let timer: ReturnType<typeof setTimeout>

  const release = () => {
    clearTimeout(timer)
    cancelSignal.removeEventListener('abort', cancel)
  }
  const keepAlive = () => {
    clearTimeout(timer)
    timer = setTimeout(() => controller.abort(new UserFacingError(STALLED_MESSAGE)), STALLED_TRANSFER_MS)
  }

  cancelSignal.addEventListener('abort', cancel)
  keepAlive()

  return { signal: controller.signal, keepAlive, release }
}

const readBlob = async (response: Response, onChunk: () => void) => {
  const reader = response.body?.getReader()
  if (!reader) return response.blob()

  const chunks: Uint8Array<ArrayBuffer>[] = []
  for (let chunk = await reader.read(); !chunk.done; chunk = await reader.read()) {
    chunks.push(chunk.value)
    onChunk()
  }

  return new Blob(chunks, { type: response.headers.get('content-type') ?? '' })
}

export const loadStoredFile = async (downloadURL: string | null | undefined, requestLink: TRequestLink, cancelSignal: AbortSignal): Promise<Blob> => {
  const { signal, keepAlive, release } = createStallGuard(cancelSignal)

  try {
    const firstResponse = downloadURL ? await requestStoredFile(downloadURL, signal) : null
    const response = firstResponse && !REFRESHABLE_STATUSES.has(firstResponse.status) ? firstResponse : await requestWithFreshLink(requestLink, signal)
    if (!response.ok) throw new StoredFileError(response.status)
    return await readBlob(response, keepAlive)
  } catch (error) {
    if (signal.aborted) throw signal.reason
    if (error instanceof TypeError) throw new UserFacingError(UNAVAILABLE_MESSAGE, { cause: error })
    throw error
  } finally {
    release()
  }
}

const storedFileQueryOptions = (client: GraphQLClient, file: TStoredFile) => ({
  queryFn: ({ signal }: { signal: AbortSignal }) => loadStoredFile(file.downloadURL, requestFileLink(client, file.id), signal),
  gcTime: 0,
  retry: (failureCount: number, error: Error) => error instanceof SessionUnavailableError && !getIsSessionInvalid() && failureCount < MAX_SESSION_RETRIES,
})

export const useStoredFileBlob = (file: TStoredFile) => {
  const { client } = useGraphQLClient()

  return useQuery({
    ...storedFileQueryOptions(client, file),
    queryKey: storedFileBlobKey(file.id),
    staleTime: Infinity,
    placeholderData: undefined,
  })
}

export const useDownloadStoredFiles = () => {
  const { client } = useGraphQLClient()
  const queryClient = useQueryClient()
  const { errorNotification } = useNotification()

  return useMutation({
    mutationFn: async (files: TDownloadableFile[]) => {
      for (const file of files) {
        try {
          const blob =
            queryClient.getQueryData<Blob>(storedFileBlobKey(file.id)) ?? (await queryClient.fetchQuery<Blob>({ ...storedFileQueryOptions(client, file), queryKey: ['storedFileDownload', file.id] }))
          downloadFile([blob], file.providedFileName, blob.type)
        } catch (error) {
          errorNotification({ title: `Could not download ${file.providedFileName}`, description: parseErrorMessage(error) })
        }
      }
    },
  })
}
