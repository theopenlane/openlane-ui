import { useMutation, useQuery, useQueryClient, useInfiniteQuery, type InfiniteData, type QueryClient } from '@tanstack/react-query'
import type { GraphQLClient } from 'graphql-request'
import { useGraphQLClient } from '@/hooks/useGraphQLClient'
import { compareNatural } from '@/lib/sort'
import {
  CREATE_CONTROL,
  CREATE_CSV_BULK_CONTROL,
  DELETE_CONTROL,
  GET_ALL_CONTROLS,
  GET_CONTROL_BY_ID,
  GET_CONTROL_BY_ID_MINIFIED,
  GET_CONTROL_GROUP_KEYS,
  GET_CONTROL_COUNTS_BY_STATUS,
  GET_CONTROL_SELECT_OPTIONS,
  GET_SUBCONTROL_GROUP_KEYS,
  GET_CONTROLS_PAGINATED,
  UPDATE_CONTROL,
  GET_CONTROLS_PAGINATED_WITH_LIST_FIELDS,
  CONTROL_REPORTS,
  BULK_EDIT_CONTROL,
  GET_SUBCONTROL_IDS_BY_CONTROL,
  CLONE_CSV_BULK_CONTROL,
  GET_CONTROLS_BY_REFCODE,
  GET_CONTROL_RELATED_CONTROLS,
  GET_TEMPLATE_CONTROLS_WITH_MAPPINGS,
  GET_CONTROL_COMMENTS,
  UPDATE_CONTROL_COMMENT,
  CREATE_CSV_BULK_MAPPED_CONTROL,
  DELETE_NOTE,
  BULK_DELETE_CONTROL,
  GET_CONTROL_ASSOCIATIONS_BY_ID,
  GET_CONTROL_EVIDENCE_ASSOCIATIONS,
  GET_CONTROL_NOT_IMPLEMENTED_COUNT,
  INSERT_CONTROL_PLATE_COMMENT,
  GET_CONTROL_DISCUSSION_BY_ID,
  UPDATE_CSV_BULK_CONTROL,
  GET_EXISTING_CONTROLS_FOR_ORGANIZATION,
  GET_AUDITOR_DASHBOARD_CONTROLS,
  GET_CONTROL_IDS,
  GET_CONTROLS_FOR_IMPORT_PREVIEW,
  GET_CONTROL_ACTIVITY,
  GET_CONTROL_SUBCONTROLS,
  GET_CONTROL_UPLOADED_EVIDENCE,
} from '@repo/codegen/query/control'

import {
  type ControlWhereInput,
  type CreateBulkCsvControlMutation,
  type CreateBulkCsvControlMutationVariables,
  type CreateControlMutation,
  type CreateControlMutationVariables,
  type DeleteControlMutation,
  type DeleteControlMutationVariables,
  type GetAllControlsQuery,
  type GetAllControlsQueryVariables,
  type GetControlByIdMinifiedQuery,
  type GetTemplateControlsWithMappingsQuery,
  type GetControlByIdMinifiedQueryVariables,
  type GetControlByIdQuery,
  type GetControlGroupKeysQuery,
  type GetControlGroupKeysQueryVariables,
  ControlGroupByField,
  type GetControlCountsByStatusQuery,
  type GetControlSelectOptionsQuery,
  type GetControlSelectOptionsQueryVariables,
  type GetControlsPaginatedQuery,
  type GetControlsPaginatedQueryVariables,
  type GetSubcontrolGroupKeysQuery,
  type GetSubcontrolGroupKeysQueryVariables,
  SubcontrolGroupByField,
  type UpdateBulkCsvControlMutation,
  type UpdateBulkCsvControlMutationVariables,
  type UpdateControlMutation,
  type UpdateControlMutationVariables,
  type GetControlsPaginatedWithListFieldsQuery,
  type GetControlsPaginatedWithListFieldsQueryVariables,
  type ControlListStandardFieldsFragment,
  type UpdateBulkControlMutation,
  type UpdateBulkControlMutationVariables,
  type GetSubcontrolIdsByControlQuery,
  type GetSubcontrolIdsByControlQueryVariables,
  type CloneBulkCsvControlMutation,
  type CloneBulkCsvControlMutationVariables,
  type GetControlsByRefCodeQuery,
  type GetControlRelatedControlsQuery,
  type GetControlCommentsQuery,
  type GetControlCommentsQueryVariables,
  type UpdateControlCommentMutation,
  type UpdateControlCommentMutationVariables,
  type CreateBulkCsvMappedControlMutation,
  type CreateBulkCsvMappedControlMutationVariables,
  type DeleteNoteMutation,
  type DeleteNoteMutationVariables,
  type DeleteBulkControlMutation,
  type DeleteBulkControlMutationVariables,
  type GetControlAssociationsByIdQuery,
  type GetControlAssociationsByIdQueryVariables,
  type GetControlEvidenceAssociationsQuery,
  type GetControlEvidenceAssociationsQueryVariables,
  type GetNotImplementedControlCountQuery,
  type InsertControlPlateCommentMutation,
  type InsertControlPlateCommentMutationVariables,
  type GetControlDiscussionByIdQuery,
  type GetExistingControlsForOrganizationQuery,
  type ControlReportsQuery,
  type ControlReportsQueryVariables,
  type GetAuditorDashboardControlsQuery,
  type GetAuditorDashboardControlsQueryVariables,
  type GetControlIdsQuery,
  type GetControlIdsQueryVariables,
  ControlReportOrderField,
  OrderDirection,
  type GetControlsForImportPreviewQuery,
  type GetControlsForImportPreviewQueryVariables,
  type ControlActivityQuery,
  type ControlActivityQueryVariables,
  type GetControlSubcontrolsQuery,
  type GetControlSubcontrolsQueryVariables,
  type GetControlUploadedEvidenceQuery,
  type GetControlUploadedEvidenceQueryVariables,
} from '@repo/codegen/src/schema'
import { ObjectTypes } from '@repo/codegen/src/type-names'
import { getNodes } from '@/lib/graphql-hooks/connection'
import { useModuleGatedQuery } from '@/lib/graphql-hooks/use-module-gated-query'
import { evidenceAssociationsQueryKey } from '@/lib/graphql-hooks/evidence-association-keys'
import { type TPagination } from '@theopenlane/ui/pagination-types'
import { fetchGraphQLWithUpload } from '@/lib/fetchGraphql.ts'
import { ExportTooLargeError, fetchAllConnectionNodes } from '@/lib/graphql-hooks/fetch-all-connection-nodes'
import { MAX_CONNECTION_RESULTS } from '@/constants/pagination'
import { CONTROL_GROUP_KEYS_QUERY_KEY } from '@/lib/graphql-hooks/control-group-keys'
import { useCallback, useEffect, useMemo } from 'react'
import { chunk, mapWithConcurrency } from '@/utils/async'

export type ControlByIdNode = GetControlByIdQuery['control']
export type ControlEvidenceItem = NonNullable<NonNullable<NonNullable<NonNullable<GetControlUploadedEvidenceQuery['control']['evidence']>['edges']>[number]>['node']>
export type ControlsByRefcodeEdge = NonNullable<NonNullable<NonNullable<GetControlsByRefCodeQuery['controls']>['edges']>[number]>
export type ControlsByRefcodeNode = NonNullable<ControlsByRefcodeEdge['node']>

export type ControlsNode = NonNullable<NonNullable<NonNullable<NonNullable<GetAllControlsQuery['controls']>['edges']>[number]>['node']>

type UseGetAllControlsArgs = {
  where?: GetAllControlsQueryVariables['where']
  pagination?: TPagination | null
  orderBy?: GetAllControlsQueryVariables['orderBy']
  enabled?: boolean
  includeVars?: Record<string, boolean>
}

const ORG_CONTROLS_PAGE_SIZE = 100

// every custom control in the org, paged in full: a control missed here reads as
// absent and the suggestion surfaces offer to create one that already exists
export const useAllOrgControls = ({ enabled = true }: { enabled?: boolean } = {}) => {
  const { client } = useGraphQLClient()
  const where = { referenceFrameworkIsNil: true, systemOwned: false, isTrustCenterControl: false }

  const { data, fetchNextPage, hasNextPage, isFetchingNextPage, isPending, isError } = useInfiniteQuery<
    GetAllControlsQuery,
    Error,
    InfiniteData<GetAllControlsQuery>,
    ['controls', 'org-custom'],
    string | null
  >({
    queryKey: ['controls', 'org-custom'],
    queryFn: async ({ pageParam }) => client.request(GET_ALL_CONTROLS, { where, after: pageParam, first: ORG_CONTROLS_PAGE_SIZE, includeDescription: true }),
    initialPageParam: null,
    getNextPageParam: (lastPage) => (lastPage.controls?.pageInfo?.hasNextPage ? (lastPage.controls?.pageInfo?.endCursor ?? null) : undefined),
    enabled,
    staleTime: 5 * 60 * 1000,
  })

  useEffect(() => {
    if (hasNextPage && !isFetchingNextPage) fetchNextPage()
  }, [hasNextPage, isFetchingNextPage, fetchNextPage])

  const controls = useMemo(() => (data?.pages ?? []).flatMap((page) => (page.controls?.edges ?? []).flatMap((edge) => (edge?.node ? [edge.node] : []))), [data])

  return { controls, isLoading: enabled && (isPending || hasNextPage || isFetchingNextPage), isError: enabled && isError }
}

export const useGetAllControls = ({ where, pagination, orderBy, enabled = true, includeVars }: UseGetAllControlsArgs) => {
  const { client } = useGraphQLClient()

  const queryResult = useQuery<GetAllControlsQuery>({
    queryKey: ['controls', where, orderBy, pagination?.page, pagination?.pageSize, includeVars],
    queryFn: () =>
      client.request(GET_ALL_CONTROLS, {
        where,
        orderBy,
        ...includeVars,
        ...pagination?.query,
      }),
    enabled,
  })

  const controls = useMemo(() => queryResult.data?.controls?.edges?.map((edge) => edge?.node).filter((node): node is ControlsNode => !!node) ?? [], [queryResult.data])

  const paginationMeta = {
    totalCount: queryResult.data?.controls?.totalCount ?? 0,
    pageInfo: queryResult.data?.controls?.pageInfo,
    isLoading: queryResult.isLoading,
  }

  return {
    ...queryResult,
    controls,
    paginationMeta,
  }
}

export type AuditorDashboardControlNode = NonNullable<NonNullable<NonNullable<GetAuditorDashboardControlsQuery['controls']>['edges']>[number]>['node']

export type AuditorDashboardEvidenceItem = NonNullable<NonNullable<NonNullable<NonNullable<AuditorDashboardControlNode>['evidence']['edges']>[number]>['node']>
export type AuditorDashboardPolicyItem = NonNullable<NonNullable<NonNullable<NonNullable<AuditorDashboardControlNode>['internalPolicies']['edges']>[number]>['node']>
export type AuditorDashboardRelatedControl = NonNullable<NonNullable<AuditorDashboardControlNode>['relatedControls']>[number]

export type AuditorDashboardIncludeVar = Extract<keyof GetAuditorDashboardControlsQueryVariables, `include${string}`>

type UseGetAuditorDashboardControlsArgs = {
  programId: string
  where?: GetAuditorDashboardControlsQueryVariables['where']
  orderBy?: GetAuditorDashboardControlsQueryVariables['orderBy']
  pagination?: TPagination | null
  enabled?: boolean
  includeVars?: Partial<Record<AuditorDashboardIncludeVar, boolean>>
}

export const useGetAuditorDashboardControls = ({ programId, where, orderBy, pagination, enabled = true, includeVars }: UseGetAuditorDashboardControlsArgs) => {
  const { client } = useGraphQLClient()

  const queryResult = useQuery<GetAuditorDashboardControlsQuery, GetAuditorDashboardControlsQueryVariables>({
    queryKey: ['auditor-dashboard-controls', programId, where, orderBy, pagination?.page, pagination?.pageSize, includeVars],
    queryFn: () => client.request(GET_AUDITOR_DASHBOARD_CONTROLS, { programId, where, orderBy, ...includeVars, ...pagination?.query }),
    enabled: enabled && !!programId,
  })

  const controls = useMemo(() => (queryResult.data?.controls?.edges ?? []).flatMap((edge) => (edge?.node ? [edge.node] : [])), [queryResult.data])

  const paginationMeta = {
    totalCount: queryResult.data?.controls?.totalCount ?? 0,
    pageInfo: queryResult.data?.controls?.pageInfo,
    isLoading: queryResult.isLoading,
  }

  return {
    ...queryResult,
    controls,
    paginationMeta,
  }
}

export const useGetControlById = (controlId?: string | null) => {
  const { client } = useGraphQLClient()

  return useQuery<GetControlByIdQuery, unknown>({
    queryKey: ['controls', controlId],
    queryFn: async () => client.request(GET_CONTROL_BY_ID, { controlId }),
    enabled: !!controlId,
  })
}

export const useGetControlSubcontrols = (controlId?: string | null) => {
  const { client } = useGraphQLClient()

  return useModuleGatedQuery({
    objectType: ObjectTypes.SUBCONTROL,
    queryKey: ['subcontrols', 'byControl', controlId],
    queryFn: () => client.request<GetControlSubcontrolsQuery, GetControlSubcontrolsQueryVariables>(GET_CONTROL_SUBCONTROLS, { controlId: controlId as string }),
    enabled: !!controlId,
  })
}

export const useGetControlUploadedEvidence = (controlId?: string | null, enabled = true) => {
  const { client } = useGraphQLClient()

  const { data, isLoading } = useModuleGatedQuery({
    objectType: ObjectTypes.EVIDENCE,
    queryKey: ['evidences', 'byControl', controlId],
    queryFn: () => client.request<GetControlUploadedEvidenceQuery, GetControlUploadedEvidenceQueryVariables>(GET_CONTROL_UPLOADED_EVIDENCE, { controlId: controlId as string }),
    enabled: !!controlId && enabled,
  })

  const evidenceItems = useMemo(() => getNodes(data?.control.evidence), [data])
  return { evidenceItems, isLoading }
}

export const useGetControlAssociationsById = (controlId?: string | null) => {
  const { client } = useGraphQLClient()

  return useQuery<GetControlAssociationsByIdQuery, unknown>({
    queryKey: ['controls', controlId, 'associations'],
    queryFn: async () => client.request<GetControlAssociationsByIdQuery, GetControlAssociationsByIdQueryVariables>(GET_CONTROL_ASSOCIATIONS_BY_ID, { controlId: controlId as string }),
    enabled: !!controlId,
  })
}

export const useGetControlEvidenceAssociations = (controlId?: string | null) => {
  const { client } = useGraphQLClient()

  return useModuleGatedQuery({
    objectType: ObjectTypes.EVIDENCE,
    queryKey: evidenceAssociationsQueryKey('controls', controlId),
    queryFn: () => client.request<GetControlEvidenceAssociationsQuery, GetControlEvidenceAssociationsQueryVariables>(GET_CONTROL_EVIDENCE_ASSOCIATIONS, { controlId: controlId as string }),
    enabled: !!controlId,
  })
}

export const invalidateControlQueries = (queryClient: QueryClient) => {
  queryClient.invalidateQueries({ queryKey: ['controls'] })
  queryClient.invalidateQueries({ queryKey: ['mappedControls'] })
  queryClient.invalidateQueries({ queryKey: ['standards'] })
  queryClient.invalidateQueries({ queryKey: CONTROL_GROUP_KEYS_QUERY_KEY })
}

export const useUpdateControl = () => {
  const { client, queryClient } = useGraphQLClient()

  return useMutation<UpdateControlMutation, unknown, UpdateControlMutationVariables>({
    mutationFn: async (variables) => client.request(UPDATE_CONTROL, variables),
    onSuccess: (_, { input }) => {
      queryClient.invalidateQueries({ queryKey: ['controlsDiscussion'] })
      invalidateControlQueries(queryClient)
      if (input.refCode) queryClient.invalidateQueries({ queryKey: ['risks'] })
    },
  })
}

export const useBulkEditControl = () => {
  const { client, queryClient } = useGraphQLClient()

  return useMutation<UpdateBulkControlMutation, unknown, UpdateBulkControlMutationVariables>({
    mutationFn: async (variables) => client.request(BULK_EDIT_CONTROL, variables),
    onSuccess: () => {
      invalidateControlQueries(queryClient)
    },
  })
}

export const useSubcontrolIdFetcher = () => {
  const { client } = useGraphQLClient()
  return async (controlIds: string[]): Promise<string[]> => {
    if (controlIds.length === 0) return []
    const data = await client.request<GetSubcontrolIdsByControlQuery, GetSubcontrolIdsByControlQueryVariables>(GET_SUBCONTROL_IDS_BY_CONTROL, {
      where: { controlIDIn: controlIds },
    })
    return (data.subcontrols.edges ?? []).map((e) => e?.node?.id).filter((id): id is string => !!id)
  }
}

export const useGetControlCountsByStatus = (programId?: string | null) => {
  const { client } = useGraphQLClient()

  return useQuery<GetControlCountsByStatusQuery, unknown>({
    queryKey: ['controls', 'counts', programId],
    queryFn: async () => client.request(GET_CONTROL_COUNTS_BY_STATUS, { programId }),
    enabled: !!programId,
  })
}

export const useCreateBulkCSVControl = () => {
  const { queryClient } = useGraphQLClient()

  return useMutation<CreateBulkCsvControlMutation, unknown, CreateBulkCsvControlMutationVariables>({
    mutationFn: async (variables) => fetchGraphQLWithUpload({ query: CREATE_CSV_BULK_CONTROL, variables }),
    onSuccess: () => {
      invalidateControlQueries(queryClient)
    },
  })
}

export const useUpdateBulkCSVControl = () => {
  const { queryClient } = useGraphQLClient()

  return useMutation<UpdateBulkCsvControlMutation, unknown, UpdateBulkCsvControlMutationVariables>({
    mutationFn: async (variables) => fetchGraphQLWithUpload({ query: UPDATE_CSV_BULK_CONTROL, variables }),
    onSuccess: () => {
      invalidateControlQueries(queryClient)
    },
  })
}

export const useCreateBulkCSVMappedControl = () => {
  const { queryClient } = useGraphQLClient()

  return useMutation<CreateBulkCsvMappedControlMutation, unknown, CreateBulkCsvMappedControlMutationVariables>({
    mutationFn: async (variables) => fetchGraphQLWithUpload({ query: CREATE_CSV_BULK_MAPPED_CONTROL, variables }),
    onSuccess: () => {
      invalidateControlQueries(queryClient)
    },
  })
}

export const useCloneBulkCSVControl = () => {
  const { queryClient } = useGraphQLClient()

  return useMutation<CloneBulkCsvControlMutation, unknown, CloneBulkCsvControlMutationVariables>({
    mutationFn: async (variables) => fetchGraphQLWithUpload({ query: CLONE_CSV_BULK_CONTROL, variables }),
    onSuccess: () => {
      invalidateControlQueries(queryClient)
    },
  })
}

export const useDeleteControl = () => {
  const { client } = useGraphQLClient()
  const queryClient = useQueryClient()

  return useMutation<DeleteControlMutation, unknown, DeleteControlMutationVariables>({
    mutationFn: async (variables) => client.request(DELETE_CONTROL, variables),
    onSuccess: () => {
      invalidateControlQueries(queryClient)
      queryClient.invalidateQueries({ queryKey: ['risks'] })
      queryClient.invalidateQueries({ queryKey: ['controlImplementations'] })
    },
  })
}

export const useCreateControl = () => {
  const { client } = useGraphQLClient()
  const queryClient = useQueryClient()

  return useMutation<CreateControlMutation, unknown, CreateControlMutationVariables>({
    mutationFn: async (variables) => client.request(CREATE_CONTROL, variables),
    onSuccess: (_, { input }) => {
      invalidateControlQueries(queryClient)
      if (input.riskIDs?.length) queryClient.invalidateQueries({ queryKey: ['risks'] })
    },
  })
}

export const useControlSelect = ({ where, enabled = true }: { where?: ControlWhereInput; enabled?: boolean }) => {
  const { client } = useGraphQLClient()

  const { data, isLoading, isFetching, error } = useQuery<GetControlSelectOptionsQuery>({
    queryKey: ['controls', where, 'select'],
    queryFn: async () => {
      return client.request<GetControlSelectOptionsQuery, GetControlSelectOptionsQueryVariables>(GET_CONTROL_SELECT_OPTIONS, { where })
    },
    enabled,
  })

  const controlOptions = useMemo(
    () =>
      data?.controls?.edges?.flatMap((edge) =>
        edge?.node?.id && edge.node.refCode ? [{ label: `${edge.node.refCode}${edge.node.referenceFramework ? ` (${edge.node.referenceFramework})` : ' (CUSTOM)'}`, value: edge.node.id }] : [],
      ) ?? [],
    [data],
  )

  return {
    controlOptions,
    isLoading,
    isFetching,
    error,
    data,
  }
}

const SUBCONTROL_GROUP_BY_FIELD: Record<ControlGroupByField, SubcontrolGroupByField> = {
  [ControlGroupByField.CATEGORY]: SubcontrolGroupByField.CATEGORY,
  [ControlGroupByField.SUBCATEGORY]: SubcontrolGroupByField.SUBCATEGORY,
}

const EMPTY_GROUP_KEYS: string[] = []

const presentGroupKeys = (buckets: { key?: string | null }[]): string[] => buckets.flatMap(({ key }) => (key ? [key] : []))

const fetchControlGroupKeys = (client: GraphQLClient, field: ControlGroupByField, where?: ControlWhereInput) =>
  fetchAllConnectionNodes(
    async (after) =>
      (
        await client.request<GetControlGroupKeysQuery, GetControlGroupKeysQueryVariables>(GET_CONTROL_GROUP_KEYS, {
          field,
          where,
          first: MAX_CONNECTION_RESULTS,
          after,
        })
      ).controlsGroupBy,
  ).then(presentGroupKeys)

const fetchSubcontrolGroupKeys = (client: GraphQLClient, field: SubcontrolGroupByField) =>
  fetchAllConnectionNodes(
    async (after) =>
      (
        await client.request<GetSubcontrolGroupKeysQuery, GetSubcontrolGroupKeysQueryVariables>(GET_SUBCONTROL_GROUP_KEYS, {
          field,
          first: MAX_CONNECTION_RESULTS,
          after,
        })
      ).subcontrolsGroupBy,
  ).then(presentGroupKeys)

export const useControlGroupKeys = ({ field, enabled = true }: { field: ControlGroupByField; enabled?: boolean }) => {
  const { client } = useGraphQLClient()

  const queryResult = useQuery<string[], Error>({
    queryKey: [...CONTROL_GROUP_KEYS_QUERY_KEY, 'controls-and-subcontrols', field],
    queryFn: async () => {
      const [controlKeys, subcontrolKeys] = await Promise.all([fetchControlGroupKeys(client, field), fetchSubcontrolGroupKeys(client, SUBCONTROL_GROUP_BY_FIELD[field])])
      return Array.from(new Set([...controlKeys, ...subcontrolKeys])).sort(compareNatural)
    },
    enabled,
  })

  return { ...queryResult, keys: queryResult.data ?? EMPTY_GROUP_KEYS }
}

export function useFetchAllControls(where?: ControlWhereInput, enabled = true) {
  const { client } = useGraphQLClient()

  return useInfiniteQuery<GetControlsPaginatedQuery['controls'], Error, InfiniteData<GetControlsPaginatedQuery['controls']>, ['controls', 'infinite', ControlWhereInput?]>({
    queryKey: ['controls', 'infinite', where],
    queryFn: async ({ pageParam }) => {
      const { controls } = await client.request<GetControlsPaginatedQuery, GetControlsPaginatedQueryVariables>(GET_CONTROLS_PAGINATED, {
        where,
        after: pageParam,
      })
      return controls
    },
    initialPageParam: undefined,
    getNextPageParam: (last) => (last.pageInfo.hasNextPage ? last.pageInfo.endCursor : undefined),
    enabled,
  })
}

export function useAllControlsGrouped({ where, enabled = true }: { where?: ControlWhereInput; enabled?: boolean }) {
  const { data, isLoading, isFetchingNextPage, hasNextPage, fetchNextPage, isFetching, ...rest } = useFetchAllControls(where, enabled)

  useEffect(() => {
    if (hasNextPage && !isFetchingNextPage) {
      fetchNextPage()
    }
  }, [hasNextPage, isFetchingNextPage, fetchNextPage])

  const allControls = useMemo(() => {
    const raw = data?.pages.flatMap((page) => page.edges?.map((edge) => edge?.node) ?? []) ?? []
    return raw.filter((c): c is NonNullable<typeof c> => c != null)
  }, [data?.pages])

  const isLoadingAll = isLoading || isFetchingNextPage || hasNextPage || isFetching

  const emptyControls: typeof allControls = []

  if (isLoadingAll) {
    return { isLoading: true, allControls: emptyControls, isError: rest.isError, error: rest.error }
  }

  return {
    allControls,
    isLoading: isLoadingAll,
    hasNextPage,
    fetchNextPage,
    ...rest,
  }
}

export function useFetchAllControlsWithListFields(where?: ControlWhereInput, enabled = true, includeRelatedControls = false) {
  const { client } = useGraphQLClient()

  return useInfiniteQuery<
    GetControlsPaginatedWithListFieldsQuery['controls'],
    Error,
    InfiniteData<GetControlsPaginatedWithListFieldsQuery['controls']>,
    ['controls', 'infinite', ControlWhereInput | undefined, boolean]
  >({
    queryKey: ['controls', 'infinite', where, includeRelatedControls],
    queryFn: async ({ pageParam }) => {
      const { controls } = await client.request<GetControlsPaginatedWithListFieldsQuery, GetControlsPaginatedWithListFieldsQueryVariables>(GET_CONTROLS_PAGINATED_WITH_LIST_FIELDS, {
        where,
        after: pageParam,
        includeRelatedControls,
      })
      return controls
    },
    initialPageParam: undefined,
    getNextPageParam: (last) => (last.pageInfo.hasNextPage ? last.pageInfo.endCursor : undefined),
    enabled,
  })
}

export function useAllControlsGroupedWithListFields({ where, enabled = true, includeRelatedControls = false }: { where?: ControlWhereInput; enabled?: boolean; includeRelatedControls?: boolean }) {
  const { data, isLoading, isFetchingNextPage, hasNextPage, fetchNextPage, isFetching, ...rest } = useFetchAllControlsWithListFields(where, enabled, includeRelatedControls)

  useEffect(() => {
    if (hasNextPage && !isFetchingNextPage) {
      fetchNextPage()
    }
  }, [hasNextPage, isFetchingNextPage, fetchNextPage])

  const allControls = useMemo(() => {
    const raw = data?.pages.flatMap((page) => page.edges?.map((edge) => edge?.node) ?? []) ?? []
    return raw.filter((c): c is ControlListStandardFieldsFragment => c != null)
  }, [data?.pages])

  const groupedControls = useMemo(() => {
    const groups = allControls.reduce<Record<string, ControlListStandardFieldsFragment[]>>((acc, control) => {
      const category = control.category || 'Uncategorized'
      if (!acc[category]) acc[category] = []
      acc[category].push(control)
      return acc
    }, {})

    for (const controls of Object.values(groups)) {
      controls.sort((a, b) => compareNatural(a.refCode, b.refCode))
    }

    const sortedEntries = Object.entries(groups).sort(([, controlsA], [, controlsB]) => compareNatural(controlsA[0]?.refCode ?? '', controlsB[0]?.refCode ?? ''))

    return Object.fromEntries(sortedEntries)
  }, [allControls])

  const isLoadingAll = isLoading || isFetchingNextPage || hasNextPage || isFetching

  return {
    isLoading: isLoadingAll,
    allControls,
    groupedControls,
    hasNextPage,
    fetchNextPage,
    ...rest,
  }
}

export function useGetControlMinifiedById(controlId?: string, enabled = true) {
  const { client } = useGraphQLClient()

  return useQuery<GetControlByIdMinifiedQuery, Error>({
    queryKey: ['controls', controlId, 'minified'],
    queryFn: async () => {
      const data = await client.request<GetControlByIdMinifiedQuery, GetControlByIdMinifiedQueryVariables>(GET_CONTROL_BY_ID_MINIFIED, { controlId: controlId ?? '' })
      return data
    },
    enabled: !!controlId && enabled,
  })
}

export type ControlReportItem = NonNullable<NonNullable<NonNullable<ControlReportsQuery['controlReports']['edges']>[number]>['node']>
export type ControlReportSubcontrolItem = NonNullable<ControlReportItem['subcontrols']>[number]
export type ControlReportCategoryItem = { category: string; controls: ControlReportItem[] }

const CONTROL_REPORTS_PAGE_SIZE = 100
const CONTROL_REPORTS_STALE_TIME = 5 * 60 * 1000

export const useControlReports = ({ where, enabled = true }: { where?: ControlWhereInput; enabled?: boolean }) => {
  const { client } = useGraphQLClient()

  const { data, isLoading, isFetchingNextPage, isRefetching, hasNextPage, fetchNextPage } = useInfiniteQuery<
    ControlReportsQuery['controlReports'],
    Error,
    InfiniteData<ControlReportsQuery['controlReports']>,
    ['controls', 'report', ControlWhereInput | undefined],
    string | null
  >({
    queryKey: ['controls', 'report', where],
    queryFn: async ({ pageParam }) => {
      const res = await client.request<ControlReportsQuery, ControlReportsQueryVariables>(CONTROL_REPORTS, {
        where,
        orderBy: [{ field: ControlReportOrderField.refCode, direction: OrderDirection.ASC }],
        first: CONTROL_REPORTS_PAGE_SIZE,
        after: pageParam ?? undefined,
      })
      return res.controlReports
    },
    initialPageParam: null,
    getNextPageParam: (last) => (last.pageInfo.hasNextPage ? (last.pageInfo.endCursor ?? undefined) : undefined),
    enabled,
    placeholderData: undefined,
    staleTime: CONTROL_REPORTS_STALE_TIME,
  })

  useEffect(() => {
    if (hasNextPage && !isFetchingNextPage) {
      fetchNextPage()
    }
  }, [hasNextPage, isFetchingNextPage, fetchNextPage])

  const reports = useMemo(() => {
    const raw = data?.pages.flatMap((page) => page.edges?.map((edge) => edge?.node) ?? []) ?? []
    return raw.filter((node): node is ControlReportItem => node != null)
  }, [data?.pages])

  const grouped = useMemo<ControlReportCategoryItem[]>(() => {
    const map = new Map<string, ControlReportItem[]>()
    for (const report of reports) {
      const category = report.category ?? ''
      const bucket = map.get(category)
      if (bucket) bucket.push(report)
      else map.set(category, [report])
    }
    return Array.from(map.entries()).map(([category, controls]) => ({ category, controls }))
  }, [reports])

  const isStreamingPages = isFetchingNextPage || hasNextPage

  return {
    data: data ? grouped : undefined,
    loadedCount: reports.length,
    totalCount: data?.pages[0]?.totalCount ?? 0,
    isLoading,
    isLoadingMore: isStreamingPages,
    isRefetching: isRefetching && !isStreamingPages,
  }
}

type UseGetControlsByRefCodeArgs = {
  refCodeIn: string[]
  enabled?: boolean
}

export const useGetControlsByRefCode = ({ refCodeIn, enabled = true }: UseGetControlsByRefCodeArgs) => {
  const { client } = useGraphQLClient()

  return useQuery<GetControlsByRefCodeQuery, unknown>({
    queryKey: ['controls', refCodeIn],
    queryFn: async () => await client.request(GET_CONTROLS_BY_REFCODE, { refCodeIn }),

    enabled: enabled && refCodeIn.length > 0,
  })
}

export const useGetControlRelatedControls = (controlId?: string | null, enabled = true) => {
  const { client } = useGraphQLClient()

  return useQuery<GetControlRelatedControlsQuery, unknown>({
    queryKey: ['controls', controlId, 'relatedControls'],
    queryFn: async () => client.request(GET_CONTROL_RELATED_CONTROLS, { controlId }),
    enabled: !!controlId && enabled,
  })
}

export const useGetControlComments = (controlId?: string | null) => {
  const { client } = useGraphQLClient()

  return useQuery<GetControlCommentsQuery, unknown>({
    queryKey: ['controlComments', controlId],
    queryFn: async () => client.request<GetControlCommentsQuery, GetControlCommentsQueryVariables>(GET_CONTROL_COMMENTS, { controlId: controlId ?? '' }),
    enabled: !!controlId,
  })
}

export const useUpdateControlComment = () => {
  const { client, queryClient } = useGraphQLClient()

  return useMutation<UpdateControlCommentMutation, unknown, UpdateControlCommentMutationVariables>({
    mutationFn: async (variables) => client.request(UPDATE_CONTROL_COMMENT, variables),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['controlComments', data.updateControlComment.control.id] })
    },
  })
}

export const useDeleteNote = () => {
  const { client } = useGraphQLClient()

  return useMutation<DeleteNoteMutation, unknown, DeleteNoteMutationVariables>({
    mutationFn: async (variables) => client.request(DELETE_NOTE, variables),
  })
}

export const useBulkDeleteControls = () => {
  const { client } = useGraphQLClient()
  const queryClient = useQueryClient()

  return useMutation<DeleteBulkControlMutation, unknown, DeleteBulkControlMutationVariables>({
    mutationFn: async (variables) => client.request(BULK_DELETE_CONTROL, variables),
    onSuccess: () => {
      invalidateControlQueries(queryClient)
      queryClient.invalidateQueries({ queryKey: ['risks'] })
      queryClient.invalidateQueries({ queryKey: ['controlImplementations'] })
    },
  })
}

export const useGetControlNotImplementedCount = () => {
  const { client } = useGraphQLClient()

  const queryResult = useQuery<GetNotImplementedControlCountQuery, unknown>({
    queryKey: ['controls', 'controlNotImplementedCount'],
    queryFn: async () => client.request(GET_CONTROL_NOT_IMPLEMENTED_COUNT),
    enabled: true,
  })

  return {
    ...queryResult,
    totalCount: queryResult.data?.controls?.totalCount ?? 0,
  }
}

export const useGetControlDiscussionById = (controlId?: string | null) => {
  const { client } = useGraphQLClient()

  return useQuery<GetControlDiscussionByIdQuery, unknown>({
    queryKey: ['controlsDiscussion', controlId],
    queryFn: async () => client.request(GET_CONTROL_DISCUSSION_BY_ID, { controlId }),
    enabled: !!controlId,
  })
}

export const useInsertControlPlateComment = () => {
  const { client } = useGraphQLClient()

  return useMutation<InsertControlPlateCommentMutation, unknown, InsertControlPlateCommentMutationVariables>({
    mutationFn: async (variables) => {
      return client.request(INSERT_CONTROL_PLATE_COMMENT, variables)
    },
  })
}

export const useGetExistingOrgControls = ({ refCodeIn, referenceFrameworkIn, enabled = true }: { refCodeIn: string[]; referenceFrameworkIn?: string[]; enabled?: boolean }) => {
  const { client } = useGraphQLClient()

  return useQuery<GetExistingControlsForOrganizationQuery>({
    queryKey: ['controls', 'existingOrg', refCodeIn, referenceFrameworkIn],
    queryFn: () =>
      client.request(GET_EXISTING_CONTROLS_FOR_ORGANIZATION, {
        where: {
          refCodeIn,
          systemOwned: false,
          isTrustCenterControl: false,
          ...(referenceFrameworkIn?.length && { referenceFrameworkIn }),
        },
      }),
    enabled: enabled && refCodeIn.length > 0,
  })
}

export type TemplateControlWithMappings = NonNullable<NonNullable<NonNullable<GetTemplateControlsWithMappingsQuery['controls']['edges']>[number]>['node']>

const TEMPLATE_CONTROLS_PAGE_SIZE = 100

export const useTemplateControlsWithMappings = ({ where, enabled = true }: { where?: ControlWhereInput; enabled?: boolean }) => {
  const { client } = useGraphQLClient()

  const { data, fetchNextPage, hasNextPage, isFetchingNextPage, isPending, ...rest } = useInfiniteQuery<
    GetTemplateControlsWithMappingsQuery,
    Error,
    InfiniteData<GetTemplateControlsWithMappingsQuery>,
    ['controls', 'template-mappings', ControlWhereInput | undefined],
    string | null
  >({
    queryKey: ['controls', 'template-mappings', where],
    queryFn: async ({ pageParam }) => client.request(GET_TEMPLATE_CONTROLS_WITH_MAPPINGS, { where, after: pageParam, first: TEMPLATE_CONTROLS_PAGE_SIZE }),
    initialPageParam: null,
    getNextPageParam: (lastPage) => (lastPage.controls?.pageInfo?.hasNextPage ? (lastPage.controls?.pageInfo?.endCursor ?? null) : undefined),
    enabled,
    staleTime: 60 * 60 * 1000, // the template standard changes on release, not in session
  })

  useEffect(() => {
    if (hasNextPage && !isFetchingNextPage) fetchNextPage()
  }, [hasNextPage, isFetchingNextPage, fetchNextPage])

  const controls = useMemo(() => (data?.pages ?? []).flatMap((page) => (page.controls?.edges ?? []).flatMap((edge) => (edge?.node ? [edge.node] : []))), [data])

  return { ...rest, controls, isPending, isLoading: enabled && (isPending || hasNextPage || isFetchingNextPage) }
}

export const useGetControlCategoriesByFramework = ({ where, enabled = true }: { where?: ControlWhereInput; enabled?: boolean }) => {
  const { client } = useGraphQLClient()

  const queryResult = useQuery<string[], Error>({
    queryKey: [...CONTROL_GROUP_KEYS_QUERY_KEY, 'by-framework', where],
    queryFn: () => fetchControlGroupKeys(client, ControlGroupByField.CATEGORY, where),
    enabled,
  })

  return { ...queryResult, categories: queryResult.data ?? EMPTY_GROUP_KEYS }
}

const CONTROL_IDS_PAGE_SIZE = 100

type ControlIdNode = NonNullable<NonNullable<NonNullable<GetControlIdsQuery['controls']['edges']>[number]>['node']>

export const useControlIdFetcher = () => {
  const { client } = useGraphQLClient()

  return useCallback(
    async (where: ControlWhereInput) => {
      try {
        const nodes = await fetchAllConnectionNodes<ControlIdNode>(async (after) => {
          const response = await client.request<GetControlIdsQuery, GetControlIdsQueryVariables>(GET_CONTROL_IDS, { where, first: CONTROL_IDS_PAGE_SIZE, after })

          return response.controls
        })

        return nodes.map((node) => node.id)
      } catch (error) {
        if (error instanceof ExportTooLargeError) {
          throw new Error('Too many controls matched. Narrow the selection and try again.', { cause: error })
        }

        throw error
      }
    },
    [client],
  )
}

const IMPORT_PREVIEW_KEY_CHUNK = 100
const IMPORT_PREVIEW_CONCURRENCY = 4

export type ControlImportPreviewNode = NonNullable<NonNullable<NonNullable<GetControlsForImportPreviewQuery['controls']['edges']>[number]>['node']>

export const CONTROL_IMPORT_PREVIEW_QUERY_KEY = ['controls', 'import-preview'] as const

export const useControlImportPreviewFetcher = () => {
  const { client } = useGraphQLClient()

  return useCallback(
    async (keys: string[], toWhere: (keys: string[]) => ControlWhereInput): Promise<ControlImportPreviewNode[]> => {
      const pages = await mapWithConcurrency(chunk(keys, IMPORT_PREVIEW_KEY_CHUNK), IMPORT_PREVIEW_CONCURRENCY, (batch) =>
        fetchAllConnectionNodes<ControlImportPreviewNode>(async (after) => {
          const response = await client.request<GetControlsForImportPreviewQuery, GetControlsForImportPreviewQueryVariables>(GET_CONTROLS_FOR_IMPORT_PREVIEW, {
            where: toWhere(batch),
            first: IMPORT_PREVIEW_KEY_CHUNK,
            after,
          })

          return response.controls
        }),
      )

      return pages.flat()
    },
    [client],
  )
}

export const useControlActivity = ({ enabled, ...variables }: ControlActivityQueryVariables & { enabled?: boolean }) => {
  const { client } = useGraphQLClient()
  const { data, isLoading } = useModuleGatedQuery({
    objectType: ObjectTypes.CONTROL,
    queryKey: ['controls', 'activity', variables],
    queryFn: () => client.request<ControlActivityQuery, ControlActivityQueryVariables>(GET_CONTROL_ACTIVITY, variables),
    enabled,
  })
  const controls = useMemo(() => getNodes(data?.controls), [data])

  return { controls, totalCount: data?.controls?.totalCount ?? 0, isLoading }
}
