import { useQuery, useMutation } from '@tanstack/react-query'
import { useMemo } from 'react'
import { useGraphQLClient } from '@/hooks/useGraphQLClient'
import { invalidateCreateEdgeTargets } from '@/components/shared/object-association/object-association-config'

import {
  CREATE_PROGRAM_WITH_MEMBERS,
  UPDATE_PROGRAM,
  GET_ALL_PROGRAMS,
  GET_PROGRAM_DETAILS_BY_ID,
  GET_PROGRAM_BASIC_INFO,
  GET_EVIDENCE_STATS,
  GET_PROGRAM_SETTINGS,
  GET_PROGRAM_MEMBERS,
  GET_PROGRAM_GROUPS,
  DELETE_PROGRAM,
  UPDATE_PROGRAM_MEMBERSHIP,
  GET_PROGRAM_DASHBOARD,
  GET_PROGRAM_FRAMEWORK_NAMES,
  GET_PROGRAM_SUBMITTED_EVIDENCE,
} from '@repo/codegen/query/program'

import {
  type GetAllProgramsQuery,
  type GetAllProgramsQueryVariables,
  type GetProgramDetailsByIdQuery,
  type GetProgramDetailsByIdQueryVariables,
  type CreateProgramWithMembersMutation,
  type CreateProgramWithMembersMutationVariables,
  type UpdateProgramMutation,
  type UpdateProgramMutationVariables,
  type GetProgramBasicInfoQuery,
  type GetProgramBasicInfoQueryVariables,
  type GetEvidenceStatsQuery,
  type GetProgramSettingsQuery,
  type GetProgramSettingsQueryVariables,
  type ProgramMembershipWhereInput,
  type GetProgramMembersQuery,
  type GetProgramMembersQueryVariables,
  type GetProgramGroupsQuery,
  type GetProgramGroupsQueryVariables,
  type DeleteProgramMutationVariables,
  type UpdateProgramMembershipMutationVariables,
  type ProgramWhereInput,
  type Program,
  type GetProgramDashboardQuery,
  type GetProgramDashboardQueryVariables,
  type GetProgramFrameworkNamesQuery,
  type GetProgramSubmittedEvidenceQuery,
  type GetProgramSubmittedEvidenceQueryVariables,
  EvidenceEvidenceStatus,
} from '@repo/codegen/src/schema'
import { type TPagination } from '@theopenlane/ui/pagination-types'
import { ObjectTypes } from '@repo/codegen/src/type-names'
import { useHasObjectType } from '@/lib/subscription-plan/hooks/use-module-access'
import { getNodes } from '@/lib/graphql-hooks/connection'
import { TASK_DEFAULT_STATUSES } from '@/components/pages/protected/tasks/util/task'

const EMPTY_PROGRAM_OPTIONS: { label: string; value: string }[] = []

export interface UseGetAllProgramsArgs {
  where?: GetAllProgramsQueryVariables['where']
  orderBy?: GetAllProgramsQueryVariables['orderBy']
  pagination?: TPagination | null
  enabled?: boolean
}

export const useGetAllPrograms = ({ where, orderBy, enabled = true }: UseGetAllProgramsArgs = {}) => {
  const { client } = useGraphQLClient()

  return useQuery<GetAllProgramsQuery, GetAllProgramsQueryVariables>({
    queryKey: ['programs', { where, orderBy }],
    queryFn: async () => client.request(GET_ALL_PROGRAMS, { where, orderBy }),
    enabled,
  })
}

export const useGetAllProgramsPaginated = ({ where, orderBy, pagination, enabled = true }: UseGetAllProgramsArgs) => {
  const { client } = useGraphQLClient()

  const queryResult = useQuery<GetAllProgramsQuery, GetAllProgramsQueryVariables>({
    queryKey: ['programs', where, orderBy, pagination?.page, pagination?.pageSize],
    queryFn: () =>
      client.request(GET_ALL_PROGRAMS, {
        where,
        orderBy,
        ...pagination?.query,
      }),
    enabled,
  })

  const edges = queryResult.data?.programs?.edges ?? []
  const programs = edges.map((edge) => edge?.node).filter(Boolean) as Program[]

  const paginationMeta = {
    totalCount: queryResult.data?.programs?.totalCount ?? 0,
    pageInfo: queryResult.data?.programs?.pageInfo,
    isLoading: queryResult.isLoading,
  }

  return {
    ...queryResult,
    programs,
    paginationMeta,
  }
}

export const useGetProgramDetailsById = (programId: string | null) => {
  const { client } = useGraphQLClient()

  return useQuery<GetProgramDetailsByIdQuery, GetProgramDetailsByIdQueryVariables>({
    queryKey: ['programs', programId],
    queryFn: async () => client.request(GET_PROGRAM_DETAILS_BY_ID, { programId }),
    enabled: !!programId,
  })
}

export const useCreateProgramWithMembers = () => {
  const { client, queryClient } = useGraphQLClient()

  return useMutation<CreateProgramWithMembersMutation, unknown, CreateProgramWithMembersMutationVariables>({
    mutationFn: (variables) => client.request(CREATE_PROGRAM_WITH_MEMBERS, variables),
    onSuccess: (_, { input }) => {
      queryClient.invalidateQueries({
        predicate: (query) => {
          const key = query.queryKey[0]
          return key === 'programs' || key === 'dashboard'
        },
      })
      invalidateCreateEdgeTargets(input.program, queryClient)
    },
  })
}

export const useUpdateProgram = () => {
  const { client, queryClient } = useGraphQLClient()

  return useMutation<UpdateProgramMutation, unknown, UpdateProgramMutationVariables>({
    mutationFn: (variables) => client.request(UPDATE_PROGRAM, variables),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['programs'] }),
  })
}

export const useGetProgramBasicInfo = (programId: string | null, enabled: boolean = true) => {
  const { client } = useGraphQLClient()

  return useQuery<GetProgramBasicInfoQuery, GetProgramBasicInfoQueryVariables>({
    queryKey: ['programs', programId, 'basic'],
    queryFn: async () => client.request(GET_PROGRAM_BASIC_INFO, { programId }),
    enabled: !!programId && enabled,
  })
}

export const EVIDENCE_STAT_STATUS_GROUPS = {
  requested: [EvidenceEvidenceStatus.REQUESTED],
  submitted: [EvidenceEvidenceStatus.SUBMITTED, EvidenceEvidenceStatus.READY_FOR_AUDITOR],
  readyForAuditor: [EvidenceEvidenceStatus.READY_FOR_AUDITOR],
  accepted: [EvidenceEvidenceStatus.AUDITOR_APPROVED],
} as const satisfies Record<string, readonly EvidenceEvidenceStatus[]>

export type EvidenceStatGroupKey = keyof typeof EVIDENCE_STAT_STATUS_GROUPS

export type ProgramEvidenceScopeStats = {
  total: number
  framework: number
  organization: number
  byGroup: Record<EvidenceStatGroupKey, number>
}

export const useProgramEvidenceStats = (programId: string | undefined) => {
  const { client } = useGraphQLClient()

  return useQuery<ProgramEvidenceScopeStats>({
    queryKey: ['program-evidence-stats', programId],
    queryFn: async () => {
      const data = await client.request<GetEvidenceStatsQuery>(GET_EVIDENCE_STATS, { programId })

      return {
        total: data.totalControls.totalCount,
        framework: data.frameworkControls.totalCount,
        organization: data.organizationControls.totalCount,
        byGroup: {
          requested: data.requested.totalCount,
          submitted: data.submitted.totalCount,
          readyForAuditor: data.readyForAuditor.totalCount,
          accepted: data.accepted.totalCount,
        },
      }
    },
    enabled: !!programId,
  })
}

export const useProgramSelect = ({ where, orderBy }: Pick<UseGetAllProgramsArgs, 'where' | 'orderBy'> = {}) => {
  const hasProgramAccess = useHasObjectType(ObjectTypes.PROGRAM)
  const query = useGetAllPrograms({ where, orderBy, enabled: hasProgramAccess })

  const programOptions = useMemo(
    () => query.data?.programs?.edges?.flatMap((edge) => (edge?.node?.id && edge?.node?.name ? [{ label: edge.node.name, value: edge.node.id }] : [])) ?? EMPTY_PROGRAM_OPTIONS,
    [query.data],
  )

  return {
    programOptions,
    hasProgramAccess,
    isLoading: hasProgramAccess && query.isLoading,
    isSuccess: !hasProgramAccess || query.isSuccess,
    isError: hasProgramAccess && query.isError,
  }
}

export const useGetProgramSettings = (programId: string | null) => {
  const { client } = useGraphQLClient()

  return useQuery<GetProgramSettingsQuery, GetProgramSettingsQueryVariables>({
    queryKey: ['programs', programId, 'settings'],
    queryFn: async () => client.request(GET_PROGRAM_SETTINGS, { programId }),
    enabled: !!programId,
  })
}

export const useGetProgramMembers = ({ pagination, where, enabled = true }: { pagination?: TPagination; where?: ProgramMembershipWhereInput; enabled?: boolean }) => {
  const { client } = useGraphQLClient()

  return useQuery<GetProgramMembersQuery, GetProgramMembersQueryVariables>({
    queryKey: ['programMemberships', pagination?.pageSize, pagination?.page, where],
    queryFn: () => client.request(GET_PROGRAM_MEMBERS, { ...pagination?.query, where }),
    enabled,
  })
}

export const useGetProgramGroups = ({ programId, enabled = true }: { programId: string | null; pagination?: TPagination; enabled?: boolean }) => {
  const { client } = useGraphQLClient()

  return useQuery<GetProgramGroupsQuery, GetProgramGroupsQueryVariables>({
    queryKey: ['programs', programId, 'groups'],
    queryFn: () =>
      client.request(GET_PROGRAM_GROUPS, {
        programId,
      }),
    enabled: enabled && !!programId,
  })
}

export const useDeleteProgram = () => {
  const { client, queryClient } = useGraphQLClient()

  return useMutation<void, Error, DeleteProgramMutationVariables>({
    mutationFn: ({ deleteProgramId }) => client.request(DELETE_PROGRAM, { deleteProgramId }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['programs'] }),
  })
}

export const useUpdateProgramMembership = () => {
  const { client } = useGraphQLClient()

  return useMutation({
    mutationFn: async (variables: UpdateProgramMembershipMutationVariables) => {
      return client.request(UPDATE_PROGRAM_MEMBERSHIP, variables)
    },
  })
}

export const useGetProgramDashboard = ({ where }: { where?: ProgramWhereInput }) => {
  const { client } = useGraphQLClient()

  return useQuery<GetProgramDashboardQuery, GetProgramDashboardQueryVariables>({
    queryKey: ['programs', 'dashboard', where],
    queryFn: async () => {
      return client.request(GET_PROGRAM_DASHBOARD, { where, openTaskStatuses: TASK_DEFAULT_STATUSES })
    },
  })
}

export const PROGRAM_SUBMITTED_EVIDENCE_COUNT_KEY = ['programs', 'submitted-evidence-count']

export const useProgramSubmittedEvidenceCount = (programId: string) => {
  const { client } = useGraphQLClient()

  return useQuery<GetProgramSubmittedEvidenceQuery, Error, number>({
    queryKey: [...PROGRAM_SUBMITTED_EVIDENCE_COUNT_KEY, programId],
    queryFn: () => client.request<GetProgramSubmittedEvidenceQuery, GetProgramSubmittedEvidenceQueryVariables>(GET_PROGRAM_SUBMITTED_EVIDENCE, { programId }),
    select: (data) => data.controls.totalCount,
  })
}

const NO_FRAMEWORK_NAMES: string[] = []

const selectFrameworkNames = (data: GetProgramFrameworkNamesQuery): string[] => [...new Set(getNodes(data.programs).flatMap((program) => (program.frameworkName ? [program.frameworkName] : [])))]

export const useProgramFrameworkNames = ({ enabled = true }: { enabled?: boolean } = {}) => {
  const { client } = useGraphQLClient()
  const hasProgramAccess = useHasObjectType(ObjectTypes.PROGRAM)

  const query = useQuery<GetProgramFrameworkNamesQuery, Error, string[]>({
    queryKey: ['programs', 'framework-names'],
    queryFn: () => client.request(GET_PROGRAM_FRAMEWORK_NAMES),
    select: selectFrameworkNames,
    enabled: enabled && hasProgramAccess,
  })

  return {
    frameworkNames: !hasProgramAccess ? NO_FRAMEWORK_NAMES : query.isPlaceholderData ? undefined : query.data,
    isError: hasProgramAccess && query.isError,
  }
}

export type ProgramFromGetProgramDashboard = NonNullable<NonNullable<NonNullable<GetProgramDashboardQuery['programs']>['edges']>[number]>['node']
