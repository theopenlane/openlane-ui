import { type BillingInterval, type OpenlaneProductsResponse } from '@/types/stripe'
import { formatList } from '@/utils/strings'
import { isOneOf } from '@/utils/type-guards'
import { catalogProducts } from './product-catalog'
import { currentAndNextPhase, phasesToSwitch, type TScheduleWithPhases } from './schedule-phases'

type TIntervalSwap = { from: string; to: string }

type TIntervalSwitchPlan = {
  swaps: TIntervalSwap[]
  unswitchableProducts: string[]
  unknownPriceIds: string[]
}

type TPhaseWindow = { start_date: number }

type TPhaseWithPrices = TPhaseWindow & { items: { price: string }[] }

const INTERVAL_ADJECTIVE: Record<BillingInterval, string> = { month: 'monthly', year: 'annual' }

const INTERVAL_ADVERB: Record<BillingInterval, string> = { month: 'monthly', year: 'annually' }

export const BILLING_INTERVALS = ['month', 'year'] as const satisfies readonly BillingInterval[]

export const isBillingInterval = isOneOf(BILLING_INTERVALS)

export const oppositeInterval = (interval: BillingInterval): BillingInterval => (interval === 'month' ? 'year' : 'month')

export const intervalAdjective = (interval: BillingInterval): string => INTERVAL_ADJECTIVE[interval]

export const switchingPriceIds = (schedule: TScheduleWithPhases<TPhaseWithPrices>): string[] => phasesToSwitch(schedule).flatMap((phase) => phase.items.map((item) => item.price))

export const planIntervalSwitch = (catalog: OpenlaneProductsResponse, priceIds: Iterable<string>, target: BillingInterval): TIntervalSwitchPlan => {
  const products = catalogProducts(catalog)
  const swaps: TIntervalSwap[] = []
  const unknownPriceIds: string[] = []
  const unswitchable = new Set<string>()

  for (const priceId of new Set(priceIds)) {
    const owners = products.flatMap((product) => {
      const own = product.billing.prices.find((price) => price.price_id === priceId)
      return own ? [{ product, own, to: product.billing.prices.find((price) => price.interval === target)?.price_id }] : []
    })

    if (owners.length === 0) {
      unknownPriceIds.push(priceId)
      continue
    }

    if (owners.every(({ own }) => own.interval === target)) continue

    const targets = new Set(owners.map(({ to }) => to))
    const [to] = targets

    if (targets.size === 1 && to) {
      swaps.push({ from: priceId, to })
    } else {
      owners.forEach(({ product }) => unswitchable.add(product.display_name))
    }
  }

  return { swaps, unswitchableProducts: [...unswitchable], unknownPriceIds }
}

type TSwitchableSchedule = {
  status: string
  end_behavior: string
  current_phase: TPhaseWindow | null
}

export const SWITCH_UNAVAILABLE_REASON = "This subscription's billing interval can't be changed here. Contact support to change it."

export const SWITCH_CANCELED_REASON = 'Renew your subscription to change its billing interval.'

export const scheduleSwitchBlockedReason = (schedule: TSwitchableSchedule | null | undefined): string | null => {
  if (!schedule || schedule.status !== 'active' || !schedule.current_phase) return SWITCH_UNAVAILABLE_REASON
  if (schedule.end_behavior === 'cancel') return SWITCH_CANCELED_REASON
  return null
}

export const intervalSwitchBlockedReason = ({ swaps, unswitchableProducts, unknownPriceIds }: TIntervalSwitchPlan, target: BillingInterval): string | null => {
  const adjective = intervalAdjective(target)
  const consequence = `so your subscription can't switch to ${adjective} billing. Contact support to change your billing interval.`

  if (unswitchableProducts.length > 0) {
    return `${formatList(unswitchableProducts)} can't be billed ${INTERVAL_ADVERB[target]}, ${consequence}`
  }

  if (unknownPriceIds.length > 0) {
    return `Your subscription has items that are not in the product catalog, ${consequence}`
  }

  if (swaps.length === 0) {
    return `Nothing on your subscription can switch to ${adjective} billing.`
  }

  return null
}

export const NO_COUNTERPART_PRICE_ERROR = "This product isn't available on your upcoming billing interval. Keep your current interval to add it, or contact support."

export const counterpartPrice = (catalog: OpenlaneProductsResponse, priceId: string, interval: BillingInterval): string | null => {
  const { swaps, unswitchableProducts, unknownPriceIds } = planIntervalSwitch(catalog, [priceId], interval)
  if (unswitchableProducts.length > 0 || unknownPriceIds.length > 0) return null
  return swaps[0]?.to ?? priceId
}

export const pricesInterval = (catalog: OpenlaneProductsResponse, priceIds: readonly string[]): BillingInterval | null => {
  const wanted = new Set(priceIds)
  const price = catalogProducts(catalog)
    .flatMap((product) => product.billing.prices)
    .find((candidate) => !!candidate.price_id && wanted.has(candidate.price_id))
  return price?.interval ?? null
}

export type TPendingIntervalSwitch = { interval: BillingInterval; startsAt: number }

export const pendingIntervalSwitch = (catalog: OpenlaneProductsResponse, schedule: TScheduleWithPhases<TPhaseWithPrices> | null | undefined): TPendingIntervalSwitch | null => {
  const { current, next } = currentAndNextPhase(schedule)
  if (!current || !next) return null
  const currentInterval = pricesInterval(
    catalog,
    current.items.map((item) => item.price),
  )
  const nextInterval = pricesInterval(
    catalog,
    next.items.map((item) => item.price),
  )
  return currentInterval && nextInterval && currentInterval !== nextInterval ? { interval: nextInterval, startsAt: next.start_date } : null
}
