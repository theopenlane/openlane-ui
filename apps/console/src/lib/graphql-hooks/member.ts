import { useMutation, useQuery } from '@tanstack/react-query'
import { useCallback, useMemo } from 'react'
import type { AuthorUser } from '@/lib/authors'
import { useGraphQLClient } from '@/hooks/useGraphQLClient'
import { useSession } from 'next-auth/react'
import { OPENLANE_SUPPORT_USER_ID, supportUser } from '@/constants/support'

import { UPDATE_USER_ROLE_IN_ORG, REMOVE_USER_FROM_ORG, GET_ORG_MEMBERSHIPS, GET_ORG_MEMBERSHIPS_EXPORT, GET_ORG_USER_LIST, GET_ORG_MEMBER_NAMES } from '@repo/codegen/query/member'

import {
  type UpdateUserRoleInOrgMutation,
  type UpdateUserRoleInOrgMutationVariables,
  type RemoveUserFromOrgMutation,
  type RemoveUserFromOrgMutationVariables,
  type OrgMembershipsQuery,
  type GetOrgMemberNamesQuery,
  type GetOrgMemberNamesQueryVariables,
  type OrgMembershipsQueryVariables,
  type OrgMembershipWhereInput,
  type OrgMembership,
  type OrgMembershipsByIdsQuery,
  type OrgMembershipsExportQuery,
  type OrgMembershipsExportQueryVariables,
  OrgMembershipRole,
} from '@repo/codegen/src/schema'
import { type TPagination } from '@theopenlane/ui/pagination-types'
import { EXPORT_PAGE_SIZE, MAX_CONNECTION_RESULTS } from '@/constants/pagination'
import { getNodes } from '@/lib/graphql-hooks/connection'
import { fetchAllConnectionNodes } from '@/lib/graphql-hooks/fetch-all-connection-nodes'

export const useUpdateUserRoleInOrg = () => {
  const { client } = useGraphQLClient()

  return useMutation<UpdateUserRoleInOrgMutation, unknown, UpdateUserRoleInOrgMutationVariables>({
    mutationFn: (variables) => client.request(UPDATE_USER_ROLE_IN_ORG, variables),
  })
}

export const useRemoveUserFromOrg = () => {
  const { client } = useGraphQLClient()

  return useMutation<RemoveUserFromOrgMutation, unknown, RemoveUserFromOrgMutationVariables>({
    mutationFn: (variables) => client.request(REMOVE_USER_FROM_ORG, variables),
  })
}

type TUseGetOrgMemberships = {
  where?: OrgMembershipWhereInput
  pagination?: TPagination
  enabled?: boolean
  orderBy?: OrgMembershipsQueryVariables['orderBy']
}

export const useGetOrgMemberships = ({ where, pagination, enabled, orderBy }: TUseGetOrgMemberships) => {
  const { client } = useGraphQLClient()

  const queryResult = useQuery<OrgMembershipsQuery, OrgMembershipsQueryVariables>({
    queryKey: ['memberships', where, pagination?.pageSize, pagination?.page],
    queryFn: () => client.request(GET_ORG_MEMBERSHIPS, { where, ...pagination?.query, orderBy }),
    enabled,
  })

  const members = useMemo(() => (queryResult.data?.orgMemberships?.edges ?? []).map((edge) => edge?.node) as OrgMembership[], [queryResult.data])

  const paginationMeta = {
    totalCount: queryResult.data?.orgMemberships?.totalCount ?? 0,
    pageInfo: queryResult.data?.orgMemberships?.pageInfo,
    isLoading: queryResult.isPending,
  }

  return {
    ...queryResult,
    members,
    paginationMeta,
    isLoading: queryResult.isPending,
  }
}

export const useGetOrgMemberNames = ({ where, enabled = true }: { where?: OrgMembershipWhereInput; enabled?: boolean }) => {
  const { client } = useGraphQLClient()

  const queryResult = useQuery<GetOrgMemberNamesQuery>({
    queryKey: ['memberships', 'names', where],
    queryFn: () => client.request<GetOrgMemberNamesQuery, GetOrgMemberNamesQueryVariables>(GET_ORG_MEMBER_NAMES, { where, first: MAX_CONNECTION_RESULTS }),
    enabled,
  })

  const users = useMemo(() => getNodes(queryResult.data?.orgMemberships).map(({ user }) => user), [queryResult.data])

  return { ...queryResult, users, isLoading: enabled && (queryResult.isPending || queryResult.isPlaceholderData) }
}

export const useHistoricalMemberNames = (enabled: boolean) => {
  const { client } = useGraphQLClient()

  return useQuery({
    queryKey: ['memberships', 'historical-names'],
    enabled,
    queryFn: () =>
      fetchAllConnectionNodes(async (after) => {
        const data = await client.request<GetOrgMemberNamesQuery, GetOrgMemberNamesQueryVariables>(GET_ORG_MEMBER_NAMES, {
          where: { includeDeleted: true },
          first: MAX_CONNECTION_RESULTS,
          after,
        })

        return data.orgMemberships
      }),
  })
}

export const useCurrentUserRole = () => {
  const { data: sessionData } = useSession()
  const userId = sessionData?.user?.userId

  const { members, isLoading, isPlaceholderData } = useGetOrgMemberships({
    where: { hasUserWith: [{ id: userId }] },
    enabled: !!userId,
  })

  return {
    role: members[0]?.role,
    isLoading: isLoading || isPlaceholderData,
  }
}

export const useIsAuditor = () => {
  const { role, isLoading } = useCurrentUserRole()
  return {
    isAuditor: role === OrgMembershipRole.AUDITOR,
    isLoading,
  }
}

export const toOrgUserList = (data: OrgMembershipsByIdsQuery | undefined, requestedIds: readonly string[]): AuthorUser[] => {
  const byId = new Map<string, AuthorUser>()
  for (const edge of data?.orgMemberships?.edges ?? []) {
    const member = edge?.node
    if (member?.user && (!byId.has(member.user.id) || !member.isDeleted)) {
      byId.set(member.user.id, { ...member.user, isDeleted: !!member.isDeleted })
    }
  }
  const users = Array.from(byId.values())
  const injectSupport = !!OPENLANE_SUPPORT_USER_ID && requestedIds.includes(OPENLANE_SUPPORT_USER_ID) && !users.some((u) => u?.id === OPENLANE_SUPPORT_USER_ID)

  return injectSupport ? [...users, supportUser()] : users
}

export const useOrgMemberMap = (ids: Array<string | null | undefined>) => {
  const idsKey = Array.from(new Set(ids.filter((id): id is string => !!id)))
    .sort()
    .join(',')

  const requestedIds = useMemo(() => (idsKey ? idsKey.split(',') : []), [idsKey])
  const where = useMemo(
    () => ({
      includeDeleted: true,
      or: requestedIds.map((userID) => ({ userID })),
    }),
    [requestedIds],
  )

  const { client } = useGraphQLClient()
  const { data, isFetching, isPending, isPlaceholderData, isLoadingError } = useQuery({
    queryKey: ['memberships', where],
    queryFn: () => client.request<OrgMembershipsByIdsQuery>(GET_ORG_USER_LIST, { where }),
    enabled: requestedIds.length > 0,
  })

  const users = useMemo(() => toOrgUserList(data, requestedIds), [data, requestedIds])
  const userMap = useMemo<Record<string, AuthorUser>>(() => Object.fromEntries(users.map((user) => [user.id, user])), [users])

  return { userMap, isFetching, isPending, isPlaceholderData, isLoadingError }
}

type UserSelectArgs = {
  where?: OrgMembershipWhereInput
  enabled?: boolean
}

export const useUserSelect = (args: UserSelectArgs) => {
  const { data, ...rest } = useGetOrgMemberships(args)

  const userOptions = useMemo(
    () =>
      data?.orgMemberships?.edges?.map((edge) => ({
        label: edge?.node?.user.displayName || '',
        value: edge?.node?.user.id || '',
      })) ?? [],
    [data],
  )

  return { userOptions, ...rest }
}

export const useUserSelectEmail = (args: UserSelectArgs) => {
  const { data, ...rest } = useGetOrgMemberships(args)

  const userOptions = useMemo(
    () =>
      data?.orgMemberships?.edges?.map((edge) => ({
        label: edge?.node?.user.email || '',
        value: edge?.node?.user.id || '',
      })) ?? [],
    [data],
  )

  return { userOptions, ...rest }
}

export type OrgMembershipExportNode = NonNullable<NonNullable<NonNullable<OrgMembershipsExportQuery['orgMemberships']['edges']>[number]>['node']>

type TFetchAllOrgMembershipsForExport = {
  where?: OrgMembershipWhereInput
  orderBy?: OrgMembershipsExportQueryVariables['orderBy']
}

export const useFetchAllOrgMembershipsForExport = () => {
  const { client } = useGraphQLClient()

  return useCallback(
    ({ where, orderBy }: TFetchAllOrgMembershipsForExport) =>
      fetchAllConnectionNodes<OrgMembershipExportNode>(async (after) => {
        const result = await client.request<OrgMembershipsExportQuery, OrgMembershipsExportQueryVariables>(GET_ORG_MEMBERSHIPS_EXPORT, { where, orderBy, first: EXPORT_PAGE_SIZE, after })
        return result.orgMemberships
      }),
    [client],
  )
}
