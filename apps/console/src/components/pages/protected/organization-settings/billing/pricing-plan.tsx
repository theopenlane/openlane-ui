'use client'
import React, { useCallback, useEffect, useMemo } from 'react'

import { useOrganization } from '@/hooks/useOrganization'
import { useGetOrganizationBilling } from '@/lib/graphql-hooks/organization'
import {
  findManageableSchedule,
  useOpenlaneProductsQuery,
  usePaymentMethodsQuery,
  useSchedulesQuery,
  useSubscriptionQuery,
  useUpdateScheduleMutation,
  useUpcomingInvoiceQuery,
} from '@/lib/query-hooks/stripe'
import { type Addon, type BillingInterval, type Module, type SubscriptionItem } from '@/types/stripe'
import { isBillingInterval, pendingIntervalSwitch } from '@/lib/billing/interval-switch'
import { currentAndNextPhase } from '@/lib/billing/schedule-phases'
import { billsByInvoiceThroughout } from '@/lib/billing/payment-methods'
import { FULL_CATALOG, isBaseModule, isProductActive, productKeyOfPrice } from '@/lib/billing/product-catalog'
import { ProductCard } from './product-card'
import { useNotification } from '@/hooks/useNotification'
import { useSearchParams } from 'next/navigation'
import BillingSummary from './billing-summary'
import BillingSettings from './billing-settings'
import SideNavigation from './side-navigation'
import BillingPageSkeleton, { ProductCardSkeleton } from './skeleton/billing-page-skeleton'

const PricingPlan = () => {
  const { currentOrgId } = useOrganization()
  const { data: billingData } = useGetOrganizationBilling(currentOrgId)
  const { errorNotification, successNotification } = useNotification()
  const searchParams = useSearchParams()

  const stripeCustomerId = billingData?.organization.stripeCustomerID

  const { data: openlaneProducts, isLoading: productsLoading } = useOpenlaneProductsQuery(FULL_CATALOG)
  const { data: schedules = [], isLoading: schedulesLoading } = useSchedulesQuery(stripeCustomerId)
  const { mutateAsync: updateSchedule, isPending: updating } = useUpdateScheduleMutation()

  const scheduleSubscription = schedules[0]?.subscription ?? null

  const releasedSubscriptionId = schedules[0]?.released_subscription ?? null
  const { data: directSubscription, isLoading: subscriptionLoading } = useSubscriptionQuery(!schedulesLoading && !scheduleSubscription ? stripeCustomerId : null, releasedSubscriptionId)

  const subscription = scheduleSubscription ?? directSubscription ?? null

  const scheduleId = schedules[0]?.id
  const subscriptionId = subscription?.id
  const { isLoading: invoiceLoading } = useUpcomingInvoiceQuery({
    customerId: stripeCustomerId,
    scheduleId,
    subscriptionId,
  })

  const { data: paymentData } = usePaymentMethodsQuery(stripeCustomerId)

  const pageLoading = productsLoading || schedulesLoading || subscriptionLoading || invoiceLoading

  const activePriceIds = useMemo(() => {
    const items: SubscriptionItem[] = subscription?.items?.data || []
    return new Set(items.flatMap((item) => (item.price?.id ? [item.price.id] : [])))
  }, [subscription])

  const currentInterval = useMemo((): BillingInterval | null => {
    const { interval, interval_count = 1 } = subscription?.items?.data?.[0]?.price?.recurring ?? {}

    if (interval === 'month' && interval_count === 3) return 'quarter'
    if (interval_count !== 1) return null

    return interval && isBillingInterval(interval) ? interval : null
  }, [subscription])

  const { current: currentPhase, next: nextPhase } = currentAndNextPhase(schedules[0])
  const nextOrCurrentPhase = nextPhase ?? currentPhase ?? null

  const pendingSwitch = useMemo(() => (openlaneProducts ? pendingIntervalSwitch(openlaneProducts, findManageableSchedule(schedules)) : null), [openlaneProducts, schedules])

  const productKey = useCallback((priceId: string) => (openlaneProducts && productKeyOfPrice(openlaneProducts, priceId)) || priceId, [openlaneProducts])

  const nextPhaseProductKeys = useMemo(
    () => new Set((nextOrCurrentPhase ? nextOrCurrentPhase.items.map((i) => i.price) : Array.from(activePriceIds)).map(productKey)),
    [nextOrCurrentPhase, activePriceIds, productKey],
  )

  const endingPriceIds = useMemo(() => {
    if (!currentPhase || !nextPhase) return new Set<string>()
    const nextKeys = new Set(nextPhase.items.map((i) => productKey(i.price)))
    return new Set(currentPhase.items.map((i) => i.price).filter((id) => !nextKeys.has(productKey(id))))
  }, [currentPhase, nextPhase, productKey])

  const nextPhaseStart = useMemo(() => {
    // Prefer current period end from the subscription — it's always the actual next charge date
    const periodEnd = subscription?.items?.data?.[0]?.current_period_end
    if (periodEnd) return new Date(periodEnd * 1000)
    // Fall back to next phase start for cases where subscription isn't loaded yet
    const phaseStart = nextPhase?.start_date
    return phaseStart ? new Date(phaseStart * 1000) : null
  }, [subscription, nextPhase])

  const isSubscriptionCanceled = schedules[0]?.end_behavior === 'cancel'

  const isListed = (product: Module | Addon) => product.audience === 'public' || isProductActive(product, currentInterval, activePriceIds)

  const modulesWithoutBase = useMemo(() => Object.values(openlaneProducts?.modules || {}).filter((m) => !isBaseModule(m)), [openlaneProducts])

  const nextPhaseModulesNumber = useMemo(() => modulesWithoutBase.filter((m) => nextPhaseProductKeys.has(m.lookup_key)).length, [modulesWithoutBase, nextPhaseProductKeys])

  const addons = Object.values(openlaneProducts?.addons || {}).filter(isListed)

  const handleSubscribe = async (priceId: string) => {
    if (!paymentData?.hasPaymentMethod && !billsByInvoiceThroughout(schedules[0], subscription)) {
      errorNotification({
        title: 'Payment method required',
        description: 'Please add a payment method before subscribing.',
      })
      return
    }

    try {
      await updateSchedule({
        scheduleId: schedules[0].id,
        priceId,
        action: 'subscribe',
      })
      successNotification({
        title: 'Subscribed successfully',
        description: 'Your subscription has been updated.',
      })
    } catch (err) {
      const error = err instanceof Error ? err.message : 'Unable to subscribe to this plan.'
      errorNotification({
        title: 'Subscription failed',
        description: error,
      })
    }
  }

  const handleUnsubscribe = async (priceId: string) => {
    try {
      await updateSchedule({
        scheduleId: schedules[0].id,
        priceId,
        action: 'unsubscribe',
      })
      successNotification({
        title: 'Unsubscribed successfully',
        description: 'Your subscription has been updated.',
      })
    } catch (err) {
      const error = err instanceof Error ? err.message : 'Unable to unsubscribe from this plan.'
      errorNotification({
        title: 'Unsubscribe failed',
        description: error,
      })
    }
  }

  const paymentUpdate = searchParams.get('paymentUpdate')

  useEffect(() => {
    if (paymentUpdate === 'success') {
      successNotification({
        title: 'Payment method updated',
        description: 'Your payment method was successfully added.',
      })
    }
  }, [paymentUpdate, successNotification])

  if (pageLoading) {
    return <BillingPageSkeleton />
  }

  return (
    <div className="flex relative">
      <SideNavigation />

      <div className="max-w-[1000px] ml-14">
        <BillingSummary
          catalog={openlaneProducts}
          subscriptionId={subscriptionId}
          activePriceIds={activePriceIds}
          stripeCustomerId={stripeCustomerId}
          nextPhaseStart={nextPhaseStart}
          currentInterval={currentInterval}
          pendingSwitch={pendingSwitch}
          stripeStatus={subscription?.status ?? null}
        />
        <>
          {!!schedules[0] && (
            <div>
              {/* Available Modules */}
              <h3 id="modules" className="mt-8 text-2xl">
                Modules
              </h3>
              {productsLoading ? (
                <div className="flex flex-col mt-4 w-full">
                  <ProductCardSkeleton />
                  <ProductCardSkeleton />
                </div>
              ) : (
                <div className="flex flex-col mt-4 w-full">
                  {modulesWithoutBase.filter(isListed).map((p) => (
                    <ProductCard
                      key={p.product_id}
                      product={p}
                      currentInterval={currentInterval}
                      activePriceIds={activePriceIds}
                      endingPriceIds={endingPriceIds}
                      nextPhaseStart={nextPhaseStart}
                      updating={updating}
                      onSubscribe={handleSubscribe}
                      onUnsubscribe={handleUnsubscribe}
                      isOnlyActiveModule={nextPhaseModulesNumber === 1}
                      isSubscriptionCanceled={isSubscriptionCanceled}
                    />
                  ))}
                </div>
              )}
              {/* Available Add-ons */}
              <h3 id="addons" className="mt-8 text-2xl">
                Add-ons
              </h3>
              {productsLoading ? (
                <div className="flex flex-col mt-4 w-full">
                  <ProductCardSkeleton />
                </div>
              ) : (
                <div className="flex flex-col mt-4 w-full">
                  {addons.map((p) => (
                    <ProductCard
                      key={p.product_id}
                      product={p}
                      currentInterval={currentInterval}
                      activePriceIds={activePriceIds}
                      endingPriceIds={endingPriceIds}
                      nextPhaseStart={nextPhaseStart}
                      updating={updating}
                      onSubscribe={handleSubscribe}
                      onUnsubscribe={handleUnsubscribe}
                      isSubscriptionCanceled={isSubscriptionCanceled}
                    />
                  ))}
                </div>
              )}
            </div>
          )}
        </>
        <BillingSettings subscription={subscription} />
      </div>
    </div>
  )
}

export default PricingPlan
