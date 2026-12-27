import { useEffect, useMemo, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { format } from 'date-fns'
import { useExclusiveAction } from '@/hooks/useExclusiveAction'
import { useNotification } from '@/hooks/useNotification'
import { useIntegrationPermissions } from '@/lib/authz/use-integration-permissions'
import { useDirectorySyncIntegrations, type TDirectorySyncIntegration } from '@/lib/graphql-hooks/integration'
import { INTEGRATION_RUNS_QUERY_KEY, useIntegrationRunSummaries } from '@/lib/graphql-hooks/integration-run'
import { type TAccessReviewAccount } from '@/lib/graphql-hooks/directory-account'
import { DIRECTORY_SYNC_OPERATION, runIntegrationOperation } from '@/lib/integrations/flow'
import { isOperableIntegration } from '@/lib/integrations/health'
import { type IntegrationProvider } from '@/lib/integrations/types'
import { runOutcomeMeta } from '@/lib/integrations/run-health'
import { operationAvailability, providerForDefinitionID } from '@/lib/integrations/utils'
import { useIntegrationProviders } from '@/lib/query-hooks/integrations'
import { getNodes } from '@/lib/graphql-hooks/connection'
import { parseErrorMessage, UserFacingError } from '@/utils/graphQlErrorMatcher'
import { lastSyncedAt, resolveDirectorySyncState, type TDirectorySyncState } from './directory-sync-state'

const CLOCK_TICK_MS = 60 * 1000 // 1min
const RECENT_RUN_COUNT = 20

const supportsSync = (provider: IntegrationProvider | undefined) =>
  (provider?.operations ?? []).some(({ name, policy, disabledForAll }) => name === DIRECTORY_SYNC_OPERATION && !policy?.inline && !disabledForAll)

const syncStateReason = (state: TDirectorySyncState) => {
  if (state.status === 'running') return 'A sync is already running.'
  if (state.status === 'cooldown') return `A sync already ran in the last hour. You can sync again at ${format(state.availableAt, 'h:mm a')}.`
  return undefined
}

export const useDirectorySync = (accounts: TAccessReviewAccount[]) => {
  const queryClient = useQueryClient()
  const { successNotification, errorNotification } = useNotification()
  const { canRunOperations } = useIntegrationPermissions()
  const [now, setNow] = useState(() => Date.now())
  const { pending, runExclusive } = useExclusiveAction<'sync'>()
  const seenFinishedRunsRef = useRef<string | null>(null)

  const integrationIds = useMemo(() => [...new Set(accounts.flatMap(({ integrationID }) => (integrationID ? [integrationID] : [])))].sort(), [accounts])
  const { integrations, isPending: isIntegrationsPending } = useDirectorySyncIntegrations(integrationIds, canRunOperations)
  const { data: providerData } = useIntegrationProviders()
  const {
    runs,
    isPending: isRunsPending,
    isError: isRunsError,
    refetch: refetchRuns,
  } = useIntegrationRunSummaries({
    where: { integrationIDIn: integrationIds, operationName: DIRECTORY_SYNC_OPERATION },
    first: RECENT_RUN_COUNT,
    enabled: canRunOperations && integrationIds.length > 0,
  })

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), CLOCK_TICK_MS)
    return () => clearInterval(timer)
  }, [])

  const state = resolveDirectorySyncState(runs, now)
  const isRunning = state.status === 'running'
  const hasLoadedRuns = canRunOperations && integrationIds.length > 0 && !isRunsPending && !isRunsError
  const finishedRuns = runs
    .filter((run) => runOutcomeMeta(run).isFinished)
    .map(({ id }) => id)
    .join()

  useEffect(() => {
    if (!hasLoadedRuns) return
    if (seenFinishedRunsRef.current !== null && seenFinishedRunsRef.current !== finishedRuns) {
      queryClient.invalidateQueries({ queryKey: ['directoryAccounts'] })
    }
    seenFinishedRunsRef.current = finishedRuns
  }, [hasLoadedRuns, finishedRuns, queryClient])

  const providers = providerData?.providers ?? []
  const syncable = integrations.filter(({ definitionID }) => supportsSync(providerForDefinitionID(definitionID, providers)))
  const canStart = (integration: TDirectorySyncIntegration) =>
    isOperableIntegration(integration.status) && operationAvailability(providerForDefinitionID(integration.definitionID, providers), integration, DIRECTORY_SYNC_OPERATION) === 'enabled'
  const startable = syncable.filter(canStart)

  const syncedAt = useMemo(
    () =>
      lastSyncedAt(
        runs,
        accounts.map(({ observedAt }) => observedAt),
      ),
    [runs, accounts],
  )

  const unavailableReason = () => {
    if (!canRunOperations) return 'You need permission to manage integrations to sync this directory.'
    if (isRunsError) return 'Sync history could not be loaded.'
    if (startable.length === 0) return 'Directory sync is turned off or the integration needs attention.'
    return syncStateReason(state)
  }

  const isFromIntegration = integrationIds.length > 0
  const isLoading = isFromIntegration && canRunOperations && (isIntegrationsPending || isRunsPending || !providerData)

  const ensureNotRunning = async () => {
    if (!canRunOperations || !isFromIntegration) return
    const latest = await refetchRuns({ throwOnError: true })
    if (resolveDirectorySyncState(getNodes(latest.data?.integrationRuns), Date.now()).status === 'running') {
      throw new UserFacingError('The directory is syncing. Complete the review when it finishes.')
    }
  }

  const start = async () => {
    try {
      const latest = await refetchRuns({ throwOnError: true })
      const blockedReason = syncStateReason(resolveDirectorySyncState(getNodes(latest.data?.integrationRuns), Date.now()))
      if (blockedReason) {
        setNow(Date.now())
        errorNotification({ title: 'Sync not started', description: blockedReason })
        return
      }
      const results = await Promise.allSettled(startable.map(({ id }) => runIntegrationOperation({ integrationId: id, operation: DIRECTORY_SYNC_OPERATION })))
      const failure = results.find((result) => result.status === 'rejected')
      if (results.some((result) => result.status === 'fulfilled')) {
        successNotification({ title: 'Sync started', description: 'The account list updates when the sync finishes.' })
      }
      if (failure) throw failure.reason
    } catch (error) {
      errorNotification({ title: 'Sync failed to start', description: parseErrorMessage(error) })
    } finally {
      await queryClient.invalidateQueries({ queryKey: [INTEGRATION_RUNS_QUERY_KEY] })
      setNow(Date.now())
    }
  }

  return {
    isFromIntegration,
    showSync: isFromIntegration && !isLoading && (!canRunOperations || syncable.length > 0),
    disabledReason: unavailableReason(),
    isSyncing: pending !== null || isRunning,
    lastSyncedAt: syncedAt,
    ensureNotRunning,
    sync: () => runExclusive('sync', start),
  }
}

export type TDirectorySync = ReturnType<typeof useDirectorySync>
