import 'server-only'
import type Stripe from 'stripe'
import { priceIdOf } from '@/lib/stripe'
import { currentAndFuturePhases } from '@/lib/billing/schedule-phases'

type TDiscountRef = {
  coupon: string | Stripe.Coupon | null
  discount: string | Stripe.Discount | null
  promotion_code: string | Stripe.PromotionCode | null
}

type TDiscountParam = { coupon?: string; discount?: string; promotion_code?: string }

const idOf = (ref: string | { id: string } | null): string | undefined => (ref === null ? undefined : typeof ref === 'string' ? ref : ref.id)

const toDiscountParams = (discounts: readonly TDiscountRef[] | null | undefined): TDiscountParam[] =>
  (discounts ?? []).flatMap((ref): TDiscountParam[] => {
    const discount = idOf(ref.discount)
    if (discount) return [{ discount }]
    const promotionCode = idOf(ref.promotion_code)
    if (promotionCode) return [{ promotion_code: promotionCode }]
    const coupon = idOf(ref.coupon)
    return coupon ? [{ coupon }] : []
  })

const toInvoiceSettingsParams = (settings: Stripe.SubscriptionSchedule.Phase.InvoiceSettings | null): Stripe.SubscriptionScheduleUpdateParams.Phase.InvoiceSettings | undefined =>
  settings
    ? {
        account_tax_ids: settings.account_tax_ids?.map((taxId) => (typeof taxId === 'string' ? taxId : taxId.id)),
        custom_fields: settings.custom_fields ?? undefined,
        days_until_due: settings.days_until_due ?? undefined,
        description: settings.description ?? undefined,
        footer: settings.footer ?? undefined,
        issuer: settings.issuer ? { type: settings.issuer.type, account: settings.issuer.account ? idOf(settings.issuer.account) : undefined } : undefined,
      }
    : undefined

export const toPhaseParams = (phase: Stripe.SubscriptionSchedule.Phase): Stripe.SubscriptionScheduleUpdateParams.Phase => ({
  start_date: phase.start_date,
  end_date: phase.end_date,
  currency: phase.currency,
  proration_behavior: phase.proration_behavior ?? 'create_prorations',
  billing_cycle_anchor: phase.billing_cycle_anchor ?? undefined,
  collection_method: phase.collection_method ?? undefined,
  default_payment_method: idOf(phase.default_payment_method),
  invoice_settings: toInvoiceSettingsParams(phase.invoice_settings),
  metadata: phase.metadata ?? undefined,
  discounts: toDiscountParams(phase.discounts),
  trial: phase.trial,
  trial_end: phase.trial_end ?? undefined,
  add_invoice_items: (phase.add_invoice_items ?? []).map((item) => ({
    price: priceIdOf(item.price),
    quantity: item.quantity ?? undefined,
    discountable: item.discountable ?? undefined,
    discounts: toDiscountParams(item.discounts),
    metadata: item.metadata ?? undefined,
    period: item.period,
    tax_rates: item.tax_rates?.map((rate) => rate.id),
  })),
  items: phase.items.map((item) => ({
    price: priceIdOf(item.price),
    quantity: item.quantity,
    discounts: toDiscountParams(item.discounts),
    metadata: item.metadata ?? undefined,
    tax_rates: item.tax_rates?.map((rate) => rate.id),
  })),
})

export const editablePhases = (schedule: Stripe.SubscriptionSchedule): Stripe.SubscriptionSchedule.Phase[] => currentAndFuturePhases(schedule)

export const phaseParamPriceIds = (phase: Stripe.SubscriptionScheduleUpdateParams.Phase): string[] => (phase.items ?? []).flatMap((item) => (item.price ? [item.price] : []))

const followingPhase = (phase: Stripe.SubscriptionScheduleUpdateParams.Phase): Stripe.SubscriptionScheduleUpdateParams.Phase => ({
  ...phase,
  start_date: phase.end_date,
  end_date: undefined,
  trial: undefined,
  trial_end: undefined,
  billing_cycle_anchor: undefined,
  proration_behavior: 'create_prorations',
  add_invoice_items: [],
})

export const upcomingPhases = (
  currentPhase: Stripe.SubscriptionScheduleUpdateParams.Phase,
  futurePhases: Stripe.SubscriptionScheduleUpdateParams.Phase[],
): Stripe.SubscriptionScheduleUpdateParams.Phase[] => (futurePhases.length > 0 ? futurePhases : [followingPhase(currentPhase)])
