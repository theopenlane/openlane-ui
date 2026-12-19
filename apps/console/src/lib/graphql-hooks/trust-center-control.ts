import { useCallback } from 'react'
import { type QueryClient, useInfiniteQuery, useMutation, useQuery } from '@tanstack/react-query'
import { type GraphQLClient } from 'graphql-request'
import { useGraphQLClient } from '@/hooks/useGraphQLClient'
import { invalidateControlQueries } from '@/lib/graphql-hooks/control'
import { getNodes } from '@/lib/graphql-hooks/connection'
import { fetchAllConnectionNodes } from '@/lib/graphql-hooks/fetch-all-connection-nodes'
import { useModuleGatedQuery } from '@/lib/graphql-hooks/use-module-gated-query'
import { useModuleAccess } from '@/lib/subscription-plan/hooks/use-module-access'
import { mergeWhere } from '@/lib/merge-where'
import { MAX_CONNECTION_RESULTS } from '@/constants/pagination'
import { ORG_MANAGED_CONTROLS_WHERE } from '@/constants/standards'
import { CUSTOM_TRUST_CENTER_FRAMEWORK } from '@/constants/system-standards'
import { mapWithConcurrency } from '@/utils/async'
import { BULK_EDIT_CONTROL, DELETE_CONTROL, UPDATE_CONTROL } from '@repo/codegen/query/control'
import { CREATE_MAPPED_CONTROL, DELETE_MAPPED_CONTROL, UPDATE_MAPPED_CONTROL } from '@repo/codegen/query/mapped-control'
import { CREATE_TRUST_CENTER_CONTROL_FROM_CONTROL, GET_PUBLIC_REPRESENTATION_CONTROLS, GET_TRUST_CENTER_CONTROL_LINKS, GET_TRUST_CENTER_CONTROLS } from '@repo/codegen/query/trust-center-control'
import { ObjectTypes } from '@repo/codegen/src/type-names'
import {
  ControlControlStatus,
  ControlTrustCenterControlVisibility,
  MappedControlMappingSource,
  type ControlWhereInput,
  type CreateMappedControlMutation,
  type CreateMappedControlMutationVariables,
  type CreateTrustCenterControlFromControlMutation,
  type CreateTrustCenterControlFromControlMutationVariables,
  type DeleteControlMutation,
  type DeleteControlMutationVariables,
  type DeleteMappedControlMutation,
  type DeleteMappedControlMutationVariables,
  type GetPublicRepresentationControlsQuery,
  type GetPublicRepresentationControlsQueryVariables,
  type GetTrustCenterControlLinksQuery,
  type GetTrustCenterControlLinksQueryVariables,
  type GetTrustCenterControlsQuery,
  type GetTrustCenterControlsQueryVariables,
  type MappedControlWhereInput,
  type UpdateBulkControlMutation,
  type UpdateBulkControlMutationVariables,
  type UpdateControlInput,
  type UpdateControlMutation,
  type UpdateControlMutationVariables,
  type UpdateMappedControlMutation,
  type UpdateMappedControlMutationVariables,
} from '@repo/codegen/src/schema'

type TNodeOf<TConnection extends { edges: Array<{ node: object | null } | null> | null }> = NonNullable<NonNullable<NonNullable<TConnection['edges']>[number]>['node']>

type TLinkNode = TNodeOf<GetTrustCenterControlLinksQuery['mappedControls']>

export type TTrustCenterControlNode = TNodeOf<GetTrustCenterControlsQuery['controls']>
export type TPublicRepresentationControl = TNodeOf<GetPublicRepresentationControlsQuery['controls']>
export type TLinkedTrustCenterControl = TNodeOf<TLinkNode['toControls']>
export type TLinkedSourceControl = TNodeOf<TLinkNode['fromControls']>

export type TLinkMapping = { id: string; linksOnlyThisPair: boolean }

export type TTrustCenterControlLink = { mapping: TLinkMapping; source: TLinkedSourceControl; trustCenterControl: TLinkedTrustCenterControl }

const CUSTOM_TRUST_CENTER_CONTROL_WHERE: ControlWhereInput = { isTrustCenterControl: true, referenceFramework: CUSTOM_TRUST_CENTER_FRAMEWORK }

const CATALOG_TRUST_CENTER_CONTROL_WHERE: ControlWhereInput = {
  isTrustCenterControl: true,
  or: [{ referenceFrameworkNEQ: CUSTOM_TRUST_CENTER_FRAMEWORK }, { referenceFrameworkIsNil: true }],
}

const LINKABLE_CONTROLS_WHERE: ControlWhereInput = { and: [ORG_MANAGED_CONTROLS_WHERE, { or: [{ statusIsNil: true }, { statusNEQ: ControlControlStatus.ARCHIVED }] }] }

const PUBLIC_REPRESENTATION_CONTROLS_WHERE: ControlWhereInput = { and: [LINKABLE_CONTROLS_WHERE, { publicRepresentationNotNil: true, publicRepresentationNEQ: '' }] }

const ALREADY_LINKED_MESSAGE = 'This control is already linked to a trust center control.'

const LINKABLE_CONTROLS_PAGE_SIZE = 20

const SAVE_CONCURRENCY = 4

const fetchLinks = async (client: GraphQLClient, where?: MappedControlWhereInput): Promise<TTrustCenterControlLink[]> => {
  const nodes = await fetchAllConnectionNodes(async (after) => {
    const { mappedControls } = await client.request<GetTrustCenterControlLinksQuery, GetTrustCenterControlLinksQueryVariables>(GET_TRUST_CENTER_CONTROL_LINKS, {
      where: { ...where, hasToControlsWith: [CUSTOM_TRUST_CENTER_CONTROL_WHERE] },
      trustCenterControlWhere: CUSTOM_TRUST_CENTER_CONTROL_WHERE,
      first: MAX_CONNECTION_RESULTS,
      after,
    })
    return mappedControls
  })

  return nodes.flatMap((node) => {
    const mapping: TLinkMapping = {
      id: node.id,
      linksOnlyThisPair: node.fromControls.totalCount === 1 && node.allToControls.totalCount === 1 && node.fromSubcontrols.totalCount === 0 && node.toSubcontrols.totalCount === 0,
    }
    return getNodes(node.fromControls).flatMap((source) => getNodes(node.toControls).map((trustCenterControl) => ({ mapping, source, trustCenterControl })))
  })
}

const fetchLinkForControl = async (client: GraphQLClient, controlId: string): Promise<TLinkedTrustCenterControl | null> => {
  const links = await fetchLinks(client, { hasFromControlsWith: [{ id: controlId }] })
  return links.find(({ source }) => source.id === controlId)?.trustCenterControl ?? null
}

const fetchTrustCenterControls = (client: GraphQLClient, where: ControlWhereInput, withRelatedControls: boolean) =>
  fetchAllConnectionNodes(async (after) => {
    const { controls } = await client.request<GetTrustCenterControlsQuery, GetTrustCenterControlsQueryVariables>(GET_TRUST_CENTER_CONTROLS, {
      where,
      first: MAX_CONNECTION_RESULTS,
      after,
      withRelatedControls,
    })
    return controls
  })

export const useGetCatalogTrustCenterControls = () => {
  const { client } = useGraphQLClient()

  return useQuery({
    queryKey: ['controls', 'trustCenterCatalog'],
    queryFn: () => fetchTrustCenterControls(client, CATALOG_TRUST_CENTER_CONTROL_WHERE, true),
  })
}

export const useGetCustomTrustCenterControls = () => {
  const { client } = useGraphQLClient()

  return useQuery({
    queryKey: ['controls', 'trustCenterCustom'],
    staleTime: 0,
    refetchOnWindowFocus: true,
    queryFn: () => fetchTrustCenterControls(client, CUSTOM_TRUST_CENTER_CONTROL_WHERE, false),
  })
}

export const useGetPublicRepresentationControls = () => {
  const { client } = useGraphQLClient()

  return useModuleGatedQuery<TPublicRepresentationControl[]>({
    objectType: ObjectTypes.MAPPED_CONTROL,
    queryKey: ['controls', 'publicRepresentation'],
    staleTime: 0,
    refetchOnWindowFocus: true,
    queryFn: () =>
      fetchAllConnectionNodes(async (after) => {
        const { controls } = await client.request<GetPublicRepresentationControlsQuery, GetPublicRepresentationControlsQueryVariables>(GET_PUBLIC_REPRESENTATION_CONTROLS, {
          where: PUBLIC_REPRESENTATION_CONTROLS_WHERE,
          first: MAX_CONNECTION_RESULTS,
          after,
        })
        return controls
      }),
  })
}

export const useGetTrustCenterControlLinks = () => {
  const { client } = useGraphQLClient()

  return useModuleGatedQuery<TTrustCenterControlLink[]>({
    objectType: ObjectTypes.MAPPED_CONTROL,
    queryKey: ['mappedControls', 'trustCenterLinks'],
    staleTime: 0,
    refetchOnWindowFocus: true,
    queryFn: () => fetchLinks(client),
  })
}

export const useLinkedTrustCenterControlFetcher = () => {
  const { client } = useGraphQLClient()
  const { hasObjectType } = useModuleAccess()
  const canHaveLink = hasObjectType(ObjectTypes.MAPPED_CONTROL) && hasObjectType(ObjectTypes.TRUST_CENTER)

  return useCallback(async (controlId: string) => (canHaveLink ? fetchLinkForControl(client, controlId) : null), [client, canHaveLink])
}

type TUseLinkableControlsArgs = {
  search: string
  frameworkWhere?: ControlWhereInput
  excludedIds: string[]
}

export const useLinkableControls = ({ search, frameworkWhere, excludedIds }: TUseLinkableControlsArgs) => {
  const { client } = useGraphQLClient()
  const where = mergeWhere<ControlWhereInput>([
    LINKABLE_CONTROLS_WHERE,
    frameworkWhere,
    search ? { or: [{ refCodeContainsFold: search }, { titleContainsFold: search }] } : null,
    excludedIds.length > 0 ? { idNotIn: excludedIds } : null,
  ])

  return useInfiniteQuery({
    queryKey: ['trustCenterLinkableControls', where],
    staleTime: 0,
    queryFn: async ({ pageParam }) => {
      const { controls } = await client.request<GetPublicRepresentationControlsQuery, GetPublicRepresentationControlsQueryVariables>(GET_PUBLIC_REPRESENTATION_CONTROLS, {
        where,
        first: LINKABLE_CONTROLS_PAGE_SIZE,
        after: pageParam,
      })
      return controls
    },
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage): string | null => (lastPage.pageInfo.hasNextPage ? lastPage.pageInfo.endCursor : null),
  })
}

export type TSaveTrustCenterControlItem = {
  key: string
  sourceInput?: UpdateControlInput
  input?: UpdateControlInput
} & (
  | { trustCenterControlId: string; sourceControlId?: string; linkToSource?: undefined }
  | { trustCenterControlId: string; sourceControlId: string; linkToSource: true }
  | { trustCenterControlId?: undefined; sourceControlId: string; linkToSource?: undefined }
)

export type TSaveTrustCenterControlFailure = { key: string; error: unknown; trustCenterControlId?: string }

const updateControl = (client: GraphQLClient, updateControlId: string, input: UpdateControlInput) =>
  client.request<UpdateControlMutation, UpdateControlMutationVariables>(UPDATE_CONTROL, { updateControlId, input })

const createFromControl = async (client: GraphQLClient, controlID: string): Promise<string> => {
  const { createTrustCenterControlFromControl } = await client.request<CreateTrustCenterControlFromControlMutation, CreateTrustCenterControlFromControlMutationVariables>(
    CREATE_TRUST_CENTER_CONTROL_FROM_CONTROL,
    { controlID, trustCenterVisibility: ControlTrustCenterControlVisibility.NOT_VISIBLE },
  )
  return createTrustCenterControlFromControl.control.id
}

const isAlreadyLinked = async (client: GraphQLClient, sourceControlId: string, trustCenterControlId: string): Promise<boolean> => {
  const [trustCenterControlLinks, sourceLink] = await Promise.all([fetchLinks(client, { hasToControlsWith: [{ id: trustCenterControlId }] }), fetchLinkForControl(client, sourceControlId)])
  const linkedSource = trustCenterControlLinks.find(({ trustCenterControl }) => trustCenterControl.id === trustCenterControlId)?.source
  if (linkedSource?.id === sourceControlId) return true
  if (linkedSource) throw new Error(`It is already linked to ${linkedSource.refCode}.`)
  if (sourceLink) throw new Error(ALREADY_LINKED_MESSAGE)
  return false
}

const createLink = async (client: GraphQLClient, sourceControlId: string, trustCenterControlId: string): Promise<void> => {
  await client.request<CreateMappedControlMutation, CreateMappedControlMutationVariables>(CREATE_MAPPED_CONTROL, {
    input: { fromControlIDs: [sourceControlId], toControlIDs: [trustCenterControlId], source: MappedControlMappingSource.MANUAL },
  })
}

const fetchLinkedSourceIds = async (client: GraphQLClient, items: TSaveTrustCenterControlItem[]): Promise<Set<string>> => {
  const sourceIds = items.flatMap((item) => (item.input && item.trustCenterControlId === undefined ? [item.sourceControlId] : []))
  if (sourceIds.length === 0) return new Set()
  const links = await fetchLinks(client, { hasFromControlsWith: [{ idIn: sourceIds }] })
  return new Set(links.map(({ source }) => source.id))
}

const saveItem = async (client: GraphQLClient, item: TSaveTrustCenterControlItem, linkedSourceIds: Set<string>): Promise<TSaveTrustCenterControlFailure | null> => {
  let trustCenterControlId = item.trustCenterControlId
  try {
    if (item.input && item.trustCenterControlId === undefined) {
      if (linkedSourceIds.has(item.sourceControlId)) throw new Error(ALREADY_LINKED_MESSAGE)
      trustCenterControlId = await createFromControl(client, item.sourceControlId)
    }
    const needsLink = item.linkToSource && !(await isAlreadyLinked(client, item.sourceControlId, item.trustCenterControlId))
    if (item.sourceInput && item.sourceControlId) await updateControl(client, item.sourceControlId, item.sourceInput)
    if (needsLink && item.sourceControlId) await createLink(client, item.sourceControlId, item.trustCenterControlId)
    if (item.input && trustCenterControlId) await updateControl(client, trustCenterControlId, item.input)
    return null
  } catch (error) {
    return { key: item.key, error, trustCenterControlId }
  }
}

const saveItems = async (client: GraphQLClient, items: TSaveTrustCenterControlItem[]): Promise<TSaveTrustCenterControlFailure[]> => {
  let linkedSourceIds: Set<string>
  try {
    linkedSourceIds = await fetchLinkedSourceIds(client, items)
  } catch (error) {
    return items.map(({ key }) => ({ key, error }))
  }

  const results = await mapWithConcurrency(items, SAVE_CONCURRENCY, (item) => saveItem(client, item, linkedSourceIds))
  return results.filter((failure) => failure !== null)
}

const invalidateTrustCenterControlQueries = (queryClient: QueryClient) => {
  invalidateControlQueries(queryClient)
  queryClient.invalidateQueries({ queryKey: ['tags'] })
}

export const useSaveTrustCenterControls = () => {
  const { client, queryClient } = useGraphQLClient()

  return useMutation<TSaveTrustCenterControlFailure[], unknown, TSaveTrustCenterControlItem[]>({
    mutationFn: (items) => saveItems(client, items),
    onSettled: () => invalidateTrustCenterControlQueries(queryClient),
  })
}

type TPublishTrustCenterControlsArgs = { updates: UpdateBulkControlMutationVariables[]; items: TSaveTrustCenterControlItem[] }

export const usePublishTrustCenterControls = () => {
  const { client, queryClient } = useGraphQLClient()

  return useMutation({
    mutationFn: async ({ updates, items }: TPublishTrustCenterControlsArgs) => {
      const [updateResults, itemFailures] = await Promise.all([
        Promise.allSettled(updates.map((variables) => client.request<UpdateBulkControlMutation, UpdateBulkControlMutationVariables>(BULK_EDIT_CONTROL, variables))),
        saveItems(client, items),
      ])
      return { updateResults, itemFailures }
    },
    onSettled: () => invalidateTrustCenterControlQueries(queryClient),
  })
}

type TDeleteTrustCenterControlArgs = { trustCenterControlId: string; mapping?: TLinkMapping }

export class UnlinkedBeforeDeleteError extends Error {
  constructor(cause: unknown) {
    super('The control was unlinked but could not be deleted', { cause })
  }
}

const unlinkTrustCenterControl = (client: GraphQLClient, trustCenterControlId: string, mapping: TLinkMapping) =>
  mapping.linksOnlyThisPair
    ? client.request<DeleteMappedControlMutation, DeleteMappedControlMutationVariables>(DELETE_MAPPED_CONTROL, { deleteMappedControlId: mapping.id })
    : client.request<UpdateMappedControlMutation, UpdateMappedControlMutationVariables>(UPDATE_MAPPED_CONTROL, {
        updateMappedControlId: mapping.id,
        input: { removeToControlIDs: [trustCenterControlId] },
      })

export const useDeleteTrustCenterControl = () => {
  const { client, queryClient } = useGraphQLClient()

  return useMutation({
    mutationFn: async ({ trustCenterControlId, mapping }: TDeleteTrustCenterControlArgs) => {
      if (!mapping) {
        await client.request<DeleteControlMutation, DeleteControlMutationVariables>(DELETE_CONTROL, { deleteControlId: trustCenterControlId })
        return
      }
      await unlinkTrustCenterControl(client, trustCenterControlId, mapping)
      try {
        await client.request<DeleteControlMutation, DeleteControlMutationVariables>(DELETE_CONTROL, { deleteControlId: trustCenterControlId })
      } catch (error) {
        throw new UnlinkedBeforeDeleteError(error)
      }
    },
    onSettled: () => invalidateTrustCenterControlQueries(queryClient),
  })
}
