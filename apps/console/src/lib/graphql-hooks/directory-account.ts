import { useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useGraphQLClient } from '@/hooks/useGraphQLClient'
import {
  DirectoryAccountDirectoryAccountStatus,
  type DirectoryAccountWhereInput,
  type GetAccessReviewAccountsQuery,
  type GetAccessReviewAccountsQueryVariables,
  type GetDirectoriesQuery,
  type GetDirectoriesQueryVariables,
  type DirectoryAccountsWithFilterQuery,
  type DirectoryAccountsWithFilterQueryVariables,
  type CreateDirectoryAccountMutation,
  type CreateDirectoryAccountMutationVariables,
  type UpdateDirectoryAccountMutation,
  type UpdateDirectoryAccountMutationVariables,
  type DeleteDirectoryAccountMutation,
  type DeleteDirectoryAccountMutationVariables,
  type DirectoryAccountQuery,
  type DirectoryAccountQueryVariables,
} from '@repo/codegen/src/schema'

import { type TPagination } from '@theopenlane/ui/pagination-types'
import {
  GET_ALL_DIRECTORY_ACCOUNTS,
  CREATE_DIRECTORY_ACCOUNT,
  UPDATE_DIRECTORY_ACCOUNT,
  DELETE_DIRECTORY_ACCOUNT,
  DIRECTORY_ACCOUNT,
  GET_ACCESS_REVIEW_ACCOUNTS,
  GET_DIRECTORIES,
} from '@repo/codegen/query/directory-account'
import { ObjectTypes } from '@repo/codegen/src/type-names'
import { MAX_CONNECTION_RESULTS } from '@/constants/pagination'
import { getNodes } from '@/lib/graphql-hooks/connection'
import { fetchAllConnectionNodes } from '@/lib/graphql-hooks/fetch-all-connection-nodes'
import { compareNatural } from '@/lib/sort'
import { useHasObjectType } from '@/lib/subscription-plan/hooks/use-module-access'
import { vendorIntegrationWhere } from '@/lib/graphql-hooks/vendor-directory'

type GetAllDirectoryAccountsArgs = {
  where?: DirectoryAccountsWithFilterQueryVariables['where']
  orderBy?: DirectoryAccountsWithFilterQueryVariables['orderBy']
  pagination?: TPagination
  enabled?: boolean
}

export type DirectoryAccountsNode = NonNullable<NonNullable<NonNullable<DirectoryAccountsWithFilterQuery['directoryAccounts']>['edges']>[number]>['node']

export type DirectoryAccountsNodeNonNull = NonNullable<DirectoryAccountsNode>

export const useDirectoryAccountsWithFilter = ({ where, orderBy, pagination, enabled = true }: GetAllDirectoryAccountsArgs) => {
  const { client } = useGraphQLClient()
  const queryResult = useQuery<DirectoryAccountsWithFilterQuery, unknown>({
    queryKey: ['directoryAccounts', where, orderBy, pagination?.page, pagination?.pageSize],
    queryFn: async (): Promise<DirectoryAccountsWithFilterQuery> => {
      const result = await client.request<DirectoryAccountsWithFilterQuery>(GET_ALL_DIRECTORY_ACCOUNTS, { where, orderBy, ...pagination?.query })
      return result
    },
    enabled,
  })

  const edges = queryResult.data?.directoryAccounts?.edges ?? []

  const directoryAccountsNodes: DirectoryAccountsNodeNonNull[] = edges.filter((edge) => edge != null).map((edge) => edge?.node as DirectoryAccountsNodeNonNull)

  return { ...queryResult, directoryAccountsNodes }
}

export const useCreateDirectoryAccount = () => {
  const { client } = useGraphQLClient()
  const queryClient = useQueryClient()
  return useMutation<CreateDirectoryAccountMutation, unknown, CreateDirectoryAccountMutationVariables>({
    mutationFn: async (variables) => client.request(CREATE_DIRECTORY_ACCOUNT, variables),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['directoryAccounts'] })
    },
  })
}

export const useUpdateDirectoryAccount = () => {
  const { client } = useGraphQLClient()
  const queryClient = useQueryClient()
  return useMutation<UpdateDirectoryAccountMutation, unknown, UpdateDirectoryAccountMutationVariables>({
    mutationFn: async (variables) => client.request(UPDATE_DIRECTORY_ACCOUNT, variables),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['directoryAccounts'] })
    },
  })
}

export const useDeleteDirectoryAccount = () => {
  const { client } = useGraphQLClient()
  const queryClient = useQueryClient()
  return useMutation<DeleteDirectoryAccountMutation, unknown, DeleteDirectoryAccountMutationVariables>({
    mutationFn: async (variables) => client.request(DELETE_DIRECTORY_ACCOUNT, variables),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['directoryAccounts'] })
    },
  })
}

export const useDirectoryAccount = (directoryAccountId?: DirectoryAccountQueryVariables['directoryAccountId']) => {
  const { client } = useGraphQLClient()
  return useQuery<DirectoryAccountQuery, unknown>({
    queryKey: ['directoryAccounts', directoryAccountId],
    queryFn: async (): Promise<DirectoryAccountQuery> => {
      const result = await client.request(DIRECTORY_ACCOUNT, { directoryAccountId })
      return result as DirectoryAccountQuery
    },
    enabled: !!directoryAccountId,
  })
}

type TDirectory = { name: string; accountCount: number; sourceDefinitionID?: string | null }

const IN_DIRECTORY = { removedAtIsNil: true, statusNEQ: DirectoryAccountDirectoryAccountStatus.DELETED } satisfies DirectoryAccountWhereInput

const directoryWhere = (directoryName: string): DirectoryAccountWhereInput => ({ ...IN_DIRECTORY, directoryName })

export const useDirectories = ({ directoryName, vendorId }: { directoryName?: string; vendorId?: string } = {}) => {
  const { client } = useGraphQLClient()
  const where: DirectoryAccountWhereInput = {
    ...(directoryName ? directoryWhere(directoryName) : { ...IN_DIRECTORY, directoryNameNotNil: true }),
    ...(vendorId ? { hasIntegrationWith: vendorIntegrationWhere(vendorId) } : {}),
  }

  const queryResult = useQuery({
    queryKey: ['directoryAccounts', 'directories', where],
    queryFn: () =>
      fetchAllConnectionNodes(
        async (after) =>
          (
            await client.request<GetDirectoriesQuery, GetDirectoriesQueryVariables>(GET_DIRECTORIES, {
              where,
              first: MAX_CONNECTION_RESULTS,
              after,
            })
          ).directoryAccountsGroupBy,
      ),
    placeholderData: undefined,
  })

  const directories = useMemo<TDirectory[]>(
    () =>
      (queryResult.data ?? [])
        .flatMap(({ key, count, directoryAccounts }) => (key?.trim() ? [{ name: key, accountCount: count, sourceDefinitionID: getNodes(directoryAccounts)[0]?.sourceDefinitionID }] : []))
        .sort((a, b) => compareNatural(a.name, b.name)),
    [queryResult.data],
  )

  return { ...queryResult, directories }
}

export type TAccessReviewAccount = NonNullable<NonNullable<NonNullable<GetAccessReviewAccountsQuery['directoryAccounts']['edges']>[number]>['node']>

const EMPTY_ACCOUNTS: TAccessReviewAccount[] = []

export const useAccessReviewAccounts = (directoryName: string) => {
  const { client } = useGraphQLClient()
  const withPersonnel = useHasObjectType(ObjectTypes.IDENTITY_HOLDER)

  const queryResult = useQuery({
    queryKey: ['directoryAccounts', 'accessReview', directoryName, withPersonnel],
    queryFn: () =>
      fetchAllConnectionNodes(
        async (after) =>
          (
            await client.request<GetAccessReviewAccountsQuery, GetAccessReviewAccountsQueryVariables>(GET_ACCESS_REVIEW_ACCOUNTS, {
              where: directoryWhere(directoryName),
              first: MAX_CONNECTION_RESULTS,
              after,
              withPersonnel,
            })
          ).directoryAccounts,
      ),
    enabled: !!directoryName,
    placeholderData: undefined,
  })

  return { ...queryResult, accounts: queryResult.data ?? EMPTY_ACCOUNTS, withPersonnel }
}
