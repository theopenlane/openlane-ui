import React, { useId, useMemo, useState } from 'react'
import { ConfirmationDialog } from '@theopenlane/ui/confirmation-dialog'
import { findManageableSchedule, useSwitchIntervalMutation } from '@/lib/query-hooks/stripe'
import { useNotification } from '@/hooks/useNotification'
import { DisabledReasonTooltip } from '@/components/shared/disabled-reason-tooltip/disabled-reason-tooltip'
import {
  intervalAdjective,
  intervalSwitchBlockedReason,
  oppositeInterval,
  planIntervalSwitch,
  scheduleSwitchBlockedReason,
  SWITCH_UNAVAILABLE_REASON,
  switchingPriceIds,
  type TPendingIntervalSwitch,
} from '@/lib/billing/interval-switch'
import { currentAndNextPhase } from '@/lib/billing/schedule-phases'
import { formatDate } from '@/utils/date'
import { fromUnixTime } from 'date-fns'
import { type BillingInterval, type OpenlaneProductsResponse, type SubscriptionSchedulesResponse } from '@/types/stripe'
import { billingIntervalStyles } from './billing-settings.styles'

type TBillingIntervalSwitchProps = {
  catalog: OpenlaneProductsResponse | undefined
  schedules: SubscriptionSchedulesResponse
  currentInterval: BillingInterval | null
  pendingSwitch: TPendingIntervalSwitch | null
  isTrialing: boolean
}

const CATALOG_UNAVAILABLE_REASON = "Billing details couldn't be loaded. Please try again later."

const INTERVAL_OPTIONS: readonly { value: BillingInterval; label: string }[] = [
  { value: 'month', label: 'Monthly' },
  { value: 'year', label: 'Annual (15% off)' },
]

const formatPhaseDate = (unixSeconds: number | undefined): string => (unixSeconds ? formatDate(fromUnixTime(unixSeconds).toISOString()) : 'the end of your billing period')

const BillingIntervalSwitch = ({ catalog, schedules, currentInterval, pendingSwitch, isTrialing }: TBillingIntervalSwitchProps) => {
  const { toggle, option } = billingIntervalStyles()
  const { errorNotification, successNotification } = useNotification()
  const { mutateAsync: switchInterval, isPending: switching } = useSwitchIntervalMutation()
  const [confirmOpen, setConfirmOpen] = useState(false)

  const schedule = findManageableSchedule(schedules)
  const selectedInterval = pendingSwitch?.interval ?? currentInterval
  const targetInterval = selectedInterval ? oppositeInterval(selectedInterval) : null
  const { current: currentPhase, next: nextPhase } = currentAndNextPhase(schedule)
  const switchDate = formatPhaseDate(pendingSwitch?.startsAt ?? nextPhase?.start_date ?? currentPhase?.end_date)
  const pendingNoteId = useId()

  const blockedReason = useMemo(() => {
    const scheduleReason = scheduleSwitchBlockedReason(schedule)
    if (scheduleReason || !schedule?.current_phase || !targetInterval) return scheduleReason ?? SWITCH_UNAVAILABLE_REASON
    if (!catalog) return CATALOG_UNAVAILABLE_REASON
    return intervalSwitchBlockedReason(planIntervalSwitch(catalog, switchingPriceIds(schedule), targetInterval), targetInterval)
  }, [schedule, catalog, targetInterval])

  const handleSwitch = async () => {
    if (!schedule || !targetInterval) return

    try {
      await switchInterval({ scheduleId: schedule.id, interval: targetInterval })
      successNotification(
        pendingSwitch
          ? { title: 'Interval switch cancelled', description: `Your subscription stays on ${intervalAdjective(targetInterval)} billing.` }
          : { title: 'Interval switch scheduled', description: `Your subscription switches to ${intervalAdjective(targetInterval)} billing on ${switchDate}.` },
      )
    } catch (err) {
      errorNotification({
        title: 'Switch failed',
        description: err instanceof Error ? err.message : 'Unable to switch billing interval.',
      })
    }
  }

  return (
    <div className="flex gap-3 items-center p-4 pt-5">
      <span className="font-medium text-base w-28">Billing interval</span>
      <div className={toggle()} role="group" aria-label="Billing interval" aria-describedby={pendingSwitch ? pendingNoteId : undefined}>
        {INTERVAL_OPTIONS.map(({ value, label }) => (
          <DisabledReasonTooltip key={value} reason={selectedInterval === value ? null : blockedReason}>
            <button
              type="button"
              aria-pressed={selectedInterval === value}
              disabled={switching || !!blockedReason || selectedInterval === value}
              onClick={() => setConfirmOpen(true)}
              className={option({ active: selectedInterval === value })}
            >
              {label}
            </button>
          </DisabledReasonTooltip>
        ))}
      </div>
      {pendingSwitch && (
        <span id={pendingNoteId} className="text-sm text-text-informational">
          Switches to {intervalAdjective(pendingSwitch.interval)} billing on {switchDate}
        </span>
      )}
      <ConfirmationDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        onConfirm={() => {
          setConfirmOpen(false)
          handleSwitch()
        }}
        title={targetInterval ? (pendingSwitch ? `Keep ${intervalAdjective(targetInterval)} billing?` : `Switch to ${intervalAdjective(targetInterval)} billing?`) : 'Switch billing interval?'}
        description={
          currentInterval &&
          targetInterval &&
          (pendingSwitch ? (
            <span className="block">
              Your switch to <strong>{intervalAdjective(pendingSwitch.interval)}</strong> billing on <strong>{switchDate}</strong> is cancelled, and your subscription stays on{' '}
              <strong>{intervalAdjective(targetInterval)}</strong> billing.
            </span>
          ) : (
            <span className="block space-y-2">
              <span className="block">
                Your subscription switches from <strong>{intervalAdjective(currentInterval)}</strong> to <strong>{intervalAdjective(targetInterval)}</strong> billing on <strong>{switchDate}</strong>.
                Nothing changes before then.
              </span>
              <span className="block">
                {isTrialing
                  ? `Your trial continues, and your first ${intervalAdjective(targetInterval)} charge is made when it ends.`
                  : `Your first ${intervalAdjective(targetInterval)} charge is made on that date.`}
              </span>
            </span>
          ))
        }
        confirmationText="Confirm"
        confirmationTextVariant="success"
      />
    </div>
  )
}

export default BillingIntervalSwitch
