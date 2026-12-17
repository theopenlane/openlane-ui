import React, { useId, useState } from 'react'
import { ConfirmationDialog } from '@theopenlane/ui/confirmation-dialog'
import { findManageableSchedule, useSwitchIntervalMutation } from '@/lib/query-hooks/stripe'
import { useNotification } from '@/hooks/useNotification'
import { DisabledReasonTooltip } from '@/components/shared/disabled-reason-tooltip/disabled-reason-tooltip'
import {
  intervalAdjective,
  intervalSwitchBlockedReason,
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
  const [targetInterval, setTargetInterval] = useState<BillingInterval | null>(null)

  const schedule = findManageableSchedule(schedules)
  const selectedInterval = pendingSwitch?.interval ?? currentInterval
  const cancellingSwitch = pendingSwitch && targetInterval === currentInterval

  const { current: currentPhase, next: nextPhase } = currentAndNextPhase(schedule)
  const switchDate = formatPhaseDate(pendingSwitch?.startsAt ?? nextPhase?.start_date ?? currentPhase?.end_date)
  const pendingNoteId = useId()

  const blockedReasonFor = (interval: BillingInterval) => {
    const scheduleReason = scheduleSwitchBlockedReason(schedule)

    if (scheduleReason || !schedule?.current_phase || !currentInterval) return scheduleReason ?? SWITCH_UNAVAILABLE_REASON
    if (!catalog) return CATALOG_UNAVAILABLE_REASON

    return intervalSwitchBlockedReason(planIntervalSwitch(catalog, switchingPriceIds(schedule), interval), interval)
  }

  const options = INTERVAL_OPTIONS.map((option) => ({
    ...option,
    blockedReason: selectedInterval === option.value ? null : blockedReasonFor(option.value),
  }))

  const handleSwitch = async () => {
    if (!schedule || !targetInterval) return

    try {
      await switchInterval({ scheduleId: schedule.id, interval: targetInterval })
      successNotification(
        cancellingSwitch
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

      {currentInterval === 'quarter' && <span className="text-sm">Billed quarterly</span>}

      <div className={toggle()} role="group" aria-label="Billing interval" aria-describedby={pendingSwitch ? pendingNoteId : undefined}>
        {options.map(({ value, label, blockedReason }) => (
          <DisabledReasonTooltip key={value} reason={blockedReason}>
            <button
              type="button"
              aria-pressed={selectedInterval === value}
              disabled={switching || !!blockedReason || selectedInterval === value}
              onClick={() => {
                setTargetInterval(value)
                setConfirmOpen(true)
              }}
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
        title={targetInterval ? (cancellingSwitch ? `Keep ${intervalAdjective(targetInterval)} billing?` : `Switch to ${intervalAdjective(targetInterval)} billing?`) : 'Switch billing interval?'}
        description={
          currentInterval &&
          targetInterval &&
          (cancellingSwitch ? (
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
