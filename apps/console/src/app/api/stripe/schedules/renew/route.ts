import { billingResourceNotFound, stripeFailureResponse, withBillingCustomer } from '@/lib/server/billing-customer'
import { getStripe, retrieveCustomerSchedule, retrieveCustomerSubscription } from '@/lib/stripe'
import { editablePhases, toPhaseParams } from '@/lib/server/schedule-phase'
import { NextResponse } from 'next/server'

export const POST = withBillingCustomer(async (customerId, req) => {
  try {
    const { scheduleId } = (await req.json()) as { scheduleId?: string }
    if (!scheduleId) {
      return NextResponse.json({ error: 'scheduleId required' }, { status: 400 })
    }

    const schedule = await retrieveCustomerSchedule(scheduleId, customerId)
    if (!schedule) {
      return billingResourceNotFound()
    }

    const subscriptionId = typeof schedule.subscription === 'string' ? schedule.subscription : schedule.subscription?.id
    const subscription = subscriptionId ? await retrieveCustomerSubscription(subscriptionId, customerId) : null
    if (subscription?.status === 'trialing') {
      return NextResponse.json({ error: 'Trial subscriptions cannot be renewed' }, { status: 409 })
    }

    const phases = editablePhases(schedule)
    const lastPhase = phases.at(-1)
    if (!lastPhase) {
      return NextResponse.json({ error: 'No phases found in schedule' }, { status: 404 })
    }

    if (!lastPhase.items.length) {
      return NextResponse.json({ error: 'No items in last phase' }, { status: 404 })
    }

    const updated = await getStripe().subscriptionSchedules.update(scheduleId, {
      end_behavior: 'release',
      phases: phases.map((phase) => toPhaseParams(phase)),
    })

    return NextResponse.json(updated)
  } catch (err: unknown) {
    return stripeFailureResponse('Renew subscription', err, {
      rejected: "Your subscription couldn't be renewed. Contact support to renew it.",
      failed: 'Failed to renew subscription',
    })
  }
})
