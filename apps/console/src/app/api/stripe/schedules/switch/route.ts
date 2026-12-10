import { billingResourceNotFound, stripeFailureResponse, withBillingCustomer } from '@/lib/server/billing-customer'
import { getStripe, retrieveCustomerSchedule } from '@/lib/stripe'
import { fetchCatalog } from '@/lib/server/fetch-catalog'
import { editablePhases, phaseParamPriceIds, toPhaseParams, upcomingPhases } from '@/lib/server/schedule-phase'
import { FULL_CATALOG } from '@/lib/billing/product-catalog'
import { BILLING_INTERVALS, intervalSwitchBlockedReason, planIntervalSwitch, pricesInterval, scheduleSwitchBlockedReason, SWITCH_UNAVAILABLE_REASON } from '@/lib/billing/interval-switch'
import { NextResponse } from 'next/server'
import type Stripe from 'stripe'
import { z } from 'zod'

const switchIntervalBody = z.object({
  scheduleId: z.string().min(1),
  interval: z.enum(BILLING_INTERVALS),
})

const conflict = (error: string) => NextResponse.json({ error }, { status: 409 })

export const POST = withBillingCustomer(async (customerId, req) => {
  const body = switchIntervalBody.safeParse(await req.json().catch(() => null))

  if (!body.success) {
    return NextResponse.json({ error: 'scheduleId and an interval of "month" or "year" are required' }, { status: 400 })
  }

  const { scheduleId, interval } = body.data

  try {
    const [schedule, catalog] = await Promise.all([retrieveCustomerSchedule(scheduleId, customerId), fetchCatalog(FULL_CATALOG)])
    if (!schedule) {
      return billingResourceNotFound()
    }

    const scheduleBlockedReason = scheduleSwitchBlockedReason(schedule)
    if (scheduleBlockedReason) {
      return conflict(scheduleBlockedReason)
    }

    const [currentPhase, ...futurePhases] = editablePhases(schedule).map((phase) => toPhaseParams(phase))
    if (!currentPhase) {
      return conflict(SWITCH_UNAVAILABLE_REASON)
    }

    const switchingPhases = upcomingPhases(currentPhase, futurePhases)
    const switchingPriceIds = switchingPhases.flatMap(phaseParamPriceIds)
    const plan = planIntervalSwitch(catalog, switchingPriceIds, interval)

    const alreadyScheduled = plan.swaps.length === 0 && plan.unswitchableProducts.length === 0 && plan.unknownPriceIds.length === 0 && pricesInterval(catalog, switchingPriceIds) === interval
    if (alreadyScheduled) {
      return NextResponse.json({ scheduleId, interval, swaps: [], updated: schedule })
    }

    const blockedReason = intervalSwitchBlockedReason(plan, interval)
    if (blockedReason) {
      console.warn('[billing] interval switch blocked', { scheduleId, interval, unswitchableProducts: plan.unswitchableProducts, unknownPriceIds: plan.unknownPriceIds })
      return conflict(blockedReason)
    }

    const swapTargets = new Map(plan.swaps.map(({ from, to }) => [from, to]))
    const changesInterval = pricesInterval(catalog, phaseParamPriceIds(currentPhase)) !== interval
    const lastIndex = switchingPhases.length - 1

    const switchedPhases = switchingPhases.map((phase, index): Stripe.SubscriptionScheduleUpdateParams.Phase => ({
      ...phase,
      items: phase.items?.map((item) => ({ ...item, price: item.price && (swapTargets.get(item.price) ?? item.price) })),
      billing_cycle_anchor: index === 0 ? (changesInterval ? 'phase_start' : 'automatic') : phase.billing_cycle_anchor,
      end_date: index === lastIndex ? undefined : phase.end_date,
    }))

    const phases = [currentPhase, ...switchedPhases]

    const updated = await getStripe().subscriptionSchedules.update(scheduleId, { phases })

    return NextResponse.json({ scheduleId, interval, swaps: plan.swaps, updated })
  } catch (err: unknown) {
    return stripeFailureResponse(
      'Switch billing interval',
      err,
      { rejected: "Your subscription couldn't be switched. Contact support to change your billing interval.", failed: 'Failed to switch billing interval. Please try again later.' },
      { scheduleId, interval },
    )
  }
})
