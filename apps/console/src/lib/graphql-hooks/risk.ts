import { ObjectTypes } from '@repo/codegen/src/type-names'
import { getNodes } from '@/lib/graphql-hooks/connection'
import { useModuleGatedQuery } from '@/lib/graphql-hooks/use-module-gated-query'
import { useMutation, useQuery } from '@tanstack/react-query'
import { useGraphQLClient } from '@/hooks/useGraphQLClient'

import {
  BULK_DELETE_RISK,
  BULK_EDIT_RISK,
  CREATE_CSV_BULK_RISK,
  CREATE_RISK,
  DELETE_RISK,
  GET_ALL_RISKS,
  GET_RISK_BY_ID,
  GET_RISK_DISCUSSION_BY_ID,
  GET_RISK_OPEN_AND_IDENTIFIED_COUNT,
  UPDATE_RISK,
  INSERT_RISK_COMMENT,
  UPDATE_RISK_COMMENT,
  GET_RISK_ASSOCIATIONS,
  GET_RISK_LINKED_CONTROLS,
  GET_RISK_COMMENTS,
  GET_RISK_ACTIVITY,
  GET_RISK_SCORING_MATRIX,
  GET_RISK_SCORED_VENDORS,
} from '@repo/codegen/query/risk'

import {
  type CreateBulkCsvRiskMutation,
  type CreateBulkCsvRiskMutationVariables,
  type CreateRiskMutation,
  type CreateRiskMutationVariables,
  type DeleteBulkRiskMutation,
  type DeleteBulkRiskMutationVariables,
  type DeleteRiskMutation,
  type DeleteRiskMutationVariables,
  type GetAllRisksQuery,
  type GetAllRisksQueryVariables,
  type GetOpenRiskCountQuery,
  type GetRiskByIdQuery,
  type GetRiskByIdQueryVariables,
  type GetRiskDiscussionByIdQuery,
  type RiskFieldsFragment,
  type RiskWhereInput,
  type UpdateBulkRiskMutation,
  type UpdateBulkRiskMutationVariables,
  type InsertRiskCommentMutation,
  type InsertRiskCommentMutationVariables,
  type UpdateRiskInput,
  type UpdateRiskMutation,
  type UpdateRiskMutationVariables,
  type UpdateRiskCommentMutation,
  type UpdateRiskCommentMutationVariables,
  type GetRiskAssociationsQuery,
  type GetRiskLinkedControlsQuery,
  type GetRiskLinkedControlsQueryVariables,
  type GetRiskCommentsQuery,
  type GetRiskCommentsQueryVariables,
  type RiskActivityQuery,
  type RiskActivityQueryVariables,
  type GetRiskScoringMatrixQuery,
  type GetRiskScoredVendorsQuery,
  type GetRiskScoredVendorsQueryVariables,
} from '@repo/codegen/src/schema'
import { type TPagination } from '@theopenlane/ui/pagination-types'
import { useMemo } from 'react'
import { fetchGraphQLWithUpload } from '@/lib/fetchGraphql.ts'
import { useEntityComments } from '@/lib/graphql-hooks/entity-comments'
import { invalidateCreateEdgeTargets, invalidateEdgeTargetsByInputName, invalidateEdgeUpdateTargets } from '@/components/shared/object-association/object-association-config'
import { LINKED_CONTROLS_RELATED_SECTIONS, LINKED_CONTROLS_SECTION, linkedControlsWhere } from '@/lib/graphql-hooks/linked-controls'
import { useRefreshOnRelatedChange } from '@/lib/graphql-hooks/use-refresh-on-related-change'
import { keepPreviousForSameEntity } from '@/lib/graphql-hooks/placeholder-data'
import { buildRiskScoringModel } from '@/lib/risk-scoring'
import { VENDOR_ENTITY_TYPE_WHERE } from '@/lib/graphql-hooks/entity'
import { MAX_CONNECTION_RESULTS } from '@/constants/pagination'

const RISK_COMMENTS_KEY = 'riskComments'

const RISK_FIELDS_SHOWN_ON_VENDORS = ['name', 'details', 'clearDetails'] as const satisfies readonly (keyof UpdateRiskInput)[]

export type RiskIncludeVars = Pick<GetAllRisksQueryVariables, 'includeLinkedControls'>

type UseRisksProps = {
  where?: RiskWhereInput
  pagination?: TPagination
  orderBy?: GetAllRisksQueryVariables['orderBy']
  includeVars?: RiskIncludeVars
  enabled?: boolean
}

export const useRisks = ({ where, pagination, orderBy, includeVars, enabled = true }: UseRisksProps) => {
  const { client } = useGraphQLClient()

  const queryResult = useQuery({
    queryKey: ['risks', { where, pagination, orderBy, includeVars }],
    queryFn: async () =>
      await client.request<GetAllRisksQuery>(GET_ALL_RISKS, {
        where,
        ...pagination?.query,
        orderBy,
        ...includeVars,
      }),
    enabled,
  })

  const risks = useMemo(() => queryResult.data?.risks?.edges?.map((edge) => edge?.node).filter((node): node is NonNullable<typeof node> => !!node) ?? [], [queryResult.data])

  const paginationMeta = {
    totalCount: queryResult.data?.risks?.totalCount ?? 0,
    pageInfo: queryResult?.data?.risks?.pageInfo,
  }

  return {
    ...queryResult,
    risks,
    paginationMeta,
  }
}

export const useGetRiskById = (riskId: string | null) => {
  const { client } = useGraphQLClient()

  const queryResult = useQuery<GetRiskByIdQuery, unknown>({
    queryKey: ['risks', riskId],
    queryFn: async () => {
      if (!riskId) throw new Error('Missing risk ID')
      return client.request<GetRiskByIdQuery, GetRiskByIdQueryVariables>(GET_RISK_BY_ID, { riskId })
    },
    enabled: !!riskId,
  })

  const risk = queryResult?.data?.risk as RiskFieldsFragment

  return {
    ...queryResult,
    risk,
  }
}

export const useUpdateRisk = () => {
  const { client, queryClient } = useGraphQLClient()

  return useMutation<UpdateRiskMutation, unknown, UpdateRiskMutationVariables>({
    mutationFn: (variables) => client.request(UPDATE_RISK, variables),
    onSuccess: (_, { input }) => {
      queryClient.invalidateQueries({ queryKey: ['risksDiscussion'] })
      queryClient.invalidateQueries({ queryKey: ['risks'] })
      invalidateEdgeUpdateTargets(input, queryClient)
      if (RISK_FIELDS_SHOWN_ON_VENDORS.some((field) => input[field] !== undefined)) {
        invalidateEdgeTargetsByInputName(['entityIDs'], queryClient)
      }
    },
  })
}

export const useBulkEditRisk = () => {
  const { client, queryClient } = useGraphQLClient()

  return useMutation<UpdateBulkRiskMutation, unknown, UpdateBulkRiskMutationVariables>({
    mutationFn: async (variables) => client.request(BULK_EDIT_RISK, variables),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['risks'] })
    },
  })
}

export const useCreateBulkCSVRisk = () => {
  const { queryClient } = useGraphQLClient()

  return useMutation<CreateBulkCsvRiskMutation, unknown, CreateBulkCsvRiskMutationVariables>({
    mutationFn: async (variables) => fetchGraphQLWithUpload({ query: CREATE_CSV_BULK_RISK, variables }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['risks'] })
    },
  })
}

export const useDeleteRisk = () => {
  const { client, queryClient } = useGraphQLClient()
  return useMutation<DeleteRiskMutation, unknown, DeleteRiskMutationVariables>({
    mutationFn: async (variables) => {
      return client.request(DELETE_RISK, variables)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['risks'] })
      invalidateEdgeTargetsByInputName(['entityIDs'], queryClient)
    },
  })
}

export const useCreateRisk = () => {
  const { client, queryClient } = useGraphQLClient()

  return useMutation<CreateRiskMutation, unknown, CreateRiskMutationVariables>({
    mutationFn: async (payload) => {
      return client.request(CREATE_RISK, payload)
    },
    onSuccess: (_, { input }) => {
      queryClient.invalidateQueries({ queryKey: ['risks'] })
      invalidateCreateEdgeTargets(input, queryClient)
    },
  })
}

export const useBulkDeleteRisks = () => {
  const { client, queryClient } = useGraphQLClient()

  return useMutation<DeleteBulkRiskMutation, unknown, DeleteBulkRiskMutationVariables>({
    mutationFn: async (variables) => client.request(BULK_DELETE_RISK, variables),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['risks'] })
      invalidateEdgeTargetsByInputName(['entityIDs'], queryClient)
    },
  })
}

export const useGetRiskOpenAndIdentifiedCount = () => {
  const { client } = useGraphQLClient()

  const queryResult = useQuery<GetOpenRiskCountQuery, unknown>({
    queryKey: ['risks', 'riskOpenAndIdentifiedCount'],
    queryFn: async () => client.request(GET_RISK_OPEN_AND_IDENTIFIED_COUNT),
    enabled: true,
  })

  return {
    ...queryResult,
    totalCount: queryResult.data?.risks?.totalCount ?? 0,
  }
}

export const useGetRiskDiscussionById = (riskId?: string | null) => {
  const { client } = useGraphQLClient()

  return useQuery<GetRiskDiscussionByIdQuery, unknown>({
    queryKey: ['risksDiscussion', riskId],
    queryFn: async () => client.request(GET_RISK_DISCUSSION_BY_ID, { riskId }),
    enabled: !!riskId,
  })
}

export const useInsertRiskComment = () => {
  const { client } = useGraphQLClient()

  return useMutation<InsertRiskCommentMutation, unknown, InsertRiskCommentMutationVariables>({
    mutationFn: async (variables) => {
      return client.request(INSERT_RISK_COMMENT, variables)
    },
  })
}

export const useUpdateRiskComment = () => {
  const { client, queryClient } = useGraphQLClient()

  return useMutation<UpdateRiskCommentMutation, unknown, UpdateRiskCommentMutationVariables>({
    mutationFn: async (variables) => client.request(UPDATE_RISK_COMMENT, variables),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: [RISK_COMMENTS_KEY, data.updateRiskComment.risk.id] })
    },
  })
}

export const useRiskComments = (riskId: string | null | undefined) =>
  useEntityComments({
    queryKeyPrefix: RISK_COMMENTS_KEY,
    entityId: riskId,
    fetchComments: async (client, id) => (await client.request<GetRiskCommentsQuery, GetRiskCommentsQueryVariables>(GET_RISK_COMMENTS, { riskId: id })).risk.comments,
    addComment: async (client, id, text) => {
      await client.request<UpdateRiskMutation, UpdateRiskMutationVariables>(UPDATE_RISK, { updateRiskId: id, input: { addComment: { text } } })
    },
    editComment: (client, commentId, text) => client.request<UpdateRiskCommentMutation, UpdateRiskCommentMutationVariables>(UPDATE_RISK_COMMENT, { updateRiskCommentId: commentId, input: { text } }),
  })

export const useGetRiskAssociations = (riskId?: string) => {
  const { client } = useGraphQLClient()
  return useQuery<GetRiskAssociationsQuery, unknown>({
    queryKey: ['risks', riskId, 'associations'],
    queryFn: async () => client.request<GetRiskAssociationsQuery>(GET_RISK_ASSOCIATIONS, { riskId: riskId as string }),
    enabled: !!riskId,
  })
}

export const useRiskLinkedControls = (riskId: string, { includeArchived }: { includeArchived: boolean }) => {
  const { client } = useGraphQLClient()
  useRefreshOnRelatedChange('risks', riskId, LINKED_CONTROLS_RELATED_SECTIONS)
  return useQuery<GetRiskLinkedControlsQuery>({
    queryKey: ['risks', riskId, LINKED_CONTROLS_SECTION, { includeArchived }],
    queryFn: () => client.request<GetRiskLinkedControlsQuery, GetRiskLinkedControlsQueryVariables>(GET_RISK_LINKED_CONTROLS, { riskId, ...linkedControlsWhere(includeArchived) }),
    enabled: !!riskId,
    placeholderData: keepPreviousForSameEntity(riskId),
    staleTime: 0,
  })
}

export const useRiskActivity = ({ enabled, ...variables }: RiskActivityQueryVariables & { enabled?: boolean }) => {
  const { client } = useGraphQLClient()
  const { data, isLoading } = useModuleGatedQuery({
    objectType: ObjectTypes.RISK,
    queryKey: ['risks', 'activity', variables],
    queryFn: () => client.request<RiskActivityQuery, RiskActivityQueryVariables>(GET_RISK_ACTIVITY, variables),
    enabled,
  })
  const risks = useMemo(() => getNodes(data?.risks), [data])

  return { risks, totalCount: data?.risks?.totalCount ?? 0, isLoading }
}

const selectRiskScoring = (result: GetRiskScoringMatrixQuery) => buildRiskScoringModel(result.riskScoringMatrix)

export const useRiskScoringMatrix = () => {
  const { client } = useGraphQLClient()
  const { data, isPending, error } = useQuery({
    queryKey: ['riskScoringMatrix'],
    queryFn: () => client.request<GetRiskScoringMatrixQuery>(GET_RISK_SCORING_MATRIX),
    select: selectRiskScoring,
    staleTime: Infinity,
  })

  return { scoring: data, isPending, error }
}

const SCORED_VENDOR_WHERE = { ...VENDOR_ENTITY_TYPE_WHERE, riskScoreNotNil: true }

export const useRiskScoredVendors = (riskId: string) => {
  const { client } = useGraphQLClient()
  const { data, isLoading } = useModuleGatedQuery({
    objectType: ObjectTypes.ENTITY,
    queryKey: ['risks', riskId, 'scoredVendors'],
    queryFn: () => client.request<GetRiskScoredVendorsQuery, GetRiskScoredVendorsQueryVariables>(GET_RISK_SCORED_VENDORS, { riskId, where: SCORED_VENDOR_WHERE, first: MAX_CONNECTION_RESULTS }),
    enabled: !!riskId,
  })
  const vendors = useMemo(() => getNodes(data?.risk?.entities), [data])

  return { vendors, totalCount: data?.risk?.entities?.totalCount ?? 0, isLoading }
}
