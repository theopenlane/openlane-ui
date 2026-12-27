import { type InfiniteData, useInfiniteQuery, useMutation, useQuery } from '@tanstack/react-query'
import { useGraphQLClient } from '@/hooks/useGraphQLClient'

import {
  CREATE_CONTROLS_BY_CLONE,
  CREATE_STANDARD,
  DELETE_STANDARD,
  GET_ALL_STANDARDS,
  GET_ALL_STANDARDS_SELECT,
  GET_STANDARD_CATEGORIES,
  GET_STANDARD_DETAILS,
  GET_STANDARDS_CATALOG,
  GET_STANDARDS_PAGINATED,
  UPDATE_STANDARD,
} from '@repo/codegen/query/standard'

import {
  type CloneControlInput,
  type CreateControlsByCloneMutation,
  type GetAllStandardsQuery,
  type GetAllStandardsSelectQuery,
  type GetStandardCategoriesQuery,
  type GetStandardDetailsQuery,
  type GetStandardsCatalogQuery,
  type CreateStandardMutation,
  type CreateStandardMutationVariables,
  type UpdateStandardMutation,
  type UpdateStandardMutationVariables,
  type DeleteStandardMutation,
  type DeleteStandardMutationVariables,
  type GetStandardsPaginatedQuery,
  type GetStandardsPaginatedQueryVariables,
  type StandardWhereInput,
  OrderDirection,
  StandardOrderField,
} from '@repo/codegen/src/schema'
import { useMemo } from 'react'
import { fetchGraphQLWithUpload } from '../fetchGraphql'
import { EXCLUDE_SYSTEM_STANDARDS_WHERE } from '@/constants/standards'
import { type TSystemStandard } from '@/constants/system-standards'
import { mergeWhere } from '@/lib/merge-where'
import { getNodes } from './connection'
import { CONTROL_GROUP_KEYS_QUERY_KEY } from '@/lib/graphql-hooks/control-group-keys'

type TStandardsQueryArgs = {
  where?: StandardWhereInput | null
  enabled?: boolean
  includeSystemStandards?: boolean
}

const resolveStandardsWhere = (where: TStandardsQueryArgs['where'], includeSystemStandards?: boolean): StandardWhereInput =>
  mergeWhere<StandardWhereInput>([where, includeSystemStandards ? undefined : EXCLUDE_SYSTEM_STANDARDS_WHERE])

export const useGetStandards = ({ where, enabled = true, includeSystemStandards }: TStandardsQueryArgs) => {
  const { client } = useGraphQLClient()
  const effectiveWhere = resolveStandardsWhere(where, includeSystemStandards)

  const queryResult = useQuery<GetAllStandardsQuery>({
    queryKey: ['standards', effectiveWhere],
    queryFn: () => client.request(GET_ALL_STANDARDS, { where: effectiveWhere }),
    enabled,
  })

  return {
    ...queryResult,
    isLoading: queryResult.isPending,
  }
}

export type StandardCatalogNode = NonNullable<NonNullable<NonNullable<GetStandardsCatalogQuery['standards']['edges']>[number]>['node']>

export const useGetStandardsCatalog = ({ where, enabled = true }: Omit<TStandardsQueryArgs, 'includeSystemStandards'>) => {
  const { client } = useGraphQLClient()
  const effectiveWhere = resolveStandardsWhere(where, false)

  const queryResult = useQuery<GetStandardsCatalogQuery, Error, StandardCatalogNode[]>({
    queryKey: ['standards', 'catalog', effectiveWhere],
    queryFn: () => client.request(GET_STANDARDS_CATALOG, { where: effectiveWhere }),
    select: (data) => getNodes(data.standards),
    enabled,
  })

  return { ...queryResult, standards: queryResult.data ?? [] }
}

export const useGetStandardDetails = (standardId: string | null) => {
  const { client } = useGraphQLClient()

  return useQuery<GetStandardDetailsQuery>({
    queryKey: ['standards', standardId],
    queryFn: () => client.request(GET_STANDARD_DETAILS, { standardId }),
    enabled: !!standardId,
  })
}

export const useStandardCategories = ({ enabled = true }: { enabled?: boolean } = {}) => {
  const { client } = useGraphQLClient()
  const where = resolveStandardsWhere({ standardTypeNotNil: true }, false)

  const queryResult = useQuery<GetStandardCategoriesQuery, Error, string[]>({
    queryKey: ['standards', 'categories', where],
    queryFn: () => client.request(GET_STANDARD_CATEGORIES, { where }),
    select: (data) => {
      const categories = getNodes(data.standards).flatMap(({ standardType }) => standardType?.trim() || [])
      return [...new Map(categories.map((category) => [category.toLowerCase(), category])).values()].sort((a, b) => a.localeCompare(b))
    },
    enabled,
  })

  return { ...queryResult, categories: queryResult.data ?? [] }
}

export const useCloneControls = () => {
  const { client, queryClient } = useGraphQLClient()

  return useMutation<CreateControlsByCloneMutation, Error, { input: CloneControlInput }>({
    mutationFn: ({ input }) => client.request(CREATE_CONTROLS_BY_CLONE, { input }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: CONTROL_GROUP_KEYS_QUERY_KEY })
    },
  })
}

export const useStandardsSelect = ({ where, enabled = true, includeSystemStandards }: TStandardsQueryArgs) => {
  const { client } = useGraphQLClient()
  const effectiveWhere = resolveStandardsWhere(where, includeSystemStandards)

  const res = useQuery<GetAllStandardsSelectQuery>({
    queryKey: ['standards', effectiveWhere, 'select'],
    queryFn: () => client.request(GET_ALL_STANDARDS_SELECT, { where: effectiveWhere }),
    enabled,
  })

  const standardOptions = useMemo(() => {
    const sorted = getNodes(res.data?.standards).sort((a, b) => (a.shortName || '').localeCompare(b.shortName || ''))

    return sorted.map((framework) => ({
      label: framework.shortName || '',
      value: framework.id || '',
    }))
  }, [res.data])

  return {
    standardOptions,
    ...res,
  }
}

export const useSystemStandard = (systemStandard: TSystemStandard) => {
  const res = useStandardsSelect({
    where: { framework: systemStandard.framework, systemOwned: true, isPublic: true },
    includeSystemStandards: true,
  })

  return {
    ...res,
    standardId: res.data?.standards?.edges?.[0]?.node?.id,
  }
}

export const useCreateStandard = () => {
  const { client, queryClient } = useGraphQLClient()

  return useMutation<CreateStandardMutation, unknown, CreateStandardMutationVariables>({
    mutationFn: async (variables) => {
      const { input, logoFile } = variables
      if (logoFile) {
        return fetchGraphQLWithUpload({
          query: CREATE_STANDARD,
          variables: {
            input,
            logoFile,
          },
        })
      }

      return client.request<CreateStandardMutation, CreateStandardMutationVariables>(CREATE_STANDARD, variables)
    },

    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['standards'] })
    },
  })
}

export const useUpdateStandard = () => {
  const { client, queryClient } = useGraphQLClient()

  return useMutation<UpdateStandardMutation, unknown, UpdateStandardMutationVariables>({
    mutationFn: async (variables) => {
      const { input, updateStandardId, logoFile } = variables

      if (logoFile) {
        return fetchGraphQLWithUpload({
          query: UPDATE_STANDARD,
          variables: {
            updateStandardId,
            input,
            logoFile,
          },
        })
      }

      return client.request<UpdateStandardMutation, UpdateStandardMutationVariables>(UPDATE_STANDARD, variables)
    },

    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['standards'] })
    },
  })
}

export const useDeleteStandard = () => {
  const { client, queryClient } = useGraphQLClient()

  return useMutation<DeleteStandardMutation, Error, DeleteStandardMutationVariables>({
    mutationFn: async (variables) => client.request<DeleteStandardMutation, DeleteStandardMutationVariables>(DELETE_STANDARD, variables),

    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['standards'] })
    },
  })
}

type StandardEdge = NonNullable<NonNullable<GetStandardsPaginatedQuery['standards']>['edges']>[number]

export type StandardNode = NonNullable<NonNullable<StandardEdge>['node']>

export const useGetAllStandardsInfinite = ({ where, pageSize, enabled = true, includeSystemStandards }: TStandardsQueryArgs & { pageSize: number }) => {
  const { client } = useGraphQLClient()
  const effectiveWhere = resolveStandardsWhere(where, includeSystemStandards)

  const queryKey = ['standards', 'infinite', effectiveWhere, pageSize] as const

  const queryResult = useInfiniteQuery<GetStandardsPaginatedQuery, Error, InfiniteData<GetStandardsPaginatedQuery>, typeof queryKey, string | null>({
    queryKey,
    initialPageParam: null,
    queryFn: ({ pageParam }) =>
      client.request<GetStandardsPaginatedQuery, GetStandardsPaginatedQueryVariables>(GET_STANDARDS_PAGINATED, {
        first: pageSize,
        after: pageParam ?? undefined,
        where: effectiveWhere,
        orderBy: [{ field: StandardOrderField.short_name, direction: OrderDirection.ASC }],
      }),

    getNextPageParam: (lastPage, _allPages, _lastPageParam, allPageParams) => {
      const pageInfo = lastPage.standards?.pageInfo
      const nextCursor = pageInfo?.endCursor ?? null

      if (!pageInfo?.hasNextPage || nextCursor === null || allPageParams.includes(nextCursor)) {
        return undefined
      }

      return nextCursor
    },

    staleTime: Infinity,
    enabled,
  })

  const pages = queryResult.data?.pages

  const standards: StandardNode[] = useMemo(() => pages?.flatMap((page) => page.standards?.edges?.map((edge) => edge?.node).filter((node): node is StandardNode => !!node) ?? []) ?? [], [pages])

  const lastPage = pages?.at(-1)

  const paginationMeta = {
    totalCount: lastPage?.standards?.totalCount ?? 0,
    pageInfo: lastPage?.standards?.pageInfo,
    isLoading: queryResult.isPending || queryResult.isFetchingNextPage,
  }

  return {
    ...queryResult,
    standards,
    paginationMeta,
    isLoading: queryResult.isPending,
  }
}

export const useGetRecommendedStandards = ({ where, enabled = true, includeSystemStandards }: TStandardsQueryArgs) => {
  const { client } = useGraphQLClient()
  const effectiveWhere = resolveStandardsWhere(where, includeSystemStandards)

  const queryResult = useQuery<StandardNode[]>({
    queryKey: ['standards', 'recommended', effectiveWhere],
    queryFn: async () => {
      const nodes: StandardNode[] = []
      let after: string | undefined = undefined

      do {
        const page: GetStandardsPaginatedQuery = await client.request<GetStandardsPaginatedQuery, GetStandardsPaginatedQueryVariables>(GET_STANDARDS_PAGINATED, {
          where: effectiveWhere,
          first: 100,
          after,
          orderBy: [{ field: StandardOrderField.short_name, direction: OrderDirection.ASC }],
        })

        nodes.push(...(page.standards?.edges?.map((edge) => edge?.node).filter((node): node is StandardNode => !!node) ?? []))

        const pageInfo = page.standards?.pageInfo
        after = pageInfo?.hasNextPage ? (pageInfo.endCursor ?? undefined) : undefined
      } while (after)

      return nodes
    },
    enabled,
    staleTime: Infinity,
  })

  const standards: StandardNode[] = queryResult.data ?? []

  return {
    ...queryResult,
    standards,
    isLoading: queryResult.isPending,
  }
}
