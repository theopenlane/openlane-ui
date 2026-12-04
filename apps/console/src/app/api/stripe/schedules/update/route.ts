import { billingResourceNotFound, stripeFailureResponse, withBillingCustomer } from '@/lib/server/billing-customer'
import { getStripe, priceIdOf, retrieveCustomerSchedule } from '@/lib/stripe'
import { fetchCatalog } from '@/lib/server/fetch-catalog'
import { editablePhases, phaseParamPriceIds, toPhaseParams, upcomingPhases } from '@/lib/server/schedule-phase'
import { catalogPriceIds, FULL_CATALOG, isBaseModule, productKeyOfPrice, productOfPrice, PURCHASABLE_CATALOG } from '@/lib/billing/product-catalog'
import { counterpartPrice, NO_COUNTERPART_PRICE_ERROR, pricesInterval } from '@/lib/billing/interval-switch'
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

    const [loadedSchedule, catalog] = await Promise.all([retrieveCustomerSchedule(scheduleId, customerId), fetchCatalog(FULL_CATALOG)])
    let schedule = loadedSchedule
    if (!schedule) {
      return billingResourceNotFound()
    }

    if (schedule.status === 'active' && schedule.end_behavior === 'cancel') {
      return NextResponse.json({ error: 'Renew your subscription to change its modules.' }, { status: 409 })
    }

    const product = productOfPrice(catalog, priceId)
    if (action === 'unsubscribe' && product && isBaseModule(product)) {
      return NextResponse.json({ error: "The base module can't be removed. Cancel your subscription instead." }, { status: 400 })
    }

    const [loadedCurrentPhase] = editablePhases(schedule)
    const onCurrentPhase = !!loadedCurrentPhase?.items.some((item) => priceIdOf(item.price) === priceId)

    if (action === 'subscribe' && !catalogPriceIds(onCurrentPhase ? catalog : await fetchCatalog(PURCHASABLE_CATALOG)).has(priceId)) {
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

    const [currentPhase, ...futurePhases] = editablePhases(schedule).map((phase) => toPhaseParams(phase))
    if (!currentPhase) {
      return NextResponse.json({ error: 'Schedule has no current_phase' }, { status: 400 })
    }

    let phases: Stripe.SubscriptionScheduleUpdateParams.Phase[]

    if (action === 'subscribe') {
      const pricedPhases = [currentPhase, ...futurePhases].map((phase) => {
        const phaseInterval = pricesInterval(catalog, phaseParamPriceIds(phase))
        return { phase, phasePrice: phaseInterval ? counterpartPrice(catalog, priceId, phaseInterval) : priceId }
      })

      if (pricedPhases.some(({ phasePrice }) => !phasePrice)) {
        return NextResponse.json({ error: NO_COUNTERPART_PRICE_ERROR }, { status: 409 })
      }

      phases = pricedPhases.map(({ phase, phasePrice }) =>
        !phasePrice || phaseParamPriceIds(phase).includes(phasePrice) ? phase : { ...phase, items: [...(phase.items ?? []), { price: phasePrice, quantity }] },
      )
    } else if (action === 'unsubscribe') {
      const productKey = (id: string) => productKeyOfPrice(catalog, id) ?? id
      const removedProduct = productKey(priceId)
      const remaining = upcomingPhases(currentPhase, futurePhases).map((phase) => ({
        ...phase,
        items: (phase.items ?? []).filter((item) => !item.price || productKey(item.price) !== removedProduct),
      }))

      if (remaining.some((phase) => phase.items.length === 0)) {
        return NextResponse.json(
          {
            error: 'Removing this item would leave the future phase empty. If you intend to cancel, use a cancel flow.',
          },
          { status: 400 },
        )
      }

      phases = [currentPhase, ...remaining]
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
