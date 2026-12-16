import { useMemo } from 'react'
import { type InfiniteData, type QueryClient, type QueryKey, useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useGraphQLClient } from '@/hooks/useGraphQLClient'
import { EVIDENCE_REQUESTED_OR_MISSING_STATUSES } from '@/lib/enums/evidence'
import {
  CREATE_EVIDENCE,
  DELETE_EVIDENCE,
  GET_ALL_EVIDENCES,
  GET_EVIDENCE,
  GET_EVIDENCE_FILES_BY_ID,
  GET_EVIDENCE_FILES_PAGINATED,
  GET_EVIDENCE_LIST,
  GET_EVIDENCE_LIST_LIGHT,
  GET_FIRST_FIVE_EVIDENCES_BY_STATUS,
  GET_RENEW_EVIDENCE,
  UPDATE_EVIDENCE,
  GET_EVIDENCE_COUNTS_BY_STATUS_BY_PROGRAM_ID,
  GET_EVIDENCE_COUNTS_BY_STATUS_ALL_PROGRAMS,
  GET_EVIDENCE_SUGGESTED_ACTIONS,
  GET_EVIDENCE_STATUS_COUNT,
  GET_EVIDENCE_COMMENTS,
  UPDATE_EVIDENCE_COMMENT,
  CREATE_CSV_BULK_EVIDENCE,
  BULK_DELETE_EVIDENCE,
  BULK_EDIT_EVIDENCE,
  GET_EVIDENCES_WITH_FILE_IDS,
} from '@repo/codegen/query/evidence'
import {
  type CreateEvidenceMutation,
  type CreateEvidenceMutationVariables,
  type CreateEvidenceInput,
  type EvidenceWhereInput,
  type FileOrder,
  type GetAllEvidencesQuery,
  type GetEvidenceFilesPaginatedQuery,
  type GetEvidenceQuery,
  type InputMaybe,
  type UpdateEvidenceMutation,
  type UpdateEvidenceMutationVariables,
  type DeleteEvidenceMutation,
  type DeleteEvidenceMutationVariables,
  type GetRenewEvidenceQuery,
  type GetRenewEvidenceQueryVariables,
  type GetEvidenceListQuery,
  type GetEvidenceListLightQuery,
  type EvidenceOrder,
  type Evidence,
  type GetEvidencesByStatusQuery,
  type GetEvidenceFilesByIdQuery,
  type GetEvidenceCountsByStatusAllProgramsQuery,
  type GetEvidenceCountsByStatusByProgramIdQuery,
  type EvidenceSuggestedActionsQuery,
  type GetEvidenceStatusCountQuery,
  type GetEvidenceCommentsQuery,
  type GetEvidenceCommentsQueryVariables,
  type UpdateEvidenceCommentMutation,
  type UpdateEvidenceCommentMutationVariables,
  type CreateBulkCsvEvidenceMutation,
  type CreateBulkCsvEvidenceMutationVariables,
  type DeleteBulkEvidenceMutation,
  type DeleteBulkEvidenceMutationVariables,
  type UpdateBulkEvidenceMutation,
  type UpdateBulkEvidenceMutationVariables,
  type GetEvidencesWithFileIdsQuery,
  type GetEvidencesWithFileIdsQueryVariables,
} from '@repo/codegen/src/schema'
import { fetchGraphQLWithUpload } from '../fetchGraphql'
import { PROGRAM_SUBMITTED_EVIDENCE_COUNT_KEY } from '@/lib/graphql-hooks/program'
import { type TPagination } from '@theopenlane/ui/pagination-types'
import { ObjectTypes } from '@repo/codegen/src/type-names'
import { useObjectTypeAccess } from '@/lib/subscription-plan/hooks/use-module-access'
import { isEvidenceAssociationsQuery } from '@/lib/graphql-hooks/evidence-association-keys'
import { invalidateCreateEdgeTargets, invalidateEdgeTargetsByInputName, invalidateEdgeUpdateTargets } from '@/components/shared/object-association/object-association-config'

const EVIDENCE_EDGE_INPUT_NAMES = [
  'controlIDs',
  'subcontrolIDs',
  'controlObjectiveIDs',
  'controlImplementationIDs',
  'programIDs',
  'taskIDs',
  'internalPolicyIDs',
  'procedureIDs',
  'scanIDs',
] as const satisfies readonly (keyof CreateEvidenceInput)[]

const invalidateEvidenceQueries = (queryClient: QueryClient) => {
  queryClient.invalidateQueries({ queryKey: ['evidences'] })
  queryClient.invalidateQueries({ predicate: isEvidenceAssociationsQuery }, { cancelRefetch: false })
  queryClient.invalidateQueries({ queryKey: PROGRAM_SUBMITTED_EVIDENCE_COUNT_KEY }, { cancelRefetch: false })
}

const invalidateEvidenceFileQueries = (queryClient: QueryClient) => {
  queryClient.invalidateQueries({ queryKey: ['evidenceFiles'] })
  queryClient.invalidateQueries({ queryKey: ['getFiles'] })
  invalidateEvidenceQueries(queryClient)
}

export const useCreateEvidence = () => {
  const { queryClient } = useGraphQLClient()
  return useMutation<CreateEvidenceMutation, unknown, CreateEvidenceMutationVariables>({
    mutationFn: async (variables) => fetchGraphQLWithUpload({ query: CREATE_EVIDENCE, variables }),
    onSuccess: (_, { input }) => {
      invalidateCreateEdgeTargets(input, queryClient)
      invalidateEvidenceFileQueries(queryClient)
    },
  })
}

export const useGetAllEvidences = (where?: EvidenceWhereInput) => {
  const { client } = useGraphQLClient()

  const queryResult = useQuery<GetAllEvidencesQuery>({
    queryKey: ['evidences', where],
    queryFn: async () => client.request<GetAllEvidencesQuery>(GET_ALL_EVIDENCES, { where }),
  })

  const files = queryResult.data?.evidences?.edges?.map((edge) => edge?.node) ?? []

  const paginationMeta = {
    totalCount: queryResult.data?.evidences?.totalCount ?? 0,
    pageInfo: queryResult.data?.evidences?.pageInfo,
    isLoading: queryResult.isLoading,
  }

  return {
    ...queryResult,
    files,
    paginationMeta,
  }
}

export const useGetEvidenceById = (evidenceId?: string | null) => {
  const { client } = useGraphQLClient()

  return useQuery<GetEvidenceQuery, unknown>({
    queryKey: ['evidences', evidenceId],
    queryFn: async () => client.request(GET_EVIDENCE, { evidenceId }),
    enabled: !!evidenceId,
    placeholderData: undefined,
  })
}

export const useGetRenewEvidenceById = (evidenceId?: string | null, enabled: boolean = true) => {
  const { client } = useGraphQLClient()

  const queryResult = useQuery<GetRenewEvidenceQuery, GetRenewEvidenceQueryVariables>({
    queryKey: ['getRenewEvidenceById', evidenceId],
    queryFn: async () => client.request(GET_RENEW_EVIDENCE, { evidenceId }),
    enabled: enabled && !!evidenceId,
    placeholderData: undefined,
  })

  const evidence = queryResult.data?.evidence

  return {
    ...queryResult,
    evidence,
  }
}

type EvidencePaginationArgs = {
  evidenceId?: string | null
  orderBy?: InputMaybe<Array<FileOrder> | FileOrder>
  pagination?: TPagination
}

export const useGetEvidenceWithFilesPaginated = ({ evidenceId, orderBy, pagination }: EvidencePaginationArgs) => {
  const { client } = useGraphQLClient()

  const queryResult = useQuery<GetEvidenceFilesPaginatedQuery, unknown>({
    queryKey: ['evidenceFiles', evidenceId, orderBy, pagination?.page, pagination?.pageSize],
    queryFn: async () =>
      client.request(GET_EVIDENCE_FILES_PAGINATED, {
        evidenceId,
        orderBy,
        ...pagination?.query,
      }),
    enabled: !!evidenceId,
  })

  const evidence = queryResult.data?.evidence
  const files = evidence?.files?.edges?.map((edge) => edge?.node) ?? []
  const pageInfo = evidence?.files?.pageInfo
  const totalCount = evidence?.files?.totalCount

  return {
    ...queryResult,
    evidence,
    files,
    pageInfo,
    totalCount,
  }
}

export const useUpdateEvidence = () => {
  const { client } = useGraphQLClient()
  const queryClient = useQueryClient()

  return useMutation<UpdateEvidenceMutation, unknown, UpdateEvidenceMutationVariables>({
    mutationFn: async (variables) => client.request(UPDATE_EVIDENCE, variables),
    onSuccess: (_, { input }) => {
      invalidateEvidenceFileQueries(queryClient)
      invalidateEdgeUpdateTargets(input, queryClient)
    },
  })
}

export const useUploadEvidenceFiles = () => {
  const { queryClient } = useGraphQLClient()

  return useMutation<UpdateEvidenceMutation, unknown, UpdateEvidenceMutationVariables>({
    mutationFn: async (variables) => fetchGraphQLWithUpload({ query: UPDATE_EVIDENCE, variables }),
    onSuccess: (_, { input }) => {
      invalidateEdgeUpdateTargets(input, queryClient)
      invalidateEvidenceFileQueries(queryClient)
    },
  })
}

export const useDeleteEvidence = () => {
  const { client } = useGraphQLClient()
  const queryClient = useQueryClient()

  return useMutation<DeleteEvidenceMutation, unknown, DeleteEvidenceMutationVariables>({
    mutationFn: (variables) => client.request(DELETE_EVIDENCE, variables),
    onSuccess: () => {
      invalidateEdgeTargetsByInputName(EVIDENCE_EDGE_INPUT_NAMES, queryClient)
      invalidateEvidenceQueries(queryClient)
    },
  })
}

type TGetEvidenceListProps = {
  orderBy?: EvidenceOrder | EvidenceOrder[]
  pagination?: TPagination
  where?: EvidenceWhereInput
  enabled?: boolean
}

export const useGetEvidenceList = ({ orderBy, pagination, where, enabled = true }: TGetEvidenceListProps) => {
  const { client } = useGraphQLClient()

  const queryResult = useQuery<GetEvidenceListQuery, unknown>({
    queryKey: ['evidences', orderBy, pagination?.page, pagination?.pageSize, where],
    queryFn: async () =>
      client.request(GET_EVIDENCE_LIST, {
        where,
        orderBy,
        ...pagination?.query,
      }),
    enabled,
  })

  const evidences = (queryResult.data?.evidences?.edges?.map((edge) => edge?.node) ?? []) as Evidence[]

  const paginationMeta = {
    totalCount: queryResult.data?.evidences?.totalCount ?? 0,
    pageInfo: queryResult.data?.evidences?.pageInfo,
    isLoading: queryResult.isLoading,
  }
  return {
    ...queryResult,
    evidences,
    paginationMeta,
  }
}

type EvidenceLightEdge = NonNullable<NonNullable<GetEvidenceListLightQuery['evidences']['edges']>[number]>
export type EvidenceLight = NonNullable<EvidenceLightEdge['node']>

export const useGetEvidenceListLight = ({ orderBy, pagination, where, enabled = true }: TGetEvidenceListProps) => {
  const { client } = useGraphQLClient()

  const queryResult = useQuery<GetEvidenceListLightQuery, unknown>({
    queryKey: ['evidences', 'light', orderBy, pagination?.page, pagination?.pageSize, where],
    queryFn: async () =>
      client.request(GET_EVIDENCE_LIST_LIGHT, {
        where,
        orderBy,
        ...pagination?.query,
      }),
    enabled,
  })

  const evidences = (queryResult.data?.evidences?.edges?.map((edge) => edge?.node) ?? []).filter((node): node is EvidenceLight => !!node)

  const paginationMeta = {
    totalCount: queryResult.data?.evidences?.totalCount ?? 0,
    pageInfo: queryResult.data?.evidences?.pageInfo,
    isLoading: queryResult.isLoading,
  }
  return {
    ...queryResult,
    evidences,
    paginationMeta,
  }
}

type TGetEvidenceListLightInfiniteProps = {
  orderBy?: EvidenceOrder | EvidenceOrder[]
  where?: EvidenceWhereInput
  pageSize: number
  enabled?: boolean
}

export const useGetEvidenceListLightInfinite = ({ orderBy, where, pageSize, enabled = true }: TGetEvidenceListLightInfiniteProps) => {
  const { client } = useGraphQLClient()
  const { hasAccess, isLoading: isAccessLoading } = useObjectTypeAccess(ObjectTypes.EVIDENCE)

  const queryResult = useInfiniteQuery<GetEvidenceListLightQuery, Error, InfiniteData<GetEvidenceListLightQuery>, QueryKey, string | null>({
    initialPageParam: null,
    queryKey: ['evidences', 'light', 'infinite', where, orderBy, pageSize],
    queryFn: async ({ pageParam }) => client.request<GetEvidenceListLightQuery>(GET_EVIDENCE_LIST_LIGHT, { where, orderBy, first: pageSize, after: pageParam }),
    getNextPageParam: (lastPage, _allPages, _lastPageParam, allPageParams) => {
      const pageInfo = lastPage.evidences?.pageInfo
      const nextCursor = pageInfo?.endCursor ?? null

      if (!pageInfo?.hasNextPage || nextCursor === null || allPageParams.includes(nextCursor)) {
        return undefined
      }

      return nextCursor
    },
    enabled: enabled && hasAccess,
  })

  const data = hasAccess ? queryResult.data : undefined

  const evidences: EvidenceLight[] = useMemo(() => data?.pages.flatMap((page) => (page.evidences?.edges ?? []).map((edge) => edge?.node).filter((node): node is EvidenceLight => !!node)) ?? [], [data])

  const totalCount = data?.pages[0]?.evidences?.totalCount ?? 0

  return {
    evidences,
    totalCount,
    isPending: hasAccess ? queryResult.isPending : isAccessLoading,
    error: hasAccess ? queryResult.error : null,
    hasNextPage: hasAccess && queryResult.hasNextPage,
    isFetchingNextPage: queryResult.isFetchingNextPage,
    fetchNextPage: queryResult.fetchNextPage,
  }
}

export type TEvidenceCountsByStatus = Pick<GetEvidenceCountsByStatusAllProgramsQuery, keyof GetEvidenceCountsByStatusAllProgramsQuery & keyof GetEvidenceCountsByStatusByProgramIdQuery>

export const useGetEvidenceCountsByStatus = (programId?: string | null) => {
  const { client } = useGraphQLClient()

  return useQuery<TEvidenceCountsByStatus, unknown>({
    queryKey: ['evidences', 'counts', programId],
    queryFn: async () => {
      if (programId) return client.request(GET_EVIDENCE_COUNTS_BY_STATUS_BY_PROGRAM_ID, { programId })
      return client.request(GET_EVIDENCE_COUNTS_BY_STATUS_ALL_PROGRAMS)
    },
  })
}

type TGetFirstFiveEvidenceByStatusProps = {
  where?: EvidenceWhereInput
}

export const useGetFirstFiveEvidencesByStatus = ({ where }: TGetFirstFiveEvidenceByStatusProps) => {
  const { client } = useGraphQLClient()

  return useQuery<GetEvidencesByStatusQuery, unknown>({
    queryKey: ['evidences', where],
    queryFn: async () => client.request(GET_FIRST_FIVE_EVIDENCES_BY_STATUS, { where }),
  })
}

export const useGetEvidenceFilesById = (evidenceId?: string | null) => {
  const { client } = useGraphQLClient()

  return useQuery<GetEvidenceFilesByIdQuery, unknown>({
    queryKey: ['evidences', 'files', evidenceId],
    queryFn: async () => client.request(GET_EVIDENCE_FILES_BY_ID, { evidenceId }),
    enabled: !!evidenceId,
  })
}

export const useEvidenceSuggestedActions = () => {
  const { client } = useGraphQLClient()

  return useQuery<EvidenceSuggestedActionsQuery, unknown>({
    queryKey: ['evidences', 'suggested-actions'],
    queryFn: async () => client.request(GET_EVIDENCE_SUGGESTED_ACTIONS),
    refetchOnWindowFocus: false,
  })
}

export const useGetEvidenceRequestedOrMissingCount = () => {
  const { client } = useGraphQLClient()

  const queryResult = useQuery<GetEvidenceStatusCountQuery, unknown>({
    queryKey: ['evidences', 'statusCount', EVIDENCE_REQUESTED_OR_MISSING_STATUSES],
    queryFn: async () => client.request(GET_EVIDENCE_STATUS_COUNT, { statusIn: EVIDENCE_REQUESTED_OR_MISSING_STATUSES }),
    enabled: true,
  })

  return {
    ...queryResult,
    totalCount: queryResult.data?.evidences?.totalCount ?? 0,
  }
}

export const useGetEvidenceComments = (evidenceId?: string | null) => {
  const { client } = useGraphQLClient()

  return useQuery<GetEvidenceCommentsQuery, unknown>({
    queryKey: ['evidenceComments', evidenceId],
    queryFn: async () => client.request<GetEvidenceCommentsQuery, GetEvidenceCommentsQueryVariables>(GET_EVIDENCE_COMMENTS, { evidenceId: evidenceId ?? '' }),
    enabled: !!evidenceId,
  })
}

export const useUpdateEvidenceComment = () => {
  const { client } = useGraphQLClient()
  const queryClient = useQueryClient()

  return useMutation<UpdateEvidenceCommentMutation, unknown, UpdateEvidenceCommentMutationVariables>({
    mutationFn: async (variables) => client.request(UPDATE_EVIDENCE_COMMENT, variables),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['evidenceComments'] })
    },
  })
}

export const useCreateBulkCSVEvidence = () => {
  const { queryClient } = useGraphQLClient()

  return useMutation<CreateBulkCsvEvidenceMutation, unknown, CreateBulkCsvEvidenceMutationVariables>({
    mutationFn: async (variables) => fetchGraphQLWithUpload({ query: CREATE_CSV_BULK_EVIDENCE, variables }),
    onSuccess: () => {
      invalidateEdgeTargetsByInputName(EVIDENCE_EDGE_INPUT_NAMES, queryClient)
      invalidateEvidenceQueries(queryClient)
    },
  })
}

export const useBulkDeleteEvidence = () => {
  const { client, queryClient } = useGraphQLClient()

  return useMutation<DeleteBulkEvidenceMutation, unknown, DeleteBulkEvidenceMutationVariables>({
    mutationFn: async (variables) => client.request(BULK_DELETE_EVIDENCE, variables),
    onSuccess: () => {
      invalidateEdgeTargetsByInputName(EVIDENCE_EDGE_INPUT_NAMES, queryClient)
      invalidateEvidenceQueries(queryClient)
    },
  })
}

export const useBulkEditEvidence = () => {
  const { client, queryClient } = useGraphQLClient()

  return useMutation<UpdateBulkEvidenceMutation, unknown, UpdateBulkEvidenceMutationVariables>({
    mutationFn: async (variables) => client.request(BULK_EDIT_EVIDENCE, variables),
    onSuccess: (_, { input }) => {
      invalidateEdgeUpdateTargets(input, queryClient)
      invalidateEvidenceQueries(queryClient)
    },
  })
}

export const useGetEvidencesWithFileIds = (fileIds: string[]) => {
  const { client } = useGraphQLClient()

  return useQuery<GetEvidencesWithFileIdsQuery, GetEvidencesWithFileIdsQueryVariables>({
    queryKey: ['evidences', 'byFiles', fileIds],
    queryFn: () =>
      client.request(GET_EVIDENCES_WITH_FILE_IDS, {
        where: { hasFilesWith: [{ idIn: fileIds }] },
      }),
    enabled: fileIds.length > 0,
  })
}
