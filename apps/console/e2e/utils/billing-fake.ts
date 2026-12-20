import type { Page, Route } from '@playwright/test'

import type {
  Invoice,
  InvoicesResponse,
  PaymentMethodsResponse,
  ScheduleDefaultSettings,
  SchedulePhase,
  SchedulePhaseItem,
  StripeCard,
  StripePaymentMethod,
  StripeUsBankAccountPaymentMethod,
  Subscription,
  SubscriptionItem,
  SubscriptionSchedule,
  UpcomingInvoiceResponse,
} from '@/types/stripe'

import type { GetOrganizationBillingQuery } from '@repo/codegen/src/schema'

import { currentAndFuturePhases } from '@/lib/billing/schedule-phases'

import { NO_COUNTERPART_PRICE_ERROR } from '@/lib/billing/interval-switch'
import { priceInterval, switchedPrice, type BillingCatalog, type BillingInterval } from './billing-catalog'

const PERIOD_SECONDS = 14 * 24 * 60 * 60 // 14 days
const UNIT_AMOUNT = 45_000

export const FAKE_SCHEDULE_ID = 'sub_sched_e2e_fake'

type FakeCard = Pick<StripeCard, 'brand' | 'last4' | 'exp_month' | 'exp_year'>

type FakeBankAccount = StripeUsBankAccountPaymentMethod['us_bank_account']

type CollectionMethod = ScheduleDefaultSettings['collection_method']

type FakeSubscriptionItem = Pick<SubscriptionItem, 'current_period_end'> & {
  price: { id: string; unit_amount: number; recurring: { interval: BillingInterval } }
}

type FakeSubscription = Pick<Subscription, 'id' | 'status' | 'collection_method' | 'days_until_due'> & { items: { data: FakeSubscriptionItem[] } }

type FakePhase = Pick<SchedulePhase, 'start_date' | 'end_date' | 'trial' | 'trial_end'> &
  Partial<Pick<SchedulePhase, 'collection_method'>> & { items: Array<Pick<SchedulePhaseItem, 'price' | 'quantity'>> }

type FakeSchedule = Pick<SubscriptionSchedule, 'id' | 'status' | 'end_behavior' | 'current_phase' | 'released_subscription'> & {
  default_settings: Pick<ScheduleDefaultSettings, 'collection_method'>
  phases: FakePhase[]
  subscription: FakeSubscription | null
}

type ScheduleAction = 'cancel' | 'renew' | 'update' | 'switch'

type Endpoint = `schedules/${ScheduleAction}` | 'create-portal-session' | 'invoices'

export interface BillingScenario {
  catalog: BillingCatalog
  priceIds: string[]
  interval?: BillingInterval
  status?: Subscription['status']
  schedule?: Partial<Pick<SubscriptionSchedule, 'status' | 'end_behavior' | 'current_phase' | 'released_subscription'>> | null
  trial?: boolean
  trialEnded?: boolean
  nextPhasePriceIds?: string[]
  card?: FakeCard | null
  bankAccount?: FakeBankAccount | null
  invoiceDays?: number
  nextPhaseCollection?: CollectionMethod
  invoices?: Invoice[]
  upcoming?: UpcomingInvoiceResponse | null
  portalUrl?: string
  failures?: Partial<Record<Endpoint, string>>
}

export interface BillingFake {
  periodEnd: Date
  unexpectedRequests: string[]
}

export const VISA: FakeCard = { brand: 'visa', last4: '4242', exp_month: 4, exp_year: 2034 }

export const TEST_BANK_ACCOUNT: FakeBankAccount = { bank_name: 'STRIPE TEST BANK', last4: '6789', account_type: 'checking' }

export const fakeInvoice = (id: string, overrides: Partial<Invoice> = {}): Invoice => ({
  id,
  number: `E2E-${id}`,
  status: 'paid',
  amount_paid: UNIT_AMOUNT,
  amount_due: UNIT_AMOUNT,
  hosted_invoice_url: null,
  invoice_pdf: `https://pay.stripe.com/invoice/${id}/pdf`,
  created: Math.floor(Date.now() / 1000),
  due_date: null,
  ...overrides,
})

const isBillingQuery = (route: Route): boolean => (route.request().postData() ?? '').includes('query GetOrganizationBilling(')

export const installBillingFake = async (page: Page, scenario: BillingScenario): Promise<BillingFake> => {
  const { priceIds, interval = 'month', status = 'active', trial = false, trialEnded = false, card = VISA, bankAccount = null, invoiceDays, failures = {} } = scenario
  const collectionMethod: CollectionMethod = invoiceDays ? 'send_invoice' : 'charge_automatically'
  const now = Math.floor(Date.now() / 1000)
  const periodEnd = now + PERIOD_SECONDS
  const fake: BillingFake = { periodEnd: new Date(periodEnd * 1000), unexpectedRequests: [] }

  const subscriptionItem = (id: string, itemInterval: BillingInterval): FakeSubscriptionItem => ({
    current_period_end: periodEnd,
    price: { id, unit_amount: UNIT_AMOUNT, recurring: { interval: itemInterval } },
  })

  const subscription: FakeSubscription = {
    id: 'sub_e2e_fake',
    status,
    collection_method: collectionMethod,
    days_until_due: invoiceDays ?? null,
    items: { data: priceIds.map((id) => subscriptionItem(id, interval)) },
  }

  const schedule: FakeSchedule = {
    id: FAKE_SCHEDULE_ID,
    status: 'active',
    end_behavior: 'release',
    current_phase: { start_date: now, end_date: periodEnd },
    released_subscription: null,
    default_settings: { collection_method: collectionMethod },
    phases: [
      ...(trialEnded ? [{ start_date: now - PERIOD_SECONDS, end_date: now, trial: true, trial_end: now, items: priceIds.map((price) => ({ price, quantity: 1 })) }] : []),
      { start_date: now, end_date: periodEnd, trial, trial_end: trial ? periodEnd : null, items: priceIds.map((price) => ({ price, quantity: 1 })) },
      ...(scenario.nextPhasePriceIds
        ? [
            {
              start_date: periodEnd,
              end_date: periodEnd + PERIOD_SECONDS,
              trial: false,
              trial_end: null,
              collection_method: scenario.nextPhaseCollection ?? null,
              items: scenario.nextPhasePriceIds.map((price) => ({ price, quantity: 1 })),
            },
          ]
        : []),
    ],
    subscription,
    ...scenario.schedule,
  }

  const paymentMethod: StripePaymentMethod | null = card
    ? { id: 'pm_e2e_fake', type: 'card', card }
    : bankAccount
      ? { id: 'pm_e2e_fake_bank', type: 'us_bank_account', us_bank_account: bankAccount }
      : null
  const paymentMethods: PaymentMethodsResponse = {
    hasPaymentMethod: !!paymentMethod,
    defaultPaymentMethod: paymentMethod,
    paymentMethods: paymentMethod ? [paymentMethod] : [],
  }

  const dropEndedPhases = (): void => {
    if (schedule.current_phase) schedule.phases = currentAndFuturePhases(schedule)
  }

  const phaseInterval = (phase: FakePhase): BillingInterval | undefined => phase.items.map((item) => priceInterval(scenario.catalog, item.price)).find((found): found is BillingInterval => !!found)

  const phasePriceFor = (price: string, phase: FakePhase): string | null => {
    const target = phaseInterval(phase)
    if (!target) return price
    const counterpart = switchedPrice(scenario.catalog, price, target)
    return priceInterval(scenario.catalog, counterpart) === target ? counterpart : null
  }

  const subscribe = (price: string): string | null => {
    const phases = currentAndFuturePhases(schedule)
    const phasePrices = phases.map((phase) => phasePriceFor(price, phase))
    if (phasePrices.some((phasePrice) => !phasePrice)) return NO_COUNTERPART_PRICE_ERROR
    phases.forEach((phase, index) => {
      const phasePrice = phasePrices[index]
      if (phasePrice && !phase.items.some((item) => item.price === phasePrice)) phase.items.push({ price: phasePrice, quantity: 1 })
    })
    if (!subscription.items.data.some((item) => item.price.id === price)) subscription.items.data.push(subscriptionItem(price, interval))
    return null
  }

  const unsubscribe = (price: string): void => {
    const [current, ...future] = currentAndFuturePhases(schedule)
    const productPrices = new Set([price, switchedPrice(scenario.catalog, price, 'month'), switchedPrice(scenario.catalog, price, 'year')])
    const upcoming = future.length > 0 ? future : [{ start_date: periodEnd, end_date: periodEnd + PERIOD_SECONDS, items: current.items }]
    schedule.phases = [current, ...upcoming.map((phase) => ({ ...phase, items: phase.items.filter((item) => !productPrices.has(item.price)) }))]
  }

  const actions: Record<ScheduleAction, (route: Route) => string | null | void> = {
    cancel: () => {
      schedule.end_behavior = 'cancel'
    },
    renew: () => {
      schedule.end_behavior = 'release'
    },
    update: (route) => {
      const { priceId, action } = route.request().postDataJSON() as { priceId: string; action: 'subscribe' | 'unsubscribe' }
      return action === 'subscribe' ? subscribe(priceId) : unsubscribe(priceId)
    },
    switch: (route) => {
      const { interval: target } = route.request().postDataJSON() as { interval: BillingInterval }
      const [current, ...future] = currentAndFuturePhases(schedule)
      const switched = (items: FakePhase['items']) => items.map((item) => ({ ...item, price: switchedPrice(scenario.catalog, item.price, target) }))
      if (future.length > 0) {
        for (const phase of future) phase.items = switched(phase.items)
      } else if (current) {
        schedule.phases = [...schedule.phases, { start_date: current.end_date, end_date: current.end_date + PERIOD_SECONDS, trial: false, trial_end: null, items: switched(current.items) }]
      }
    },
  }

  const invoicesFor = (route: Route): InvoicesResponse => {
    const { status: wanted, limit } = route.request().postDataJSON() as { status?: Invoice['status']; limit: number }
    return { invoices: (scenario.invoices ?? []).filter((invoice) => !wanted || invoice.status === wanted).slice(0, limit) }
  }

  const respond = (route: Route, endpoint: Endpoint, payload: () => object): Promise<void> => {
    const error = failures[endpoint]
    return error ? route.fulfill({ status: 500, json: { error } }) : route.fulfill({ json: payload() })
  }

  await page.route('**/query', async (route) => {
    if (!isBillingQuery(route)) {
      await route.fallback()
      return
    }
    const data: GetOrganizationBillingQuery = {
      organization: {
        personalOrg: false,
        stripeCustomerID: 'cus_e2e_fake',
        orgSubscriptions: [{ active: true, expiresAt: null, stripeSubscriptionStatus: status, trialExpiresAt: trial ? fake.periodEnd.toISOString() : null }],
      },
    }
    await route.fulfill({ json: { data } })
  })

  await page.route('**/api/stripe/**', async (route) => {
    fake.unexpectedRequests.push(`${route.request().method()} ${new URL(route.request().url()).pathname}`)
    await route.abort()
  })

  await page.route('**/api/stripe/schedules', (route) => route.fulfill({ json: scenario.schedule === null ? [] : [schedule] }))
  await page.route(/\/api\/stripe\/subscription\?/, (route) => route.fulfill({ json: subscription }))
  await page.route('**/api/stripe/payment-methods', (route) => route.fulfill({ json: paymentMethods }))
  await page.route(/\/api\/stripe\/upcoming-invoice\?/, (route) => route.fulfill({ json: scenario.upcoming ?? null }))
  await page.route('**/api/stripe/invoices', (route) => respond(route, 'invoices', () => invoicesFor(route)))
  await page.route('**/api/stripe/create-portal-session', (route) => respond(route, 'create-portal-session', () => ({ url: scenario.portalUrl })))

  for (const action of Object.keys(actions) as ScheduleAction[]) {
    await page.route(`**/api/stripe/schedules/${action}`, (route) => {
      if (failures[`schedules/${action}`]) return respond(route, `schedules/${action}`, () => schedule)
      const conflict = actions[action](route)
      if (conflict) return route.fulfill({ status: 409, json: { error: conflict } })
      dropEndedPhases()
      return route.fulfill({ json: schedule })
    })
  }

  return fake
}
