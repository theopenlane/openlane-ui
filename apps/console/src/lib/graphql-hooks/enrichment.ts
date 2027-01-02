import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useGraphQLClient } from '@/hooks/useGraphQLClient'
import {
  type EnrichmentsWithFilterQuery,
  type EnrichmentsWithFilterQueryVariables,
  type CreateEnrichmentMutation,
  type CreateEnrichmentMutationVariables,
  type UpdateEnrichmentMutation,
  type UpdateEnrichmentMutationVariables,
  type DeleteEnrichmentMutation,
  type DeleteEnrichmentMutationVariables,
  type EnrichmentQuery,
  type EnrichmentQueryVariables,
  type CreateBulkCsvEnrichmentMutation,
  type CreateBulkCsvEnrichmentMutationVariables,
  type UpdateBulkEnrichmentMutation,
  type UpdateBulkEnrichmentMutationVariables,
  type DeleteBulkEnrichmentMutation,
  type DeleteBulkEnrichmentMutationVariables,
} from '@repo/codegen/src/schema'
import { fetchGraphQLWithUpload } from '@/lib/fetchGraphql'
import { type TPagination } from '@theopenlane/ui/pagination-types'
import {
  GET_ALL_ENRICHMENTS,
  CREATE_ENRICHMENT,
  UPDATE_ENRICHMENT,
  DELETE_ENRICHMENT,
  ENRICHMENT,
  CREATE_CSV_BULK_ENRICHMENT,
  BULK_EDIT_ENRICHMENT,
  BULK_DELETE_ENRICHMENT,
} from '@repo/codegen/query/enrichment'

type GetAllEnrichmentsArgs = {
  where?: EnrichmentsWithFilterQueryVariables['where']
  orderBy?: EnrichmentsWithFilterQueryVariables['orderBy']
  pagination?: TPagination
  enabled?: boolean
}

export type EnrichmentsNode = NonNullable<NonNullable<NonNullable<EnrichmentsWithFilterQuery['enrichments']>['edges']>[number]>['node']

export type EnrichmentsNodeNonNull = NonNullable<EnrichmentsNode>

export const useEnrichmentsWithFilter = ({ where, orderBy, pagination, enabled = true }: GetAllEnrichmentsArgs) => {
  const { client } = useGraphQLClient()
  const queryResult = useQuery<EnrichmentsWithFilterQuery, unknown>({
    queryKey: ['enrichments', where, orderBy, pagination?.page, pagination?.pageSize],
    queryFn: async (): Promise<EnrichmentsWithFilterQuery> => {
      const result = await client.request<EnrichmentsWithFilterQuery>(GET_ALL_ENRICHMENTS, { where, orderBy, ...pagination?.query })
      return result
    },
    enabled,
  })

  const edges = queryResult.data?.enrichments?.edges ?? []

  const enrichmentsNodes: EnrichmentsNodeNonNull[] = edges.filter((edge) => edge != null).map((edge) => edge?.node as EnrichmentsNodeNonNull)

  return { ...queryResult, enrichmentsNodes }
}

export const useCreateEnrichment = () => {
  const { client } = useGraphQLClient()
  const queryClient = useQueryClient()
  return useMutation<CreateEnrichmentMutation, unknown, CreateEnrichmentMutationVariables>({
    mutationFn: async (variables) => client.request(CREATE_ENRICHMENT, variables),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['enrichments'] })
    },
  })
}

export const useUpdateEnrichment = () => {
  const { client } = useGraphQLClient()
  const queryClient = useQueryClient()
  return useMutation<UpdateEnrichmentMutation, unknown, UpdateEnrichmentMutationVariables>({
    mutationFn: async (variables) => client.request(UPDATE_ENRICHMENT, variables),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['enrichments'] })
    },
  })
}

export const useDeleteEnrichment = () => {
  const { client } = useGraphQLClient()
  const queryClient = useQueryClient()
  return useMutation<DeleteEnrichmentMutation, unknown, DeleteEnrichmentMutationVariables>({
    mutationFn: async (variables) => client.request(DELETE_ENRICHMENT, variables),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['enrichments'] })
    },
  })
}

export const useEnrichment = (enrichmentId?: EnrichmentQueryVariables['enrichmentId']) => {
  const { client } = useGraphQLClient()
  return useQuery<EnrichmentQuery, unknown>({
    queryKey: ['enrichments', enrichmentId],
    queryFn: async (): Promise<EnrichmentQuery> => {
      const result = await client.request(ENRICHMENT, { enrichmentId })
      return result as EnrichmentQuery
    },
    enabled: !!enrichmentId,
  })
}

export const useCreateBulkCSVEnrichment = () => {
  const { queryClient } = useGraphQLClient()
  return useMutation<CreateBulkCsvEnrichmentMutation, unknown, CreateBulkCsvEnrichmentMutationVariables>({
    mutationFn: async (variables) => fetchGraphQLWithUpload({ query: CREATE_CSV_BULK_ENRICHMENT, variables }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['enrichments'] })
    },
  })
}

export const useBulkEditEnrichment = () => {
  const { client, queryClient } = useGraphQLClient()
  return useMutation<UpdateBulkEnrichmentMutation, unknown, UpdateBulkEnrichmentMutationVariables>({
    mutationFn: async (variables) => client.request(BULK_EDIT_ENRICHMENT, variables),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['enrichments'] })
    },
  })
}

export const useBulkDeleteEnrichment = () => {
  const { client, queryClient } = useGraphQLClient()
  return useMutation<DeleteBulkEnrichmentMutation, unknown, DeleteBulkEnrichmentMutationVariables>({
    mutationFn: async (variables) => client.request(BULK_DELETE_ENRICHMENT, variables),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['enrichments'] })
    },
  })
}
