import { useQuery, useMutation, useQueryClient, useInfiniteQuery, type InfiniteData } from '@tanstack/react-query'
import { useMemo } from 'react'
import { useGraphQLClient } from '@/hooks/useGraphQLClient'
import {
  type Entity,
  type EntitiesWithFilterQuery,
  type EntitiesWithFilterQueryVariables,
  type CreateEntityMutation,
  type CreateEntityMutationVariables,
  type CreateEntityInput,
  type EntityBulkCreatePayload,
  type UpdateEntityMutation,
  type UpdateEntityMutationVariables,
  type DeleteEntityMutation,
  type DeleteEntityMutationVariables,
  type EntityQuery,
  type EntityQueryVariables,
  type CreateBulkCsvEntityMutation,
  type CreateBulkCsvEntityMutationVariables,
  type UpdateBulkEntityMutation,
  type UpdateBulkEntityMutationVariables,
  type DeleteBulkEntityMutation,
  type DeleteBulkEntityMutationVariables,
  type GetEntityAssociationsQuery,
  type GetEntityCommentsQuery,
  type GetEntityCommentsQueryVariables,
  type GetEntityFilesPaginatedQuery,
  type UpdateEntityWithFilesMutationVariables,
  type CreateEntityWithFilesMutationVariables,
  type EntitiesCatalogQuery,
  type EntitiesCatalogQueryVariables,
  type GetAdoptedEntitiesQuery,
  type GetAdoptedEntitiesQueryVariables,
  type AdoptEntityMutation,
  type AdoptEntityMutationVariables,
  type FileOrder,
  type FileWhereInput,
  type InputMaybe,
} from '@repo/codegen/src/schema'
import { fetchGraphQLWithUpload } from '@/lib/fetchGraphql'
import { type TPagination } from '@repo/ui/pagination-types'
import {
  GET_ALL_ENTITIES,
  GET_ENTITY_OPTIONS,
  CREATE_ENTITY,
  CREATE_BULK_ENTITY,
  UPDATE_ENTITY,
  DELETE_ENTITY,
  ENTITY,
  CREATE_CSV_BULK_ENTITY,
  BULK_EDIT_ENTITY,
  BULK_DELETE_ENTITY,
  GET_ENTITY_ASSOCIATIONS,
  GET_ENTITY_COMMENTS,
  GET_ENTITY_FILES_PAGINATED,
  UPDATE_ENTITY_WITH_FILES,
  CREATE_ENTITY_WITH_FILES,
  GET_ENTITIES_CATALOG,
  GET_ADOPTED_ENTITIES,
  ADOPT_ENTITY,
} from '@repo/codegen/query/entity'

type GetAllEntitiesArgs = {
  where?: EntitiesWithFilterQueryVariables['where']
  orderBy?: EntitiesWithFilterQueryVariables['orderBy']
  pagination?: TPagination
  enabled?: boolean
}

export type EntitiesNode = NonNullable<NonNullable<NonNullable<EntitiesWithFilterQuery['entities']>['edges']>[number]>['node']

export type EntitiesNodeNonNull = NonNullable<EntitiesNode>

export const useEntitiesWithFilter = ({ where, orderBy, pagination, enabled = true }: GetAllEntitiesArgs) => {
  const { client } = useGraphQLClient()
  const queryResult = useQuery<EntitiesWithFilterQuery, unknown>({
    queryKey: ['entities', where, orderBy, pagination?.page, pagination?.pageSize],
    queryFn: async (): Promise<EntitiesWithFilterQuery> => {
      const result = await client.request<EntitiesWithFilterQuery>(GET_ALL_ENTITIES, { where, orderBy, ...pagination?.query })
      return result
    },
    enabled,
  })

  const entitiesNodes: EntitiesNodeNonNull[] = useMemo(() => (queryResult.data?.entities?.edges ?? []).flatMap((edge) => (edge?.node ? [edge.node as EntitiesNodeNonNull] : [])), [queryResult.data])

  return { ...queryResult, entitiesNodes }
}

export const VENDOR_ENTITY_TYPE_WHERE = { hasEntityTypeWith: [{ name: 'vendor' }] }

export const vendorSearchWhere = (term: string) => (term ? { or: [{ displayNameContainsFold: term }, { nameContainsFold: term }] } : undefined)

export const vendorDisplayName = (vendor: { id: string; name?: string | null; displayName?: string | null }) => vendor.displayName || vendor.name || vendor.id

const VENDOR_WITH_CONTACTS_WHERE = { ...VENDOR_ENTITY_TYPE_WHERE, hasContacts: true }

export type EntityOption = Pick<Entity, 'id' | 'name' | 'displayName'>

interface EntityOptionsResult {
  entities?: {
    edges?: Array<{ node?: EntityOption | null } | null> | null
  } | null
}

export const useVendorsWithFilter = ({ where, orderBy, pagination, enabled }: GetAllEntitiesArgs = {}) => {
  const vendorWhere = { ...where, ...VENDOR_ENTITY_TYPE_WHERE, systemOwned: false }
  const { entitiesNodes, ...rest } = useEntitiesWithFilter({ where: vendorWhere, orderBy, pagination, enabled })
  return { ...rest, vendorNodes: entitiesNodes }
}

export const useVendorOptions = ({ first = 100, enabled = true }: { first?: number; enabled?: boolean } = {}) => {
  const { client } = useGraphQLClient()

  const queryResult = useQuery<EntityOptionsResult, unknown>({
    queryKey: ['entities', 'options', VENDOR_WITH_CONTACTS_WHERE, first],
    queryFn: () => client.request<EntityOptionsResult>(GET_ENTITY_OPTIONS, { where: VENDOR_WITH_CONTACTS_WHERE, first }),
    enabled,
  })

  const vendorOptions = useMemo(
    () => (queryResult.data?.entities?.edges ?? []).flatMap((edge) => (edge?.node ? [{ label: edge.node.displayName || edge.node.name || edge.node.id, value: edge.node.id }] : [])),
    [queryResult.data],
  )

  return { ...queryResult, vendorOptions }
}

export const useCreateEntity = () => {
  const { client } = useGraphQLClient()
  const queryClient = useQueryClient()
  return useMutation<CreateEntityMutation, unknown, CreateEntityMutationVariables>({
    mutationFn: async (variables) => client.request(CREATE_ENTITY, variables),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['entities'] })
    },
  })
}

type CreateBulkEntityMutation = {
  createBulkEntity: EntityBulkCreatePayload
}

type CreateBulkEntityMutationVariables = {
  input?: CreateEntityInput[]
  entityTypeName?: string
}

export const useCreateBulkEntity = () => {
  const { client } = useGraphQLClient()
  const queryClient = useQueryClient()
  return useMutation<CreateBulkEntityMutation, unknown, CreateBulkEntityMutationVariables>({
    mutationFn: async (variables) => client.request(CREATE_BULK_ENTITY, variables),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['entities'] })
    },
  })
}

export const useUpdateEntity = () => {
  const { client } = useGraphQLClient()
  const queryClient = useQueryClient()
  return useMutation<UpdateEntityMutation, unknown, UpdateEntityMutationVariables>({
    mutationFn: async (variables) => client.request(UPDATE_ENTITY, variables),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['entities'] })
    },
  })
}

export const useDeleteEntity = () => {
  const { client } = useGraphQLClient()
  const queryClient = useQueryClient()
  return useMutation<DeleteEntityMutation, unknown, DeleteEntityMutationVariables>({
    mutationFn: async (variables) => client.request(DELETE_ENTITY, variables),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['entities'] })
    },
  })
}

export const useGetEntityComments = (entityId: string) => {
  const { client } = useGraphQLClient()

  return useQuery<GetEntityCommentsQuery, unknown>({
    queryKey: ['entityComments', entityId],
    queryFn: async () => client.request<GetEntityCommentsQuery, GetEntityCommentsQueryVariables>(GET_ENTITY_COMMENTS, { entityId }),
    enabled: !!entityId,
  })
}

export const useEntity = (entityId?: EntityQueryVariables['entityId']) => {
  const { client } = useGraphQLClient()
  return useQuery<EntityQuery, unknown>({
    queryKey: ['entities', entityId],
    queryFn: async (): Promise<EntityQuery> => {
      const result = await client.request(ENTITY, { entityId })
      return result as EntityQuery
    },
    enabled: !!entityId,
  })
}

export const useCreateBulkCSVEntity = () => {
  const { queryClient } = useGraphQLClient()
  return useMutation<CreateBulkCsvEntityMutation, unknown, CreateBulkCsvEntityMutationVariables>({
    mutationFn: async (variables) => fetchGraphQLWithUpload({ query: CREATE_CSV_BULK_ENTITY, variables }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['entities'] })
    },
  })
}

export const useBulkEditEntity = () => {
  const { client, queryClient } = useGraphQLClient()
  return useMutation<UpdateBulkEntityMutation, unknown, UpdateBulkEntityMutationVariables>({
    mutationFn: async (variables) => client.request(BULK_EDIT_ENTITY, variables),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['entities'] })
    },
  })
}

export const useBulkDeleteEntity = () => {
  const { client, queryClient } = useGraphQLClient()
  return useMutation<DeleteBulkEntityMutation, unknown, DeleteBulkEntityMutationVariables>({
    mutationFn: async (variables) => client.request(BULK_DELETE_ENTITY, variables),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['entities'] })
    },
  })
}

export const useGetEntityAssociations = (entityId?: string) => {
  const { client } = useGraphQLClient()
  return useQuery<GetEntityAssociationsQuery, unknown>({
    queryKey: ['entities', entityId, 'associations'],
    queryFn: async () => client.request<GetEntityAssociationsQuery>(GET_ENTITY_ASSOCIATIONS, { entityId: entityId as string }),
    enabled: !!entityId,
  })
}

type EntityFilesPaginationArgs = {
  entityId?: string | null
  orderBy?: InputMaybe<Array<FileOrder> | FileOrder>
  pagination?: TPagination
  where?: FileWhereInput
}

export const useGetEntityFilesPaginated = ({ entityId, orderBy, pagination, where }: EntityFilesPaginationArgs) => {
  const { client } = useGraphQLClient()

  const queryResult = useQuery<GetEntityFilesPaginatedQuery, unknown>({
    queryKey: ['entityFiles', entityId, orderBy, pagination?.page, pagination?.pageSize, where],
    queryFn: async () =>
      client.request(GET_ENTITY_FILES_PAGINATED, {
        entityId,
        orderBy,
        where,
        ...pagination?.query,
      }),
    enabled: !!entityId,
  })

  const entity = queryResult.data?.entity
  const files = useMemo(() => entity?.files?.edges?.flatMap((edge) => (edge?.node ? [edge.node] : [])) ?? [], [entity])
  const pageInfo = entity?.files?.pageInfo
  const totalCount = entity?.files?.totalCount

  return {
    ...queryResult,
    files,
    pageInfo,
    totalCount,
  }
}

export const useUploadEntityFiles = () => {
  const { queryClient } = useGraphQLClient()

  return useMutation<UpdateEntityMutation, unknown, UpdateEntityWithFilesMutationVariables>({
    mutationFn: async (variables) => fetchGraphQLWithUpload({ query: UPDATE_ENTITY_WITH_FILES, variables }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['entityFiles'] })
      queryClient.invalidateQueries({ queryKey: ['entities'] })
    },
  })
}

export const useCreateEntityWithFiles = () => {
  const { queryClient } = useGraphQLClient()

  return useMutation<CreateEntityMutation, unknown, CreateEntityWithFilesMutationVariables>({
    mutationFn: async (variables) => fetchGraphQLWithUpload({ query: CREATE_ENTITY_WITH_FILES, variables }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['entities'] })
    },
  })
}

export const useUpdateEntityLogo = () => {
  const { queryClient } = useGraphQLClient()

  return useMutation<UpdateEntityMutation, unknown, UpdateEntityWithFilesMutationVariables>({
    mutationFn: async (variables) => fetchGraphQLWithUpload({ query: UPDATE_ENTITY_WITH_FILES, variables }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['entities'] })
    },
  })
}

export type EntitiesCatalogNode = NonNullable<NonNullable<NonNullable<EntitiesCatalogQuery['entitiesCatalog']>['edges']>[number]>['node']

export type EntitiesCatalogNodeNonNull = NonNullable<EntitiesCatalogNode>

export const ENTITIES_CATALOG_PAGE_SIZE = 20

type EntitiesCatalogArgs = {
  where?: EntitiesCatalogQueryVariables['where']
  orderBy?: EntitiesCatalogQueryVariables['orderBy']
  enabled?: boolean
}

type EntitiesCatalogKey = ['entitiesCatalog', EntitiesCatalogArgs['where'], EntitiesCatalogArgs['orderBy']]

export const useEntitiesCatalogInfinite = ({ where, orderBy, enabled = true }: EntitiesCatalogArgs = {}) => {
  const { client } = useGraphQLClient()

  const queryResult = useInfiniteQuery<EntitiesCatalogQuery, Error, InfiniteData<EntitiesCatalogQuery>, EntitiesCatalogKey, string | undefined>({
    queryKey: ['entitiesCatalog', where, orderBy],
    queryFn: ({ pageParam }) => client.request<EntitiesCatalogQuery, EntitiesCatalogQueryVariables>(GET_ENTITIES_CATALOG, { where, orderBy, first: ENTITIES_CATALOG_PAGE_SIZE, after: pageParam }),
    initialPageParam: undefined,
    getNextPageParam: (last) => (last.entitiesCatalog.pageInfo.hasNextPage ? (last.entitiesCatalog.pageInfo.endCursor ?? undefined) : undefined),
    enabled,
  })

  const pages = queryResult.data?.pages
  const catalogNodes = useMemo<EntitiesCatalogNodeNonNull[]>(() => (pages ?? []).flatMap((page) => page.entitiesCatalog.edges?.flatMap((edge) => (edge?.node ? [edge.node] : [])) ?? []), [pages])
  const totalCount = pages?.[0]?.entitiesCatalog.totalCount ?? 0

  return { ...queryResult, catalogNodes, totalCount }
}

export const useAdoptedEntities = (catalogIds: string[]) => {
  const { client } = useGraphQLClient()
  return useQuery<GetAdoptedEntitiesQuery, unknown>({
    queryKey: ['entities', 'adopted', catalogIds],
    queryFn: () => client.request<GetAdoptedEntitiesQuery, GetAdoptedEntitiesQueryVariables>(GET_ADOPTED_ENTITIES, { catalogIds, first: catalogIds.length }),
    enabled: catalogIds.length > 0,
  })
}

export const useAdoptEntity = () => {
  const { client, queryClient } = useGraphQLClient()

  return useMutation<AdoptEntityMutation, unknown, AdoptEntityMutationVariables>({
    mutationFn: async (variables) => client.request(ADOPT_ENTITY, variables),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['entities'] })
    },
  })
}
