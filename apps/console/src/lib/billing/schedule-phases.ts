type TPhaseWindow = { start_date: number }

export type TScheduleWithPhases<TPhase extends TPhaseWindow> = {
  phases: readonly TPhase[]
  current_phase: TPhaseWindow | null
}

export const currentAndFuturePhases = <TPhase extends TPhaseWindow>(schedule: TScheduleWithPhases<TPhase> | null | undefined): TPhase[] => {
  const currentStart = schedule?.current_phase?.start_date
  return schedule && currentStart !== undefined ? schedule.phases.filter((phase) => phase.start_date >= currentStart) : []
}

export const currentAndNextPhase = <TPhase extends TPhaseWindow>(schedule: TScheduleWithPhases<TPhase> | null | undefined): { current: TPhase | undefined; next: TPhase | undefined } => {
  const [current, next] = currentAndFuturePhases(schedule)
  return { current, next }
}

export const phasesToSwitch = <TPhase extends TPhaseWindow>(schedule: TScheduleWithPhases<TPhase> | null | undefined): TPhase[] => {
  const [current, ...future] = currentAndFuturePhases(schedule)
  if (future.length > 0) return future
  return current ? [current] : []
}
