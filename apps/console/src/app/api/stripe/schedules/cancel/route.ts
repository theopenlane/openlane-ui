import { billingResourceNotFound, stripeFailureResponse, withBillingCustomer } from '@/lib/server/billing-customer'
import { getStripe, retrieveCustomerSchedule } from '@/lib/stripe'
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
    const [currentPhase] = editablePhases(schedule)
    if (!currentPhase) {
      return NextResponse.json({ error: 'No active phase found' }, { status: 404 })
    }

    const updated = await getStripe().subscriptionSchedules.update(scheduleId, {
      end_behavior: 'cancel',
      phases: [toPhaseParams(currentPhase)],
    })

    return NextResponse.json(updated)
  } catch (err: unknown) {
    return stripeFailureResponse('Cancel subscription', err, {
      rejected: "Your subscription couldn't be cancelled. Contact support to cancel it.",
      failed: 'Failed to cancel subscription',
    })
  }
})
