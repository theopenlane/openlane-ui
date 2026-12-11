import { queryOptions, useQuery } from '@tanstack/react-query'
import { type GraphQLClient } from 'graphql-request'
import { type GetFileContentsQuery, type GetFileContentsQueryVariables } from '@repo/codegen/src/schema'
import { GET_FILE_CONTENTS } from '@repo/codegen/query/file'
import { useGraphQLClient } from '@/hooks/useGraphQLClient'
import { getNodes } from '@/lib/graphql-hooks/connection'
import { getVendorLogoUrl } from '@/lib/vendor-logo'
import { chunk } from '@/utils/async'

const LOGO_BATCH_SIZE = 10

const MISSING_LOGO_STALE_TIME_MS = 60 * 1000 // 1min

type TPendingLogo = { fileId: string; resolve: (logoUrl: string | null) => void; reject: (reason: unknown) => void }

let pendingLogos: TPendingLogo[] = []

const loadLogoBatch = async (client: GraphQLClient, batch: TPendingLogo[]) => {
  try {
    const fileIds = batch.map(({ fileId }) => fileId)
    const { files } = await client.request<GetFileContentsQuery, GetFileContentsQueryVariables>(GET_FILE_CONTENTS, { where: { idIn: fileIds }, first: fileIds.length })
    const logoUrls = new Map(getNodes(files).map((file) => [file.id, getVendorLogoUrl(file)]))
    batch.forEach(({ fileId, resolve }) => resolve(logoUrls.get(fileId) ?? null))
  } catch (error) {
    batch.forEach(({ reject }) => reject(error))
  }
}

const flushPendingLogos = (client: GraphQLClient) => {
  const batches = chunk(pendingLogos, LOGO_BATCH_SIZE)
  pendingLogos = []
  batches.forEach((batch) => void loadLogoBatch(client, batch))
}

const fetchLogoUrl = (client: GraphQLClient, fileId: string) =>
  new Promise<string | null>((resolve, reject) => {
    if (pendingLogos.length === 0) setTimeout(() => flushPendingLogos(client), 0)
    pendingLogos.push({ fileId, resolve, reject })
  })

const vendorLogoQuery = (client: GraphQLClient, logoFileId: string) =>
  queryOptions({
    queryKey: ['vendorLogo', logoFileId],
    queryFn: () => fetchLogoUrl(client, logoFileId),
    staleTime: ({ state }) => (state.data ? Infinity : MISSING_LOGO_STALE_TIME_MS),
    gcTime: Infinity,
    placeholderData: undefined,
  })

export const useVendorLogoUrl = (logoFileId?: string | null): string | undefined => {
  const { client } = useGraphQLClient()
  const { data } = useQuery({ ...vendorLogoQuery(client, logoFileId ?? ''), enabled: !!logoFileId })
  return data ?? undefined
}

export const useLoadVendorLogoUrl = () => {
  const { client, queryClient } = useGraphQLClient()
  return async (logoFileId?: string | null): Promise<string | null> => (logoFileId ? queryClient.fetchQuery(vendorLogoQuery(client, logoFileId)) : null)
}
