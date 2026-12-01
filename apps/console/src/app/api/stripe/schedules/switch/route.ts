import { billingResourceNotFound, stripeFailureResponse, withBillingCustomer } from '@/lib/server/billing-customer'
import { getStripe, priceIdOf, retrieveCustomerSchedule } from '@/lib/stripe'
import { fetchCatalog } from '@/lib/server/fetch-catalog'
import { editablePhases, toPhaseParams } from '@/lib/server/schedule-phase'
import { FULL_CATALOG } from '@/lib/billing/product-catalog'
import { BILLING_INTERVALS, intervalSwitchBlockedReason, planIntervalSwitch, scheduleSwitchBlockedReason } from '@/lib/billing/interval-switch'
import { NextResponse } from 'next/server'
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

    const switchingPhases = editablePhases(schedule)
    const plan = planIntervalSwitch(
      catalog,
      switchingPhases.flatMap((phase) => phase.items.map((item) => priceIdOf(item.price))),
      interval,
    )

    const blockedReason = intervalSwitchBlockedReason(plan, interval)
    if (blockedReason) {
      console.warn('[billing] interval switch blocked', { scheduleId, interval, unswitchableProducts: plan.unswitchableProducts, unknownPriceIds: plan.unknownPriceIds })
      return conflict(blockedReason)
    }

    const swapTargets = new Map(plan.swaps.map(({ from, to }) => [from, to]))

    const phases = switchingPhases.map((phase) => toPhaseParams(phase, (priceId) => swapTargets.get(priceId) ?? priceId))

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
