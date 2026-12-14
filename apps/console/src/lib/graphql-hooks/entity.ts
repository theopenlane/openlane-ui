import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useMemo } from 'react'
import { useGraphQLClient } from '@/hooks/useGraphQLClient'
import { getNodes } from '@/lib/graphql-hooks/connection'
import { fetchAllConnectionNodes } from '@/lib/graphql-hooks/fetch-all-connection-nodes'
import { createAliasedBatchBuilder } from '@/lib/graphql-aliased-batch'
import { withPerRootPartialData } from '@/lib/graphql-partial-data'
import { chunk } from '@/utils/async'
import { isRecord } from '@/utils/type-guards'
import { MAX_CONNECTION_RESULTS } from '@/constants/pagination'
import type { VendorsByInstallation } from '@/lib/directory-memberships/group-memberships'
import {
  type Entity,
  type EntitiesWithFilterQuery,
  type EntitiesWithFilterQueryVariables,
  type EntityWhereInput,
  type VendorRiskRatingCountsQuery,
  type CreateEntityMutation,
  type CreateEntityMutationVariables,
  type CreateEntityInput,
  type EntityBulkCreatePayload,
  type UpdateEntityMutation,
  type UpdateEntityMutationVariables,
  type DeleteEntityMutation,
  type DeleteEntityMutationVariables,
  type EntityQuery,
  type GetVendorMetadataQuery,
  type GetVendorMetadataQueryVariables,
  type GetVendorInstallationsQuery,
  type GetVendorInstallationsQueryVariables,
  type GetVendorsByInstallationQuery,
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
  type FileOrder,
  type FileWhereInput,
  type InputMaybe,
} from '@repo/codegen/src/schema'
import { fetchGraphQLWithUpload } from '@/lib/fetchGraphql'
import { type TPagination } from '@theopenlane/ui/pagination-types'
import { getObjectDisplayName } from '@/utils/object-display-name'
import {
  GET_ALL_ENTITIES,
  GET_VENDOR_RISK_RATING_COUNTS,
  GET_ENTITY_OPTIONS,
  GET_VENDOR_METADATA,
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
  GET_VENDOR_INSTALLATIONS,
  GET_VENDORS_BY_INSTALLATION,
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

export const HAS_VENDOR_WHERE = { hasEntitiesWith: [VENDOR_ENTITY_TYPE_WHERE] }

export const vendorSearchWhere = (term: string) => (term ? { or: [{ displayNameContainsFold: term }, { nameContainsFold: term }] } : undefined)

export const vendorDisplayName = (vendor: { id: string; name?: string | null; displayName?: string | null }) => getObjectDisplayName(vendor) || vendor.id

const VENDOR_WITH_CONTACTS_WHERE = { ...VENDOR_ENTITY_TYPE_WHERE, hasContacts: true }

export type EntityOption = Pick<Entity, 'id' | 'name' | 'displayName'>

interface EntityOptionsResult {
  entities?: {
    edges?: Array<{ node?: EntityOption | null } | null> | null
  } | null
}

export const vendorEntitiesWhere = (where?: EntityWhereInput | null): EntityWhereInput => ({ ...where, ...VENDOR_ENTITY_TYPE_WHERE, systemOwned: false })

export const useVendorsWithFilter = ({ where, orderBy, pagination, enabled }: GetAllEntitiesArgs = {}) => {
  const { entitiesNodes, ...rest } = useEntitiesWithFilter({ where: vendorEntitiesWhere(where), orderBy, pagination, enabled })
  return { ...rest, vendorNodes: entitiesNodes }
}

type TUseVendorOptionsArgs = { where?: EntityWhereInput; first?: number; enabled?: boolean }

export const useVendorOptions = ({ where = VENDOR_WITH_CONTACTS_WHERE, first = 100, enabled = true }: TUseVendorOptionsArgs = {}) => {
  const { client } = useGraphQLClient()

  const queryResult = useQuery<EntityOptionsResult, unknown>({
    queryKey: ['entities', 'options', where, first],
    queryFn: () => client.request<EntityOptionsResult>(GET_ENTITY_OPTIONS, { where, first }),
    enabled,
  })

  const vendorOptions = useMemo(
    () => (queryResult.data?.entities?.edges ?? []).flatMap((edge) => (edge?.node ? [{ label: edge.node.displayName || edge.node.name || edge.node.id, value: edge.node.id }] : [])),
    [queryResult.data],
  )

  return { ...queryResult, vendorOptions }
}

const isScalarMetadataValue = (value: unknown) => value === null || typeof value !== 'object'

const metadataKeysByUsage = (vendors: { vendorMetadata: unknown }[]): string[] => {
  const usage = new Map<string, number>()
  vendors.forEach(({ vendorMetadata }) => {
    if (!isRecord(vendorMetadata)) return
    Object.entries(vendorMetadata).forEach(([rawKey, value]) => {
      const key = rawKey.trim()
      if (key && isScalarMetadataValue(value)) usage.set(key, (usage.get(key) ?? 0) + 1)
    })
  })
  return [...usage].sort(([keyA, countA], [keyB, countB]) => countB - countA || keyA.localeCompare(keyB)).map(([key]) => key)
}

const VENDOR_METADATA_KEYS_QUERY_KEY = ['vendor-metadata-keys']

const NO_METADATA_KEYS: string[] = []

export const useVendorMetadataKeys = ({ enabled }: { enabled: boolean }): string[] => {
  const { client } = useGraphQLClient()

  const { data } = useQuery<string[], unknown>({
    queryKey: VENDOR_METADATA_KEYS_QUERY_KEY,
    queryFn: async ({ signal }) => {
      const vendors = await fetchAllConnectionNodes(async (after) => {
        const page = await client.request<GetVendorMetadataQuery, GetVendorMetadataQueryVariables>({
          document: GET_VENDOR_METADATA,
          variables: { where: vendorEntitiesWhere(), first: MAX_CONNECTION_RESULTS, after },
          signal,
        })
        return page.entities
      })
      return metadataKeysByUsage(vendors)
    },
    enabled,
    placeholderData: undefined,
  })

  return data ?? NO_METADATA_KEYS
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
      queryClient.invalidateQueries({ queryKey: VENDOR_METADATA_KEYS_QUERY_KEY, refetchType: 'none' })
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

export const useVendorInstallations = (entityId: string, enabled: boolean) => {
  const { client } = useGraphQLClient()
  const queryResult = useQuery<GetVendorInstallationsQuery, unknown>({
    queryKey: ['entities', entityId, 'installations'],
    queryFn: () => client.request<GetVendorInstallationsQuery, GetVendorInstallationsQueryVariables>(GET_VENDOR_INSTALLATIONS, { entityId }),
    enabled: enabled && !!entityId,
  })

  const installations = useMemo(() => (enabled ? getNodes(queryResult.data?.entity.integrations) : []), [enabled, queryResult.data])

  return { ...queryResult, installations }
}

const VENDOR_LOOKUP_BATCH_SIZE = 15

const buildVendorsByInstallationsRequest = createAliasedBatchBuilder(GET_VENDORS_BY_INSTALLATION, 'GetVendorsByInstallations')

type TVendorsByInstallationBatch = Record<string, GetVendorsByInstallationQuery['entities']>

export const useVendorsByInstallation = (installationIds: string[]): VendorsByInstallation => {
  const { client } = useGraphQLClient()
  const uniqueIds = useMemo(() => [...new Set(installationIds.filter(Boolean))].sort(), [installationIds])

  const { data } = useQuery({
    queryKey: ['entities', 'by-installations', uniqueIds],
    queryFn: async () => {
      const batches = await Promise.all(
        chunk(uniqueIds, VENDOR_LOOKUP_BATCH_SIZE).map(async (ids) => {
          const { document, variables, aliases } = buildVendorsByInstallationsRequest(ids)
          const result = await withPerRootPartialData(client.request<TVendorsByInstallationBatch>(document, variables))
          return ids.map((id, index) => [id, result[aliases[index]]] as const)
        }),
      )
      return Object.fromEntries(batches.flat())
    },
    enabled: uniqueIds.length > 0,
  })

  return useMemo(() => new Map(uniqueIds.map((id) => [id, data?.[id]] as const)), [uniqueIds, data])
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

export const useVendorRiskRatingCounts = () => {
  const { client } = useGraphQLClient()
  return useQuery({
    queryKey: ['entities', 'riskRatingCounts'],
    queryFn: () => client.request<VendorRiskRatingCountsQuery>(GET_VENDOR_RISK_RATING_COUNTS, { where: vendorEntitiesWhere() }),
  })
}
