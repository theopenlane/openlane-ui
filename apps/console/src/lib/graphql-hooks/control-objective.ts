import { useMutation, useQuery } from '@tanstack/react-query'
import { useGraphQLClient } from '@/hooks/useGraphQLClient'
import { useModuleGatedQuery } from '@/lib/graphql-hooks/use-module-gated-query'
import { ObjectTypes } from '@repo/codegen/src/type-names'
import { CREATE_CONTROL_OBJECTIVE, DELETE_CONTROL_OBJECTIVE, GET_ALL_CONTROL_OBJECTIVES, GET_CONTROL_OBJECTIVES_LIST, UPDATE_CONTROL_OBJECTIVE } from '@repo/codegen/query/control-objective'
import {
  type ControlObjectiveFieldsFragment,
  type CreateControlObjectiveInput,
  type CreateControlObjectiveMutation,
  type DeleteControlObjectiveMutation,
  type DeleteControlObjectiveMutationVariables,
  type GetAllControlObjectivesQuery,
  type GetControlObjectivesListQuery,
  type GetControlObjectivesListQueryVariables,
  type UpdateControlObjectiveMutation,
  type UpdateControlObjectiveMutationVariables,
} from '@repo/codegen/src/schema'

export const useGetControlObjectivesList = (where: GetControlObjectivesListQueryVariables['where'], options?: { enabled?: boolean }) => {
  const { client } = useGraphQLClient()

  return useModuleGatedQuery({
    objectType: ObjectTypes.CONTROL_OBJECTIVE,
    queryKey: ['controlObjectives', 'list', where],
    queryFn: () => client.request<GetControlObjectivesListQuery, GetControlObjectivesListQueryVariables>(GET_CONTROL_OBJECTIVES_LIST, { where }),
    enabled: options?.enabled,
  })
}

export const useGetControlObjectiveById = (id?: string | null) => {
  const { client } = useGraphQLClient()
  const result = useQuery<GetAllControlObjectivesQuery>({
    queryKey: ['controlObjectives', { id }],
    queryFn: () => client.request(GET_ALL_CONTROL_OBJECTIVES, { where: { id } }),
    enabled: !!id,
  })
  const node = result.data?.controlObjectives?.edges?.[0]?.node as ControlObjectiveFieldsFragment | undefined
  return { ...result, data: node }
}

export const useCreateControlObjective = () => {
  const { client, queryClient } = useGraphQLClient()

  return useMutation<CreateControlObjectiveMutation, Error, CreateControlObjectiveInput>({
    mutationFn: (input) => client.request(CREATE_CONTROL_OBJECTIVE, { input }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['controlObjectives'] })
    },
  })
}

export const useUpdateControlObjective = () => {
  const { client, queryClient } = useGraphQLClient()

  return useMutation<UpdateControlObjectiveMutation, unknown, UpdateControlObjectiveMutationVariables>({
    mutationFn: (variables) => client.request(UPDATE_CONTROL_OBJECTIVE, variables),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['controlObjectives'] })
    },
  })
}

export const useDeleteControlObjective = () => {
  const { client, queryClient } = useGraphQLClient()

  return useMutation<DeleteControlObjectiveMutation, unknown, DeleteControlObjectiveMutationVariables>({
    mutationFn: (variables) => client.request(DELETE_CONTROL_OBJECTIVE, variables),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['controlObjectives'] })
    },
  })
}
