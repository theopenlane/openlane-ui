import { IntegrationRunIntegrationRunStatus } from '@repo/codegen/src/schema'
import { runOutcomeMeta, type TIntegrationRunSummary } from '@/lib/integrations/run-health'

const SYNC_COOLDOWN_MS = 60 * 60 * 1000 // 1hr
const ABANDONED_RUN_MS = 6 * 60 * 60 * 1000 // 6hr

type TSyncRun = Pick<TIntegrationRunSummary, 'status' | 'error' | 'startedAt' | 'createdAt' | 'finishedAt'>

export type TDirectorySyncState = { status: 'ready' } | { status: 'running' } | { status: 'cooldown'; availableAt: number }

const runTime = (run: TSyncRun) => Date.parse(run.startedAt ?? run.createdAt ?? '')

export const resolveDirectorySyncState = (runs: TSyncRun[], now: number): TDirectorySyncState => {
  if (runs.some((run) => !runOutcomeMeta(run).isFinished && now - runTime(run) < ABANDONED_RUN_MS)) return { status: 'running' }

  const startTimes = runs
    .filter((run) => run.status !== IntegrationRunIntegrationRunStatus.CANCELLED)
    .map(runTime)
    .filter((time) => !Number.isNaN(time))
  const availableAt = Math.max(0, ...startTimes) + SYNC_COOLDOWN_MS

  return startTimes.length > 0 && availableAt > now ? { status: 'cooldown', availableAt } : { status: 'ready' }
}

export const lastSyncedAt = (runs: TSyncRun[], observedTimes: string[]): string | null => {
  const finished = runs.flatMap((run) => (run.status === IntegrationRunIntegrationRunStatus.SUCCESS && run.finishedAt ? [run.finishedAt] : []))
  const candidates = finished.length > 0 ? finished : observedTimes
  return candidates.reduce<string | null>((latest, time) => (!latest || Date.parse(time) > Date.parse(latest) ? time : latest), null)
}
