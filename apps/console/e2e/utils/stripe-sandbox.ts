import Stripe from 'stripe'

import { gqlData, type ApiSession } from './api'
import { API_BASE } from './constants'

export const STRIPE_SANDBOX_KEY_ENV = 'E2E_STRIPE_SECRET_KEY'

const TEST_MODE_KEY = /^(sk|rk)_test_/
const LOOPBACK_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]'])

export const stripeSandboxFromEnv = (): Stripe | null => {
  const key = process.env[STRIPE_SANDBOX_KEY_ENV]
  if (!key) return null
  if (!LOOPBACK_HOSTS.has(new URL(API_BASE).hostname)) throw new Error(`the Stripe sandbox specs only run against a local core, not ${API_BASE}`)
  if (!TEST_MODE_KEY.test(key)) throw new Error(`${STRIPE_SANDBOX_KEY_ENV} must be a Stripe test-mode key (sk_test_… or rk_test_…)`)
  return new Stripe(key, { maxNetworkRetries: 2 })
}

export const stripeCustomerOf = async (sess: ApiSession, organizationId: string): Promise<string | null> => {
  const { organization } = await gqlData<{ organization: { stripeCustomerID: string | null } }>(sess, 'stripeCustomerID', `query($id: ID!){ organization(id: $id){ stripeCustomerID } }`, {
    id: organizationId,
  })
  return organization.stripeCustomerID
}

export const touchBillingSettings = async (sess: ApiSession, organizationId: string, billingEmail: string): Promise<void> => {
  const { organization } = await gqlData<{ organization: { setting: { id: string } } }>(sess, 'organization setting', `query($id: ID!){ organization(id: $id){ setting { id } } }`, {
    id: organizationId,
  })
  await gqlData(sess, 'updateOrganizationSetting', `mutation($id: ID!, $input: UpdateOrganizationSettingInput!){ updateOrganizationSetting(id: $id, input: $input){ organizationSetting { id } } }`, {
    id: organization.setting.id,
    input: { billingEmail },
  })
}

export const attachTestCard = async (stripe: Stripe, customerId: string): Promise<void> => {
  const paymentMethod = await stripe.paymentMethods.attach('pm_card_visa', { customer: customerId })
  await stripe.customers.update(customerId, { invoice_settings: { default_payment_method: paymentMethod.id } })
}

export const findActiveSchedule = async (stripe: Stripe, customerId: string): Promise<Stripe.SubscriptionSchedule | null> => {
  const { data } = await stripe.subscriptionSchedules.list({ customer: customerId, limit: 10 })
  return data.find((schedule) => schedule.status === 'active') ?? null
}

export const phasePriceIds = (schedule: Stripe.SubscriptionSchedule): string[][] => schedule.phases.map((phase) => phase.items.map(({ price }) => (typeof price === 'string' ? price : price.id)))

export const createTrialCustomer = async (stripe: Stripe, name: string, price: string, track: (customerId: string) => void): Promise<Stripe.SubscriptionSchedule> => {
  const customer = await stripe.customers.create({ name, metadata: { source: 'openlane-console-e2e' } })
  track(customer.id)
  const subscription = await stripe.subscriptions.create({
    customer: customer.id,
    items: [{ price }],
    trial_period_days: 30,
    trial_settings: { end_behavior: { missing_payment_method: 'cancel' } },
  })
  return stripe.subscriptionSchedules.create({ from_subscription: subscription.id })
}

export const deleteCustomers = async (stripe: Stripe, customerIds: Iterable<string>): Promise<void> => {
  const failures: string[] = []
  for (const id of customerIds) {
    try {
      await stripe.customers.del(id)
    } catch (err) {
      const alreadyGone = err instanceof Stripe.errors.StripeInvalidRequestError && err.code === 'resource_missing'
      if (!alreadyGone) failures.push(`${id}: ${err instanceof Error ? err.message : String(err)}`)
    }
  }
  if (failures.length > 0) throw new Error(`failed to delete Stripe sandbox customers:\n${failures.join('\n')}`)
}

const CLOCK_POLL_INTERVAL_MS = 2_000 // 2s
const CLOCK_READY_TIMEOUT_MS = 3 * 60 * 1000 // 3min
const CUSTOMER_SEARCH_TIMEOUT_MS = 5 * 60 * 1000 // 5min

const TEST_CLOCK_NAME_PREFIX = 'openlane-console-e2e'

export const FAILING_CARD = 'pm_card_chargeCustomerFail'
export const WORKING_CARD = 'pm_card_visa'

export interface ClockCustomer {
  clockId: string
  customerId: string
  subscriptionId: string
  scheduleId: string
}

export interface CoreCustomerTemplate {
  name: string
  email: string | undefined
  metadata: Stripe.Metadata
  items: Array<{ price: string; quantity?: number }>
  trialEnd: number
  subscriptionMetadata: Stripe.Metadata
}

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

const priceIdOf = (price: string | Stripe.Price | Stripe.DeletedPrice): string => (typeof price === 'string' ? price : price.id)

const waitForClock = async (stripe: Stripe, clockId: string): Promise<Stripe.TestHelpers.TestClock> => {
  const deadline = Date.now() + CLOCK_READY_TIMEOUT_MS
  while (Date.now() < deadline) {
    const clock = await stripe.testHelpers.testClocks.retrieve(clockId)
    if (clock.status === 'ready') return clock
    if (clock.status === 'internal_failure') throw new Error(`test clock ${clockId} failed to advance`)
    await pause(CLOCK_POLL_INTERVAL_MS)
  }
  throw new Error(`test clock ${clockId} did not finish advancing`)
}

export const advanceClock = async (stripe: Stripe, clockId: string, frozenTime: number): Promise<Stripe.TestHelpers.TestClock> => {
  await stripe.testHelpers.testClocks.advance(clockId, { frozen_time: frozenTime })
  return waitForClock(stripe, clockId)
}

const retiredName = (customerId: string): string => `${TEST_CLOCK_NAME_PREFIX} retired ${customerId}`

const retireOthersNamed = async (stripe: Stripe, name: string, keepCustomerId: string): Promise<string[]> => {
  const retired = new Set<string>()
  let lastSeen: string[] = []
  const deadline = Date.now() + CUSTOMER_SEARCH_TIMEOUT_MS
  while (Date.now() < deadline) {
    const { data } = await stripe.customers.search({ query: `name:'${name}'` })
    lastSeen = data.map(({ id }) => id)
    const others = data.filter(({ id }) => id !== keepCustomerId && !retired.has(id))
    for (const other of others) {
      await stripe.customers.update(other.id, { name: retiredName(other.id) })
      retired.add(other.id)
    }
    if (data.length === 1 && data[0].id === keepCustomerId) return [...retired]
    await pause(CLOCK_POLL_INTERVAL_MS)
  }
  throw new Error(`Stripe search did not settle on ${keepCustomerId} as the only customer named ${name}; last saw [${lastSeen.join(', ')}], retired [${[...retired].join(', ')}]`)
}

export const coreCustomerTemplate = async (stripe: Stripe, coreCustomerId: string): Promise<CoreCustomerTemplate> => {
  const coreCustomer = await stripe.customers.retrieve(coreCustomerId)
  if (coreCustomer.deleted || !coreCustomer.name) throw new Error(`${coreCustomerId} is not a named core customer`)
  const { data: coreSubscriptions } = await stripe.subscriptions.list({ customer: coreCustomerId, status: 'all', limit: 1 })
  const coreSubscription = coreSubscriptions[0]
  if (!coreSubscription?.trial_end) throw new Error(`core gave ${coreCustomerId} no trialing subscription to copy`)

  return {
    name: coreCustomer.name,
    email: coreCustomer.email ?? undefined,
    metadata: coreCustomer.metadata,
    items: coreSubscription.items.data.map((item) => ({ price: priceIdOf(item.price), quantity: item.quantity })),
    trialEnd: coreSubscription.trial_end,
    subscriptionMetadata: coreSubscription.metadata,
  }
}

export interface TrialSubscriptionOptions {
  extraPrices?: string[]
  coupon?: string
}

export interface TrialSubscription {
  subscriptionId: string
  scheduleId: string
  trialEnd: number
}

const TRIAL_SECONDS = 30 * 24 * 60 * 60 // 30 days

export const startTrialSubscription = async (
  stripe: Stripe,
  customer: Pick<ClockCustomer, 'clockId' | 'customerId'>,
  template: CoreCustomerTemplate,
  { extraPrices = [], coupon }: TrialSubscriptionOptions = {},
): Promise<TrialSubscription> => {
  const { frozen_time: now } = await stripe.testHelpers.testClocks.retrieve(customer.clockId)
  const trialEnd = now + TRIAL_SECONDS
  const subscription = await stripe.subscriptions.create({
    customer: customer.customerId,
    items: [...template.items, ...extraPrices.map((price) => ({ price }))],
    discounts: coupon ? [{ coupon }] : undefined,
    trial_end: trialEnd,
    trial_settings: { end_behavior: { missing_payment_method: 'cancel' } },
    payment_behavior: 'default_incomplete',
    payment_settings: { save_default_payment_method: 'on_subscription' },
    collection_method: 'charge_automatically',
    metadata: template.subscriptionMetadata,
  })
  const schedule = await stripe.subscriptionSchedules.create({ from_subscription: subscription.id })
  return { subscriptionId: subscription.id, scheduleId: schedule.id, trialEnd }
}

export const cancelActiveSchedules = async (stripe: Stripe, customerId: string): Promise<void> => {
  const { data: schedules } = await stripe.subscriptionSchedules.list({ customer: customerId, limit: 20 })
  for (const schedule of schedules) {
    if (schedule.status === 'active' || schedule.status === 'not_started') await stripe.subscriptionSchedules.cancel(schedule.id)
  }
  const { data: subscriptions } = await stripe.subscriptions.list({ customer: customerId, limit: 20 })
  for (const subscription of subscriptions) await stripe.subscriptions.cancel(subscription.id)
}

export const createClockCustomer = async (stripe: Stripe, template: CoreCustomerTemplate, paymentMethod: string): Promise<ClockCustomer> => {
  const clock = await stripe.testHelpers.testClocks.create({ frozen_time: Math.floor(Date.now() / 1000), name: `${TEST_CLOCK_NAME_PREFIX} ${template.name}` })
  const customer = await stripe.customers.create({ name: template.name, email: template.email, metadata: template.metadata, test_clock: clock.id })
  await setDefaultCard(stripe, customer.id, paymentMethod)
  const subscription = await startTrialSubscription(stripe, { clockId: clock.id, customerId: customer.id }, template)
  return { clockId: clock.id, customerId: customer.id, subscriptionId: subscription.subscriptionId, scheduleId: subscription.scheduleId }
}

export const retireCustomersNamed = async (stripe: Stripe, name: string, linkedCustomerId: string, nextCustomerId: string): Promise<string[]> => {
  await stripe.customers.update(linkedCustomerId, { name: retiredName(linkedCustomerId) })
  const others = await retireOthersNamed(stripe, name, nextCustomerId)
  return [linkedCustomerId, ...others]
}

export const setDefaultCard = async (stripe: Stripe, customerId: string, paymentMethod: string): Promise<string> => {
  const attached = await stripe.paymentMethods.attach(paymentMethod, { customer: customerId })
  await stripe.customers.update(customerId, { invoice_settings: { default_payment_method: attached.id } })
  return attached.id
}

export const deleteClocks = async (stripe: Stripe, clockIds: Iterable<string>): Promise<void> => {
  const failures: string[] = []
  for (const id of clockIds) {
    try {
      await stripe.testHelpers.testClocks.del(id)
    } catch (err) {
      const alreadyGone = err instanceof Stripe.errors.StripeInvalidRequestError && err.code === 'resource_missing'
      if (!alreadyGone) failures.push(`${id}: ${err instanceof Error ? err.message : String(err)}`)
    }
  }
  if (failures.length > 0) throw new Error(`failed to delete Stripe test clocks:\n${failures.join('\n')}`)
}
