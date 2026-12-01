import { billingResourceNotFound, stripeFailureResponse, withBillingCustomer } from '@/lib/server/billing-customer'
import { getStripe, priceIdOf, retrieveCustomerSchedule } from '@/lib/stripe'
import { fetchCatalog } from '@/lib/server/fetch-catalog'
import { editablePhases, toPhaseParams } from '@/lib/server/schedule-phase'
import { catalogPriceIds, FULL_CATALOG, PURCHASABLE_CATALOG } from '@/lib/billing/product-catalog'
import { NextResponse } from 'next/server'
import type Stripe from 'stripe'

type Action = 'subscribe' | 'unsubscribe'

interface RequestBody {
  scheduleId: string
  priceId: string
  quantity?: number
  action: Action
}

export const POST = withBillingCustomer(async (customerId, req) => {
  try {
    const { scheduleId, priceId, quantity = 1, action } = (await req.json()) as RequestBody

    if (!scheduleId || !priceId || !action) {
      return NextResponse.json({ error: 'scheduleId, priceId and action are required' }, { status: 400 })
    }

    if (!Number.isInteger(quantity) || quantity < 1) {
      return NextResponse.json({ error: 'quantity must be a positive whole number' }, { status: 400 })
    }

    let schedule = await retrieveCustomerSchedule(scheduleId, customerId)
    if (!schedule) {
      return billingResourceNotFound()
    }

    const [loadedCurrentPhase] = editablePhases(schedule)
    const onCurrentPhase = !!loadedCurrentPhase?.items.some((item) => priceIdOf(item.price) === priceId)

    if (action === 'subscribe' && !catalogPriceIds(await fetchCatalog(onCurrentPhase ? FULL_CATALOG : PURCHASABLE_CATALOG)).has(priceId)) {
      return NextResponse.json({ error: 'This price is not available for purchase' }, { status: 400 })
    }

    const newPrice = (await getStripe().prices.retrieve(priceId)) as Stripe.Price

    if (action === 'subscribe' && !newPrice.recurring) {
      return NextResponse.json(
        {
          error: 'This endpoint only supports recurring prices. One-time prices should be billed immediately as invoice items.',
        },
        { status: 400 },
      )
    }

    if (schedule.status === 'released' && schedule.released_subscription) {
      schedule = (await getStripe().subscriptionSchedules.create({
        from_subscription: schedule.released_subscription as string,
      })) as Stripe.SubscriptionSchedule
    }

    const phases = editablePhases(schedule).map((phase) => toPhaseParams(phase))
    const [currentPhase, ...futurePhases] = phases
    if (!currentPhase) {
      return NextResponse.json({ error: 'Schedule has no current_phase' }, { status: 400 })
    }

    if (action === 'subscribe') {
      for (const phase of phases) {
        const exists = phase.items?.some((it) => it.price === priceId)
        if (!exists) {
          phase.items = [...(phase.items ?? []), { price: priceId, quantity }]
        }
      }
    } else if (action === 'unsubscribe') {
      const remainingItems = (phase: Stripe.SubscriptionScheduleUpdateParams.Phase) => (phase.items ?? []).filter((it) => it.price !== priceId)
      const phasesLosingItems = futurePhases.length > 0 ? futurePhases : [currentPhase]

      if (phasesLosingItems.some((phase) => remainingItems(phase).length === 0)) {
        return NextResponse.json(
          {
            error: 'Removing this item would leave the future phase empty. If you intend to cancel, use a cancel flow.',
          },
          { status: 400 },
        )
      }

      if (futurePhases.length > 0) {
        for (const phase of futurePhases) {
          phase.items = remainingItems(phase)
        }
      } else {
        phases.push({
          ...currentPhase,
          start_date: currentPhase.end_date,
          end_date: undefined,
          trial: undefined,
          trial_end: undefined,
          billing_cycle_anchor: undefined,
          proration_behavior: 'create_prorations',
          add_invoice_items: [],
          items: remainingItems(currentPhase),
        })
      }
    } else {
      return NextResponse.json({ error: 'Invalid action. Use "subscribe" or "unsubscribe".' }, { status: 400 })
    }

    const updated = await getStripe().subscriptionSchedules.update(schedule.id, {
      phases,
    })

    return NextResponse.json(updated)
  } catch (err) {
    return stripeFailureResponse('Update subscription', err, {
      rejected: "Your subscription couldn't be updated. Contact support to change your modules.",
      failed: 'Schedule update failed',
    })
  }
})
