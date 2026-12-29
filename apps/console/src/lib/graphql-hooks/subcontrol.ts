import { type InfiniteData, useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { excludeTrustCenterControls } from '@/constants/system-standards'
import { useGraphQLClient } from '@/hooks/useGraphQLClient'
import {
  BULK_EDIT_SUBCONTROL,
  CREATE_SUBCONTROL,
  DELETE_SUBCONTROL,
  GET_ALL_SUBCONTROLS,
  GET_SUBCONTROL_ASSOCIATIONS_BY_ID,
  GET_SUBCONTROL_EVIDENCE_ASSOCIATIONS,
  GET_SUBCONTROL_BY_ID,
  GET_SUBCONTROL_BY_ID_MINIFIED,
  GET_SUBCONTROL_COMMENTS,
  GET_SUBCONTROL_DISCUSSION_BY_ID,
  GET_SUBCONTROLS_BY_REFCODE,
  GET_SUBCONTROL_RELATED_CONTROLS,
  GET_SUBCONTROLS_PAGINATED,
  UPDATE_SUBCONTROL,
  UPDATE_SUBCONTROL_COMMENT,
  INSERT_SUBCONTROL_PLATE_COMMENT,
  GET_EXISTING_SUBCONTROLS_FOR_ORGANIZATION,
} from '@repo/codegen/query/subcontrol'
import {
  type CreateSubcontrolMutation,
  type CreateSubcontrolMutationVariables,
  type DeleteSubcontrolMutation,
  type DeleteSubcontrolMutationVariables,
  type GetAllSubcontrolsQuery,
  type GetAllSubcontrolsQueryVariables,
  type GetSubcontrolAssociationsByIdQuery,
  type GetSubcontrolAssociationsByIdQueryVariables,
  type GetSubcontrolEvidenceAssociationsQuery,
  type GetSubcontrolEvidenceAssociationsQueryVariables,
  type GetSubcontrolByIdMinifiedQuery,
  type GetSubcontrolByIdMinifiedQueryVariables,
  type GetSubcontrolByIdQuery,
  type GetSubcontrolDiscussionByIdQuery,
  type GetSubcontrolsByRefCodeQuery,
  type GetSubcontrolRelatedControlsQuery,
  type GetSubcontrolsPaginatedQuery,
  type GetSubcontrolsPaginatedQueryVariables,
  type Subcontrol,
  type SubcontrolWhereInput,
  type UpdateSubcontrolInput,
  type UpdateSubcontrolMutation,
  type UpdateSubcontrolMutationVariables,
  type InsertSubcontrolPlateCommentMutation,
  type InsertSubcontrolPlateCommentMutationVariables,
  type GetExistingSubcontrolsForOrganizationQuery,
} from '@repo/codegen/src/schema'
import { useEffect, useMemo } from 'react'
import { type TPagination } from '@theopenlane/ui/pagination-types'
import { ObjectTypes } from '@repo/codegen/src/type-names'
import { useModuleGatedQuery } from '@/lib/graphql-hooks/use-module-gated-query'
import { evidenceAssociationsQueryKey } from '@/lib/graphql-hooks/evidence-association-keys'
import { CONTROL_GROUP_KEYS_QUERY_KEY } from '@/lib/graphql-hooks/control-group-keys'
import {
  type GetSubcontrolCommentsQuery,
  type GetSubcontrolCommentsQueryVariables,
  type UpdateSubcontrolCommentMutation,
  type UpdateSubcontrolCommentMutationVariables,
} from '@repo/codegen/src/schema'

export type SubcontrolByIdNode = GetSubcontrolByIdQuery['subcontrol']
export type SubcontrolsByRefcodeEdge = NonNullable<NonNullable<NonNullable<GetSubcontrolsByRefCodeQuery['subcontrols']>['edges']>[number]>
export type SubcontrolsByRefcodeNode = NonNullable<SubcontrolsByRefcodeEdge['node']>

type UpdateBulkSubcontrolMutation = {
  updateBulkSubcontrol: {
    updatedIDs: string[]
  }
}

type UpdateBulkSubcontrolMutationVariables = {
  ids: string[]
  input: UpdateSubcontrolInput
}

type UseGetAllSubcontrolsArgs = {
  where?: GetAllSubcontrolsQueryVariables['where']
  pagination?: TPagination | null
  enabled?: boolean
}

export const useGetAllSubcontrols = ({ where, pagination, enabled = true }: UseGetAllSubcontrolsArgs) => {
  const { client } = useGraphQLClient()

  const queryResult = useQuery<GetAllSubcontrolsQuery, unknown>({
    queryKey: ['subcontrols', where, pagination?.page, pagination?.pageSize],
    queryFn: async () =>
      client.request<GetAllSubcontrolsQuery, GetAllSubcontrolsQueryVariables>(GET_ALL_SUBCONTROLS, {
        where,
        ...pagination?.query,
      }),
    enabled,
  })

  const edges = queryResult.data?.subcontrols?.edges ?? []
  const subcontrols = edges.map((edge) => edge?.node) as Subcontrol[]

  const paginationMeta = {
    totalCount: queryResult.data?.subcontrols?.totalCount ?? 0,
    pageInfo: queryResult.data?.subcontrols?.pageInfo,
    isLoading: queryResult.isLoading,
  }

  return {
    ...queryResult,
    subcontrols,
    paginationMeta,
  }
}

type UseGetSubcontrolsPaginatedArgs = {
  where?: SubcontrolWhereInput
  pagination?: TPagination | null
  enabled?: boolean
}

export const useGetSubcontrolsPaginated = ({ where, pagination, enabled = true }: UseGetSubcontrolsPaginatedArgs) => {
  const { client } = useGraphQLClient()

  const queryResult = useQuery<GetSubcontrolsPaginatedQuery, unknown>({
    queryKey: ['subcontrols', 'paginated', where, pagination?.page, pagination?.pageSize],
    queryFn: async () =>
      client.request<GetSubcontrolsPaginatedQuery, GetSubcontrolsPaginatedQueryVariables>(GET_SUBCONTROLS_PAGINATED, {
        where,
        ...pagination?.query,
      }),
    enabled,
  })

  const edges = queryResult.data?.subcontrols?.edges ?? []
  const subcontrols = edges.map((edge) => edge?.node) as Subcontrol[]

  const paginationMeta = {
    totalCount: queryResult.data?.subcontrols?.totalCount ?? 0,
    pageInfo: queryResult.data?.subcontrols?.pageInfo,
    isLoading: queryResult.isLoading,
  }

  return {
    ...queryResult,
    subcontrols,
    paginationMeta,
  }
}

export const useGetSubcontrolById = (subcontrolId?: string | null) => {
  const { client } = useGraphQLClient()

  return useQuery<GetSubcontrolByIdQuery, unknown>({
    queryKey: ['subcontrols', subcontrolId],
    queryFn: async () => client.request(GET_SUBCONTROL_BY_ID, { subcontrolId }),
    enabled: !!subcontrolId,
  })
}

export const useGetSubcontrolAssociationsById = (subcontrolId?: string | null) => {
  const { client } = useGraphQLClient()

  return useQuery<GetSubcontrolAssociationsByIdQuery, unknown>({
    queryKey: ['subcontrols', subcontrolId, 'associations'],
    queryFn: async () => client.request<GetSubcontrolAssociationsByIdQuery, GetSubcontrolAssociationsByIdQueryVariables>(GET_SUBCONTROL_ASSOCIATIONS_BY_ID, { subcontrolId: subcontrolId as string }),
    enabled: !!subcontrolId,
  })
}

export const useGetSubcontrolEvidenceAssociations = (subcontrolId?: string | null) => {
  const { client } = useGraphQLClient()

  return useModuleGatedQuery({
    objectType: ObjectTypes.EVIDENCE,
    queryKey: evidenceAssociationsQueryKey('subcontrols', subcontrolId),
    queryFn: () =>
      client.request<GetSubcontrolEvidenceAssociationsQuery, GetSubcontrolEvidenceAssociationsQueryVariables>(GET_SUBCONTROL_EVIDENCE_ASSOCIATIONS, {
        subcontrolId: subcontrolId as string,
      }),
    enabled: !!subcontrolId,
  })
}

export const useUpdateSubcontrol = () => {
  const { client, queryClient } = useGraphQLClient()

  return useMutation<UpdateSubcontrolMutation, unknown, UpdateSubcontrolMutationVariables>({
    mutationFn: async (variables) => client.request(UPDATE_SUBCONTROL, variables),
    onSuccess: (_, { input }) => {
      queryClient.invalidateQueries({ queryKey: ['subcontrolsDiscussion'] })
      queryClient.invalidateQueries({ queryKey: ['subcontrols'] })
      queryClient.invalidateQueries({ queryKey: ['mappedControls'] })
      queryClient.invalidateQueries({ queryKey: CONTROL_GROUP_KEYS_QUERY_KEY })
      if (input.refCode) queryClient.invalidateQueries({ queryKey: ['risks'] })
    },
  })
}

export const useBulkEditSubcontrol = () => {
  const { client, queryClient } = useGraphQLClient()

  return useMutation<UpdateBulkSubcontrolMutation, unknown, UpdateBulkSubcontrolMutationVariables>({
    mutationFn: async (variables) => client.request(BULK_EDIT_SUBCONTROL, variables),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['subcontrols'] })
      queryClient.invalidateQueries({ queryKey: ['controls'] })
      queryClient.invalidateQueries({ queryKey: ['mappedControls'] })
      queryClient.invalidateQueries({ queryKey: CONTROL_GROUP_KEYS_QUERY_KEY })
    },
  })
}

export const useDeleteSubcontrol = () => {
  const { client } = useGraphQLClient()
  const queryClient = useQueryClient()

  return useMutation<DeleteSubcontrolMutation, unknown, DeleteSubcontrolMutationVariables>({
    mutationFn: async (variables) => client.request(DELETE_SUBCONTROL, variables),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['subcontrols'] })
      queryClient.invalidateQueries({ queryKey: ['mappedControls'] })
      queryClient.invalidateQueries({ queryKey: CONTROL_GROUP_KEYS_QUERY_KEY })
      queryClient.invalidateQueries({ queryKey: ['risks'] })
    },
  })
}

export const useCreateSubcontrol = () => {
  const { client } = useGraphQLClient()
  const queryClient = useQueryClient()

  return useMutation<CreateSubcontrolMutation, unknown, CreateSubcontrolMutationVariables>({
    mutationFn: async (variables) => client.request(CREATE_SUBCONTROL, variables),
    onSuccess: (_, { input }) => {
      queryClient.invalidateQueries({ queryKey: ['subcontrols'] })
      queryClient.invalidateQueries({ queryKey: ['mappedControls'] })
      queryClient.invalidateQueries({ queryKey: CONTROL_GROUP_KEYS_QUERY_KEY })
      if (input.riskIDs?.length) queryClient.invalidateQueries({ queryKey: ['risks'] })
    },
  })
}

export function useFetchAllSubcontrols(where?: SubcontrolWhereInput, enabled = true) {
  const { client } = useGraphQLClient()

  return useInfiniteQuery<GetSubcontrolsPaginatedQuery['subcontrols'], Error, InfiniteData<GetSubcontrolsPaginatedQuery['subcontrols']>, ['subcontrols', 'infinite', SubcontrolWhereInput?]>({
    queryKey: ['subcontrols', 'infinite', where],
    queryFn: async ({ pageParam }) => {
      const { subcontrols } = await client.request<GetSubcontrolsPaginatedQuery, GetSubcontrolsPaginatedQueryVariables>(GET_SUBCONTROLS_PAGINATED, {
        where,
        after: pageParam,
      })
      return subcontrols
    },
    initialPageParam: undefined,
    getNextPageParam: (last) => (last.pageInfo.hasNextPage ? last.pageInfo.endCursor : undefined),
    enabled,
  })
}

export function useAllSubcontrolsGrouped({ where, enabled = true }: { where?: SubcontrolWhereInput; enabled?: boolean }) {
  const { data, isLoading, isFetchingNextPage, hasNextPage, fetchNextPage, isFetching, ...rest } = useFetchAllSubcontrols(where, enabled)

  useEffect(() => {
    if (hasNextPage && !isFetchingNextPage) {
      fetchNextPage()
    }
  }, [hasNextPage, isFetchingNextPage, fetchNextPage])

  const allSubcontrols = useMemo(() => {
    const raw = data?.pages.flatMap((page) => page.edges?.map((edge) => edge?.node) ?? []) ?? []
    return raw.filter((c): c is NonNullable<typeof c> => c != null)
  }, [data?.pages])

  const isLoadingAll = isLoading || isFetchingNextPage || hasNextPage || isFetching

  if (isLoadingAll) {
    return { isLoading: true, allSubcontrols: [] }
  }

  return {
    allSubcontrols,
    isLoading: isLoadingAll,
    hasNextPage,
    fetchNextPage,
    ...rest,
  }
}

export function useGetSubcontrolMinifiedById(subcontrolId?: string, enabled = true) {
  const { client } = useGraphQLClient()

  return useQuery<GetSubcontrolByIdMinifiedQuery, Error>({
    queryKey: ['subcontrols', subcontrolId, 'minified'],
    queryFn: async () => {
      const data = await client.request<GetSubcontrolByIdMinifiedQuery, GetSubcontrolByIdMinifiedQueryVariables>(GET_SUBCONTROL_BY_ID_MINIFIED, { subcontrolId: subcontrolId ?? '' })
      return data
    },
    enabled: !!subcontrolId && enabled,
  })
}

type UseGetSubcontrolsByRefCodeArgs = {
  refCodeIn: string[]
  enabled?: boolean
}

export const useGetSubcontrolsByRefCode = ({ refCodeIn, enabled = true }: UseGetSubcontrolsByRefCodeArgs) => {
  const { client } = useGraphQLClient()

  return useQuery<GetSubcontrolsByRefCodeQuery, unknown>({
    queryKey: ['subcontrols', refCodeIn],
    queryFn: async () => await client.request(GET_SUBCONTROLS_BY_REFCODE, { refCodeIn }),

    enabled: enabled && refCodeIn.length > 0,
  })
}

const withoutTrustCenterRelatedControls = (data: GetSubcontrolRelatedControlsQuery): GetSubcontrolRelatedControlsQuery => ({
  ...data,
  subcontrol: { ...data.subcontrol, relatedControls: excludeTrustCenterControls(data.subcontrol.relatedControls) },
})

export const useGetSubcontrolRelatedControls = (subcontrolId?: string | null, enabled = true) => {
  const { client } = useGraphQLClient()

  return useQuery<GetSubcontrolRelatedControlsQuery, unknown>({
    queryKey: ['subcontrols', subcontrolId, 'relatedControls'],
    queryFn: async () => client.request(GET_SUBCONTROL_RELATED_CONTROLS, { subcontrolId }),
    select: withoutTrustCenterRelatedControls,
    enabled: !!subcontrolId && enabled,
  })
}

export const useGetSubcontrolComments = (subcontrolId?: string | null) => {
  const { client } = useGraphQLClient()

  return useQuery<GetSubcontrolCommentsQuery, unknown>({
    queryKey: ['subcontrolComments', subcontrolId],
    queryFn: async () => client.request<GetSubcontrolCommentsQuery, GetSubcontrolCommentsQueryVariables>(GET_SUBCONTROL_COMMENTS, { subcontrolId: subcontrolId ?? '' }),
    enabled: !!subcontrolId,
  })
}

export const useUpdateSubcontrolComment = () => {
  const { client, queryClient } = useGraphQLClient()

  return useMutation<UpdateSubcontrolCommentMutation, unknown, UpdateSubcontrolCommentMutationVariables>({
    mutationFn: async (variables) => client.request(UPDATE_SUBCONTROL_COMMENT, variables),
    onSuccess: (data) => {
      queryClient.invalidateQueries({
        queryKey: ['subcontrolComments', data.updateSubcontrolComment.subcontrol.id],
      })
    },
  })
}

export const useGetSubcontrolDiscussionById = (subcontrolId?: string | null) => {
  const { client } = useGraphQLClient()

  return useQuery<GetSubcontrolDiscussionByIdQuery, unknown>({
    queryKey: ['subcontrolsDiscussion', subcontrolId],
    queryFn: async () => client.request(GET_SUBCONTROL_DISCUSSION_BY_ID, { subcontrolId }),
    enabled: !!subcontrolId,
  })
}

export const useInsertSubcontrolPlateComment = () => {
  const { client } = useGraphQLClient()

  return useMutation<InsertSubcontrolPlateCommentMutation, unknown, InsertSubcontrolPlateCommentMutationVariables>({
    mutationFn: async (variables) => {
      return client.request(INSERT_SUBCONTROL_PLATE_COMMENT, variables)
    },
  })
}

export const useGetExistingOrgSubcontrols = ({ refCodeIn, referenceFrameworkIn, enabled = true }: { refCodeIn: string[]; referenceFrameworkIn?: string[]; enabled?: boolean }) => {
  const { client } = useGraphQLClient()

  return useQuery<GetExistingSubcontrolsForOrganizationQuery>({
    queryKey: ['subcontrols', 'existingOrg', refCodeIn, referenceFrameworkIn],
    queryFn: () =>
      client.request(GET_EXISTING_SUBCONTROLS_FOR_ORGANIZATION, {
        where: {
          refCodeIn,
          systemOwned: false,
          ...(referenceFrameworkIn?.length && { referenceFrameworkIn }),
        },
      }),
    enabled: enabled && refCodeIn.length > 0,
  })
}
