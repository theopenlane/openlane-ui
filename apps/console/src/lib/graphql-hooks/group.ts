import { useQuery, useMutation, useQueryClient, type InfiniteData } from '@tanstack/react-query'
import { useGraphQLClient } from '@/hooks/useGraphQLClient'
import {
  GET_ALL_GROUPS,
  GET_GROUP_NAMES,
  GET_GROUP_DETAILS,
  GET_GROUP_PERMISSIONS,
  CREATE_GROUP_WITH_MEMBERS,
  UPDATE_GROUP,
  DELETE_GROUP,
  UPDATE_GROUP_MEMBERSHIP,
  DELETE_GROUP_MEMBERSHIP,
  GET_ALL_GROUPS_PAGINATED,
  CREATE_CSV_BULK_GROUP,
  GET_GROUPS_EXPORT,
} from '@repo/codegen/query/group'

import {
  type GetAllGroupsQuery,
  type GetAllGroupsQueryVariables,
  type GetGroupNamesQuery,
  type GetGroupNamesQueryVariables,
  type GetGroupDetailsQuery,
  type GetGroupDetailsQueryVariables,
  type GetGroupPermissionsQuery,
  type GetGroupPermissionsQueryVariables,
  type CreateGroupWithMembersMutation,
  type CreateGroupWithMembersMutationVariables,
  type UpdateGroupMutation,
  type UpdateGroupMutationVariables,
  type DeleteGroupMutation,
  type DeleteGroupMutationVariables,
  type UpdateGroupMembershipMutation,
  type UpdateGroupMembershipMutationVariables,
  type DeleteGroupMembershipMutation,
  type DeleteGroupMembershipMutationVariables,
  type GroupWhereInput,
  type ControlWhereInput,
  type GetAllGroupsPaginatedQueryVariables,
  type GetAllGroupsPaginatedQuery,
  type AllGroupsPaginatedFieldsFragment,
  type CreateBulkCsvGroupMutation,
  type CreateBulkCsvGroupMutationVariables,
  type GroupsExportQuery,
  type GroupsExportQueryVariables,
} from '@repo/codegen/src/schema'
import { type TPagination } from '@theopenlane/ui/pagination-types'
import { useInfiniteQuery } from '@tanstack/react-query'
import { useCallback, useEffect, useMemo } from 'react'
import { fetchGraphQLWithUpload } from '../fetchGraphql'
import { EXPORT_PAGE_SIZE, EXPORT_PAGE_SIZE_HEAVY } from '@/constants/pagination'
import { fetchAllConnectionNodes } from '@/lib/graphql-hooks/fetch-all-connection-nodes'
import { getNodes } from '@/lib/graphql-hooks/connection'

export type GroupsNode = NonNullable<NonNullable<NonNullable<NonNullable<GetAllGroupsQuery['groups']>['edges']>[number]>['node']>

type GroupsArgs = {
  where?: GetAllGroupsQueryVariables['where']
  orderBy?: GetAllGroupsQueryVariables['orderBy']
  enabled?: boolean
  pagination?: TPagination
}

export const useGetAllGroups = ({ where, orderBy, pagination, enabled = true }: GroupsArgs) => {
  const { client } = useGraphQLClient()

  const queryResult = useQuery<GetAllGroupsQuery>({
    queryKey: ['groups', where, orderBy, pagination?.page, pagination?.pageSize],
    queryFn: () =>
      client.request(GET_ALL_GROUPS, {
        where,
        orderBy,
        ...pagination?.query,
      }),
    enabled,
  })

  const groups = useMemo(() => getNodes(queryResult.data?.groups), [queryResult.data])

  const paginationMeta = {
    totalCount: queryResult.data?.groups?.totalCount ?? 0,
    pageInfo: queryResult.data?.groups?.pageInfo,
    isLoading: queryResult.isPending,
  }
  return {
    ...queryResult,
    groups,
    paginationMeta,
    isLoading: queryResult.isPending,
  }
}

export type GroupNameNode = NonNullable<NonNullable<NonNullable<NonNullable<GetGroupNamesQuery['groups']>['edges']>[number]>['node']>

export const useGetGroupNames = ({ where, enabled = true }: { where?: GroupWhereInput; enabled?: boolean } = {}) => {
  const { client } = useGraphQLClient()

  const queryResult = useQuery<GetGroupNamesQuery>({
    queryKey: ['groups', 'names', where],
    queryFn: () => client.request<GetGroupNamesQuery, GetGroupNamesQueryVariables>(GET_GROUP_NAMES, { where }),
    enabled,
  })

  const groups = useMemo(() => getNodes(queryResult.data?.groups), [queryResult.data])

  return { ...queryResult, groups, isLoading: queryResult.isPending }
}

export const toGroupOption = (group: GroupNameNode) => ({ label: group.displayName || group.name, value: group.id })

export const useGroupSelect = ({ where, enabled = true }: { where?: GroupWhereInput; enabled?: boolean } = {}) => {
  const { groups, ...rest } = useGetGroupNames({ where, enabled })

  const groupOptions = useMemo(() => groups.map(toGroupOption), [groups])

  return { groups, groupOptions, ...rest }
}

export const useGetAllGroupsInfinite = ({ where, orderBy, pagination, enabled = true }: GroupsArgs) => {
  const { client } = useGraphQLClient()

  const queryKey = ['groupsInfinite', where, orderBy]

  const queryResult = useInfiniteQuery<GetAllGroupsQuery, Error, InfiniteData<GetAllGroupsQuery>, typeof queryKey, number>({
    queryKey,
    initialPageParam: 1,
    queryFn: () =>
      client.request<GetAllGroupsQuery, GetAllGroupsQueryVariables>(GET_ALL_GROUPS, {
        where,
        orderBy,
        ...pagination?.query,
      }),
    getNextPageParam: (lastPage, allPages) => (lastPage.groups?.pageInfo?.hasNextPage ? allPages.length + 1 : undefined),
    staleTime: Infinity,
    enabled,
  })

  const groups = queryResult.data?.pages.flatMap((page) => page.groups?.edges?.map((edge) => edge?.node).filter((node): node is GroupsNode => !!node) ?? []) ?? []
  const lastPage = queryResult.data?.pages.at(-1)

  const paginationMeta = {
    totalCount: lastPage?.groups?.totalCount ?? 0,
    pageInfo: lastPage?.groups?.pageInfo,
    isLoading: queryResult.isPending,
  }

  return {
    ...queryResult,
    groups,
    paginationMeta,
    isLoading: queryResult.isPending,
  }
}

export const useGetGroupDetails = (groupId: string | null) => {
  const { client } = useGraphQLClient()

  return useQuery<GetGroupDetailsQuery, GetGroupDetailsQueryVariables>({
    queryKey: ['groups', groupId],
    queryFn: () => client.request(GET_GROUP_DETAILS, { groupId }),
    enabled: !!groupId,
  })
}

export const useGetGroupPermissions = (groupId?: string | null) => {
  const { client } = useGraphQLClient()

  return useQuery<GetGroupPermissionsQuery, GetGroupPermissionsQueryVariables>({
    queryKey: ['groups', groupId, 'permissions'],
    queryFn: () => client.request(GET_GROUP_PERMISSIONS, { groupId }),
    enabled: !!groupId,
    placeholderData: undefined,
  })
}

export const useCreateGroupWithMembers = () => {
  const { client } = useGraphQLClient()
  const queryClient = useQueryClient()

  return useMutation<CreateGroupWithMembersMutation, unknown, CreateGroupWithMembersMutationVariables>({
    mutationFn: (variables) => client.request(CREATE_GROUP_WITH_MEMBERS, variables),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['groups'] })
    },
  })
}

export const useUpdateGroup = () => {
  const { client } = useGraphQLClient()

  return useMutation<UpdateGroupMutation, unknown, UpdateGroupMutationVariables>({
    mutationFn: (variables) => client.request(UPDATE_GROUP, variables),
  })
}

export const useDeleteGroup = () => {
  const { client } = useGraphQLClient()
  const queryClient = useQueryClient()

  return useMutation<DeleteGroupMutation, unknown, DeleteGroupMutationVariables>({
    mutationFn: (variables) => client.request(DELETE_GROUP, variables),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['groups'] })
      queryClient.invalidateQueries({ queryKey: ['controlImplementations'] })
    },
  })
}

export const useUpdateGroupMembership = () => {
  const { client } = useGraphQLClient()
  const queryClient = useQueryClient()

  return useMutation<UpdateGroupMembershipMutation, unknown, UpdateGroupMembershipMutationVariables>({
    mutationFn: (variables) => client.request(UPDATE_GROUP_MEMBERSHIP, variables),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['groups'] })
    },
  })
}

export const useDeleteGroupMembership = () => {
  const { client } = useGraphQLClient()
  const queryClient = useQueryClient()

  return useMutation<DeleteGroupMembershipMutation, unknown, DeleteGroupMembershipMutationVariables>({
    mutationFn: (variables) => client.request(DELETE_GROUP_MEMBERSHIP, variables),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['groups'] })
    },
  })
}

export function useFetchAllGroupsInfinite(where?: GroupWhereInput, enabled = true, orderBy?: GetAllGroupsPaginatedQueryVariables['orderBy']) {
  const { client } = useGraphQLClient()

  return useInfiniteQuery<GetAllGroupsPaginatedQuery['groups'], Error, InfiniteData<GetAllGroupsPaginatedQuery['groups']>, ['groups', 'infinite', GroupWhereInput?]>({
    queryKey: ['groups', 'infinite', where],
    queryFn: async ({ pageParam }) => {
      const { groups } = await client.request<GetAllGroupsPaginatedQuery, GetAllGroupsPaginatedQueryVariables>(GET_ALL_GROUPS_PAGINATED, {
        where,
        after: pageParam,
        orderBy,
      })
      return groups
    },
    initialPageParam: undefined,
    getNextPageParam: (last) => (last.pageInfo.hasNextPage ? last.pageInfo.endCursor : undefined),
    enabled,
  })
}

export function useAllGroupsGrouped({ where, enabled = true, orderBy }: { where?: ControlWhereInput; enabled?: boolean; orderBy: GetAllGroupsPaginatedQueryVariables['orderBy'] }) {
  const { data, isLoading, isFetchingNextPage, hasNextPage, fetchNextPage, isFetching, ...rest } = useFetchAllGroupsInfinite(where, enabled, orderBy)

  useEffect(() => {
    if (hasNextPage && !isFetchingNextPage) {
      fetchNextPage()
    }
  }, [hasNextPage, isFetchingNextPage, fetchNextPage])

  const allGroups = useMemo(() => {
    const raw = data?.pages.flatMap((page) => page.edges?.map((edge) => edge?.node) ?? []) ?? []
    return raw.filter((c): c is AllGroupsPaginatedFieldsFragment => c != null)
  }, [data?.pages])

  const isLoadingAll = isLoading || isFetchingNextPage || hasNextPage || isFetching

  return {
    isLoading: isLoadingAll,
    allGroups,
    hasNextPage,
    fetchNextPage,
    ...rest,
  }
}

export const useCreateBulkCSVGroup = () => {
  const { queryClient } = useGraphQLClient()
  return useMutation<CreateBulkCsvGroupMutation, unknown, CreateBulkCsvGroupMutationVariables>({
    mutationFn: async (variables) => fetchGraphQLWithUpload({ query: CREATE_CSV_BULK_GROUP, variables }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['groups'] })
    },
  })
}

export type GroupExportNode = NonNullable<NonNullable<NonNullable<GroupsExportQuery['groups']['edges']>[number]>['node']>

export type GroupExportPermissionNode = NonNullable<NonNullable<NonNullable<NonNullable<GroupExportNode['permissions']>['edges']>[number]>['node']>

type TFetchAllGroupsForExport = {
  where?: GroupsExportQueryVariables['where']
  orderBy?: GroupsExportQueryVariables['orderBy']
  includePermissions: boolean
}

export const useFetchAllGroupsForExport = () => {
  const { client } = useGraphQLClient()

  return useCallback(
    ({ where, orderBy, includePermissions }: TFetchAllGroupsForExport) =>
      fetchAllConnectionNodes<GroupExportNode>(async (after) => {
        const result = await client.request<GroupsExportQuery, GroupsExportQueryVariables>(GET_GROUPS_EXPORT, {
          where,
          orderBy,
          first: includePermissions ? EXPORT_PAGE_SIZE_HEAVY : EXPORT_PAGE_SIZE,
          after,
          includePermissions,
        })
        return result.groups
      }),
    [client],
  )
}
