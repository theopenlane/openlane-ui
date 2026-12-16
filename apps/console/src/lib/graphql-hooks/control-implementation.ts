import { useMemo } from 'react'
import { type QueryClient, useMutation, useQuery } from '@tanstack/react-query'
import { type TPagination } from '@theopenlane/ui/pagination-types'
import { useGraphQLClient } from '@/hooks/useGraphQLClient'
import { useModuleGatedQuery } from '@/lib/graphql-hooks/use-module-gated-query'
import { ObjectTypes } from '@repo/codegen/src/type-names'
import { useRefreshOnRelatedChange } from '@/lib/graphql-hooks/use-refresh-on-related-change'
import { keepPreviousForSameEntity } from '@/lib/graphql-hooks/placeholder-data'
import { LINKED_CONTROLS_RELATED_SECTIONS, LINKED_CONTROLS_SECTION, linkedControlsWhere } from '@/lib/graphql-hooks/linked-controls'
import { invalidateCreateEdgeTargets, invalidateEdgeUpdateTargets } from '@/components/shared/object-association/object-association-config'
import {
  BULK_DELETE_CONTROL_IMPLEMENTATION,
  BULK_EDIT_CONTROL_IMPLEMENTATION,
  CONTROL_IMPLEMENTATION,
  CONTROL_IMPLEMENTATIONS_WITH_FILTER,
  CREATE_CONTROL_IMPLEMENTATION,
  DELETE_CONTROL_IMPLEMENTATION,
  GET_ALL_CONTROL_IMPLEMENTATIONS,
  GET_CONTROL_IMPLEMENTATIONS_LIST,
  GET_CONTROL_IMPLEMENTATION_ASSOCIATIONS,
  GET_CONTROL_IMPLEMENTATION_COMMENTS,
  GET_CONTROL_IMPLEMENTATION_LINKED_CONTROLS,
  GET_CONTROL_RESPONSIBILITY_SOURCES,
  GET_SUBCONTROL_RESPONSIBILITY_SOURCES,
  UPDATE_CONTROL_IMPLEMENTATION,
  UPDATE_CONTROL_IMPLEMENTATION_COMMENT,
} from '@repo/codegen/query/control-implementation'
import {
  type ControlImplementationFieldsFragment,
  type ControlImplementationQuery,
  type GetControlImplementationsListQuery,
  type GetControlImplementationsListQueryVariables,
  type ControlImplementationsWithFilterQuery,
  type ControlImplementationsWithFilterQueryVariables,
  type CreateControlImplementationInput,
  type CreateControlImplementationMutation,
  type DeleteBulkControlImplementationMutation,
  type DeleteBulkControlImplementationMutationVariables,
  type DeleteControlImplementationMutation,
  type DeleteControlImplementationMutationVariables,
  type GetAllControlImplementationsQuery,
  type GetControlImplementationAssociationsQuery,
  type GetControlImplementationCommentsQuery,
  type GetControlImplementationCommentsQueryVariables,
  type UpdateControlImplementationCommentMutation,
  type UpdateControlImplementationCommentMutationVariables,
  type GetControlImplementationLinkedControlsQuery,
  type GetControlImplementationLinkedControlsQueryVariables,
  type ControlImplementationWhereInput,
  type ControlResponsibilitySourceFieldsFragment,
  type GetControlResponsibilitySourcesQuery,
  type GetControlResponsibilitySourcesQueryVariables,
  type GetSubcontrolResponsibilitySourcesQuery,
  type GetSubcontrolResponsibilitySourcesQueryVariables,
  type SubcontrolResponsibilitySourceFieldsFragment,
  type UpdateBulkControlImplementationMutation,
  type UpdateBulkControlImplementationMutationVariables,
  type UpdateControlImplementationInput,
  type UpdateControlImplementationMutation,
  type UpdateControlImplementationMutationVariables,
} from '@repo/codegen/src/schema'
import { useEntityComments } from '@/lib/graphql-hooks/entity-comments'
import { MAX_CONNECTION_RESULTS } from '@/constants/pagination'
import { fetchAllConnectionNodes } from '@/lib/graphql-hooks/fetch-all-connection-nodes'

const CONTROL_IMPLEMENTATIONS_KEY = 'controlImplementations'

export type ControlImplementationListNode = NonNullable<NonNullable<NonNullable<ControlImplementationsWithFilterQuery['controlImplementations']['edges']>[number]>['node']>

export type ControlImplementationDetailNode = NonNullable<ControlImplementationQuery['controlImplementation']>

const invalidateControlImplementationQueries = (queryClient: QueryClient) => {
  queryClient.invalidateQueries({ queryKey: [CONTROL_IMPLEMENTATIONS_KEY] })
}

const invalidateParentControlQueries = (queryClient: QueryClient) => {
  queryClient.invalidateQueries({ queryKey: ['controls'] })
  queryClient.invalidateQueries({ queryKey: ['subcontrols'] })
}

const invalidateAfterUpdate = (input: UpdateControlImplementationInput, queryClient: QueryClient) => {
  invalidateControlImplementationQueries(queryClient)
  invalidateEdgeUpdateTargets(input, queryClient)
  if (typeof input.verified === 'boolean') invalidateParentControlQueries(queryClient)
}

const invalidateAfterDelete = (queryClient: QueryClient, deletedId?: string) => {
  queryClient.invalidateQueries({ queryKey: [CONTROL_IMPLEMENTATIONS_KEY], predicate: ({ queryKey }) => !deletedId || queryKey[1] !== deletedId })
  invalidateParentControlQueries(queryClient)
}

const withVerificationDate = (input: UpdateControlImplementationInput): UpdateControlImplementationInput => (input.verified === false ? { ...input, clearVerificationDate: true } : input)

export const useGetControlImplementationsList = (where: GetControlImplementationsListQueryVariables['where']) => {
  const { client } = useGraphQLClient()

  return useModuleGatedQuery({
    objectType: ObjectTypes.CONTROL_IMPLEMENTATION,
    queryKey: [CONTROL_IMPLEMENTATIONS_KEY, 'list', where],
    queryFn: () => client.request<GetControlImplementationsListQuery, GetControlImplementationsListQueryVariables>(GET_CONTROL_IMPLEMENTATIONS_LIST, { where }),
  })
}

export const useGetControlImplementationById = (id?: string | null) => {
  const { client } = useGraphQLClient()
  const result = useQuery<GetAllControlImplementationsQuery>({
    queryKey: ['controlImplementations', { id }],
    queryFn: () => client.request(GET_ALL_CONTROL_IMPLEMENTATIONS, { where: { id } }),
    enabled: !!id,
  })
  const node = result.data?.controlImplementations?.edges?.[0]?.node as ControlImplementationFieldsFragment | undefined
  return { ...result, data: node }
}

type ControlImplementationsWithFilterArgs = {
  where?: ControlImplementationsWithFilterQueryVariables['where']
  orderBy?: ControlImplementationsWithFilterQueryVariables['orderBy']
  pagination?: TPagination
}

export const useControlImplementationsWithFilter = ({ where, orderBy, pagination }: ControlImplementationsWithFilterArgs) => {
  const { client } = useGraphQLClient()
  return useQuery<ControlImplementationsWithFilterQuery>({
    queryKey: [CONTROL_IMPLEMENTATIONS_KEY, 'table', where, orderBy, pagination?.page, pagination?.pageSize],
    queryFn: () => client.request(CONTROL_IMPLEMENTATIONS_WITH_FILTER, { where, orderBy, ...pagination?.query }),
  })
}

export const useControlImplementation = (controlImplementationId: string) => {
  const { client } = useGraphQLClient()
  return useQuery<ControlImplementationQuery>({
    queryKey: [CONTROL_IMPLEMENTATIONS_KEY, controlImplementationId],
    queryFn: () => client.request(CONTROL_IMPLEMENTATION, { controlImplementationId }),
    enabled: !!controlImplementationId,
    placeholderData: undefined,
  })
}

const RELATED_SECTIONS = {
  tasks: ['associations'],
  evidences: ['associations'],
  platforms: ['associations'],
  systemDetails: ['associations'],
  controls: ['linkedControls'],
  subcontrols: ['linkedControls'],
}

export const useControlImplementationAssociations = (controlImplementationId: string) => {
  const { client } = useGraphQLClient()
  useRefreshOnRelatedChange(CONTROL_IMPLEMENTATIONS_KEY, controlImplementationId, RELATED_SECTIONS)
  return useQuery<GetControlImplementationAssociationsQuery>({
    queryKey: [CONTROL_IMPLEMENTATIONS_KEY, controlImplementationId, 'associations'],
    queryFn: () => client.request(GET_CONTROL_IMPLEMENTATION_ASSOCIATIONS, { controlImplementationId }),
    enabled: !!controlImplementationId,
    placeholderData: undefined,
  })
}

export const useControlImplementationLinkedControls = (controlImplementationId: string, { includeArchived }: { includeArchived: boolean }) => {
  const { client } = useGraphQLClient()
  useRefreshOnRelatedChange(CONTROL_IMPLEMENTATIONS_KEY, controlImplementationId, LINKED_CONTROLS_RELATED_SECTIONS)
  return useQuery<GetControlImplementationLinkedControlsQuery>({
    queryKey: [CONTROL_IMPLEMENTATIONS_KEY, controlImplementationId, LINKED_CONTROLS_SECTION, { includeArchived }],
    queryFn: () =>
      client.request<GetControlImplementationLinkedControlsQuery, GetControlImplementationLinkedControlsQueryVariables>(GET_CONTROL_IMPLEMENTATION_LINKED_CONTROLS, {
        controlImplementationId,
        ...linkedControlsWhere(includeArchived),
      }),
    enabled: !!controlImplementationId,
    placeholderData: keepPreviousForSameEntity(controlImplementationId),
    staleTime: 0,
  })
}

const RESPONSIBILITY_SOURCES_SECTION = 'responsibilitySources'

const RESPONSIBILITY_SOURCES_RELATED_SECTIONS = {
  controls: [RESPONSIBILITY_SOURCES_SECTION],
  subcontrols: [RESPONSIBILITY_SOURCES_SECTION],
  groups: [RESPONSIBILITY_SOURCES_SECTION],
} as const satisfies Readonly<Record<string, readonly string[]>>

export type ResponsibilitySourceNode = ControlResponsibilitySourceFieldsFragment | SubcontrolResponsibilitySourceFieldsFragment

const fetchResponsibilitySources = async (client: ReturnType<typeof useGraphQLClient>['client'], linkedTo: ControlImplementationWhereInput[]): Promise<ResponsibilitySourceNode[]> => {
  const { controlWhere, subcontrolWhere } = linkedControlsWhere(false)
  const [controls, subcontrols] = await Promise.all([
    fetchAllConnectionNodes<ControlResponsibilitySourceFieldsFragment>(async (after) => {
      const result = await client.request<GetControlResponsibilitySourcesQuery, GetControlResponsibilitySourcesQueryVariables>(GET_CONTROL_RESPONSIBILITY_SOURCES, {
        where: { ...controlWhere, hasControlImplementationsWith: linkedTo },
        first: MAX_CONNECTION_RESULTS,
        after,
      })
      return result.controls
    }),
    fetchAllConnectionNodes<SubcontrolResponsibilitySourceFieldsFragment>(async (after) => {
      const result = await client.request<GetSubcontrolResponsibilitySourcesQuery, GetSubcontrolResponsibilitySourcesQueryVariables>(GET_SUBCONTROL_RESPONSIBILITY_SOURCES, {
        where: { ...subcontrolWhere, hasControlImplementationsWith: linkedTo },
        first: MAX_CONNECTION_RESULTS,
        after,
      })
      return result.subcontrols
    }),
  ])
  return [...controls, ...subcontrols]
}

export const useControlImplementationResponsibilitySources = (controlImplementationId: string, { enabled }: { enabled: boolean }) => {
  const { client } = useGraphQLClient()
  useRefreshOnRelatedChange(CONTROL_IMPLEMENTATIONS_KEY, enabled ? controlImplementationId : undefined, RESPONSIBILITY_SOURCES_RELATED_SECTIONS)
  return useQuery<ResponsibilitySourceNode[]>({
    queryKey: [CONTROL_IMPLEMENTATIONS_KEY, controlImplementationId, RESPONSIBILITY_SOURCES_SECTION],
    queryFn: () => fetchResponsibilitySources(client, [{ id: controlImplementationId }]),
    enabled: enabled && !!controlImplementationId,
    placeholderData: keepPreviousForSameEntity(controlImplementationId),
    staleTime: 0,
  })
}

export const useBulkControlImplementationResponsibilitySources = (controlImplementationIds: string[]) => {
  const { client } = useGraphQLClient()
  const ids = useMemo(() => [...new Set(controlImplementationIds)].sort(), [controlImplementationIds])
  return useQuery<ResponsibilitySourceNode[]>({
    queryKey: [CONTROL_IMPLEMENTATIONS_KEY, 'bulk', ids, RESPONSIBILITY_SOURCES_SECTION],
    queryFn: () => fetchResponsibilitySources(client, [{ idIn: ids }]),
    enabled: ids.length > 0,
    staleTime: 0,
  })
}

export const useCreateControlImplementation = () => {
  const { client, queryClient } = useGraphQLClient()

  return useMutation<CreateControlImplementationMutation, Error, CreateControlImplementationInput>({
    mutationFn: (input) => client.request(CREATE_CONTROL_IMPLEMENTATION, { input }),
    onSuccess: (_, input) => {
      invalidateControlImplementationQueries(queryClient)
      invalidateCreateEdgeTargets(input, queryClient)
    },
  })
}

export const useUpdateControlImplementation = () => {
  const { client, queryClient } = useGraphQLClient()

  return useMutation<UpdateControlImplementationMutation, unknown, UpdateControlImplementationMutationVariables>({
    mutationFn: (variables) => client.request(UPDATE_CONTROL_IMPLEMENTATION, { ...variables, input: withVerificationDate(variables.input) }),
    onSuccess: (_, { input }) => {
      invalidateAfterUpdate(input, queryClient)
    },
  })
}

export const useDeleteControlImplementation = () => {
  const { client, queryClient } = useGraphQLClient()

  return useMutation<DeleteControlImplementationMutation, unknown, DeleteControlImplementationMutationVariables>({
    mutationFn: (variables) => client.request(DELETE_CONTROL_IMPLEMENTATION, variables),
    onSuccess: (_, { deleteControlImplementationId }) => {
      invalidateAfterDelete(queryClient, deleteControlImplementationId)
    },
  })
}

export const useBulkEditControlImplementation = () => {
  const { client, queryClient } = useGraphQLClient()

  return useMutation<UpdateBulkControlImplementationMutation, unknown, UpdateBulkControlImplementationMutationVariables>({
    mutationFn: (variables) => client.request(BULK_EDIT_CONTROL_IMPLEMENTATION, { ...variables, input: withVerificationDate(variables.input) }),
    onSuccess: (_, { input }) => {
      invalidateAfterUpdate(input, queryClient)
    },
  })
}

export const useBulkDeleteControlImplementation = () => {
  const { client, queryClient } = useGraphQLClient()

  return useMutation<DeleteBulkControlImplementationMutation, unknown, DeleteBulkControlImplementationMutationVariables>({
    mutationFn: (variables) => client.request(BULK_DELETE_CONTROL_IMPLEMENTATION, variables),
    onSuccess: () => {
      invalidateAfterDelete(queryClient)
    },
  })
}

const CONTROL_IMPLEMENTATION_COMMENTS_KEY = 'controlImplementationComments'

export const useControlImplementationComments = (controlImplementationId: string | null | undefined) =>
  useEntityComments({
    queryKeyPrefix: CONTROL_IMPLEMENTATION_COMMENTS_KEY,
    entityId: controlImplementationId,
    fetchComments: async (client, id) =>
      (await client.request<GetControlImplementationCommentsQuery, GetControlImplementationCommentsQueryVariables>(GET_CONTROL_IMPLEMENTATION_COMMENTS, { controlImplementationId: id }))
        .controlImplementation.comments,
    addComment: async (client, id, text) => {
      await client.request<UpdateControlImplementationMutation, UpdateControlImplementationMutationVariables>(UPDATE_CONTROL_IMPLEMENTATION, {
        updateControlImplementationId: id,
        input: { addComment: { text } },
      })
    },
    editComment: (client, commentId, text) =>
      client.request<UpdateControlImplementationCommentMutation, UpdateControlImplementationCommentMutationVariables>(UPDATE_CONTROL_IMPLEMENTATION_COMMENT, {
        updateControlImplementationCommentId: commentId,
        input: { text },
      }),
  })
