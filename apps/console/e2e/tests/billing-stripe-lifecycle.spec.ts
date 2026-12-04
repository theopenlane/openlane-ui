import { test, expect, type Page } from '@playwright/test'
import type Stripe from 'stripe'

import { FULL_CATALOG } from '@/lib/billing/product-catalog'
import { currentAndFuturePhases, currentAndNextPhase } from '@/lib/billing/schedule-phases'
import type { UpcomingInvoiceResponse } from '@/types/stripe'

import { createSharedOrg, getSelf, gqlData, loginViaApi, setDefaultOrg, type ApiSession } from '../utils/api'
import { fetchBillingCatalog, pickProducts, priceIdFor, switchedPrice, type BillingCatalog, type CatalogProduct } from '../utils/billing-catalog'
import { confirmDialog, intervalButton, openBilling, productAction } from '../utils/billing-page'
import { PASSWORD } from '../utils/constants'
import { loginViaForm } from '../utils/login'
import { registerAndVerify } from '../utils/registerUser'
import {
  FAILING_CARD,
  STRIPE_SANDBOX_KEY_ENV,
  WORKING_CARD,
  advanceClock,
  cancelActiveSchedules,
  coreCustomerTemplate,
  createClockCustomer,
  deleteClocks,
  deleteCustomers,
  retireCustomersNamed,
  startTrialSubscription,
  stripeCustomerOf,
  stripeSandboxFromEnv,
  touchBillingSettings,
  setDefaultCard,
  type ClockCustomer,
  type CoreCustomerTemplate,
  type TrialSubscription,
  type TrialSubscriptionOptions,
} from '../utils/stripe-sandbox'
import { uniqueRef } from '../utils/unique'

const DAY_SECONDS = 24 * 60 * 60 // 1 day
const PROVISIONING_TIMEOUT = 60_000 // 1min
const ADOPTION_TIMEOUT = 90_000 // 90s
const ADOPTION_POLL_INTERVAL_MS = 2_000 // 2s
const ADOPTION_ATTEMPTS = 4
const SETUP_TIMEOUT = 10 * 60 * 1000 // 10min
const SCENARIO_TIMEOUT = 8 * 60 * 1000 // 8min
const COUPON_PERCENT = 20

type TPostTrial = TrialSubscriptionOptions & { paid: boolean }

const personalOrgIds = async (sess: ApiSession): Promise<string[]> => {
  const { self } = await gqlData<{ self: { organizations: { edges: Array<{ node: { id: string; personalOrg: boolean } }> } } }>(
    sess,
    'personal organizations',
    `{ self { organizations(first: 50) { edges { node { id personalOrg } } } } }`,
  )
  return self.organizations.edges.map(({ node }) => node).flatMap(({ id, personalOrg }) => (personalOrg ? [id] : []))
}

test.describe('billing — real Stripe lifecycle after the trial', () => {
  test.describe.configure({ mode: 'serial', retries: 0 })
  test.skip(!process.env[STRIPE_SANDBOX_KEY_ENV], `set ${STRIPE_SANDBOX_KEY_ENV} and run core with entitlements on the same sandbox (see e2e/README.md)`)

  const clocks = new Set<string>()
  const customers = new Set<string>()
  const coupons = new Set<string>()
  let stripe: Stripe
  let session: ApiSession
  let page: Page
  let orgId: string
  let template: CoreCustomerTemplate
  let clockCustomer: ClockCustomer
  let fullCatalog: BillingCatalog
  let product: CatalogProduct

  const schedule = (id: string): Promise<Stripe.SubscriptionSchedule> => stripe.subscriptionSchedules.retrieve(id)

  const pricesOf = (phase: Stripe.SubscriptionSchedule.Phase | undefined): string[] => (phase?.items ?? []).map(({ price }) => (typeof price === 'string' ? price : price.id))

  const couponsOf = (phase: Stripe.SubscriptionSchedule.Phase | undefined): Array<string | null> =>
    (phase?.discounts ?? []).map(({ coupon }) => (coupon === null ? null : typeof coupon === 'string' ? coupon : coupon.id))

  const succeed = async (path: string, act: () => Promise<void>): Promise<void> => {
    const pending = page.waitForResponse((response) => new URL(response.url()).pathname === path)
    await act()
    const response = await pending
    expect(response.status(), await response.text()).toBe(200)
  }

  const linkOrgToClockCustomer = async (coreCustomerId: string): Promise<void> => {
    let linked = coreCustomerId
    for (let attempt = 0; attempt < ADOPTION_ATTEMPTS; attempt++) {
      const retired = await retireCustomersNamed(stripe, template.name, linked, clockCustomer.customerId)
      retired.forEach((id) => customers.add(id))
      await touchBillingSettings(session, orgId, `billing@${uniqueRef('stripe-lifecycle')}.invalid`.toLowerCase())

      const deadline = Date.now() + ADOPTION_TIMEOUT
      while (Date.now() < deadline) {
        linked = (await stripeCustomerOf(session, orgId).catch(() => null)) ?? linked
        if (linked === clockCustomer.customerId) return
        if (!customers.has(linked)) break
        await new Promise((resolve) => setTimeout(resolve, ADOPTION_POLL_INTERVAL_MS))
      }
      customers.add(linked)
    }
    throw new Error(`core did not link ${orgId} to the test-clock customer ${clockCustomer.customerId}; it is linked to ${linked}`)
  }

  const expectEndedTrialPhase = async (subscription: TrialSubscription, now: number): Promise<void> => {
    const current = await schedule(subscription.scheduleId)
    expect(current.phases, 'the schedule must still list the trial phase that has ended').toHaveLength(2)
    expect(current.phases[0].trial_end).not.toBeNull()
    expect(current.phases[0].end_date).toBeLessThanOrEqual(now)
    expect(current.current_phase?.start_date).toBe(current.phases[1].start_date)
  }

  const postTrialSubscription = async ({ paid, ...options }: TPostTrial): Promise<TrialSubscription> => {
    await cancelActiveSchedules(stripe, clockCustomer.customerId)
    await setDefaultCard(stripe, clockCustomer.customerId, paid ? WORKING_CARD : FAILING_CARD)
    const subscription = await startTrialSubscription(stripe, clockCustomer, template, options)
    const clock = await advanceClock(stripe, clockCustomer.clockId, subscription.trialEnd + DAY_SECONDS)

    expect((await stripe.subscriptions.retrieve(subscription.subscriptionId)).status).toBe(paid ? 'active' : 'past_due')
    await expectEndedTrialPhase(subscription, clock.frozen_time)
    return subscription
  }

  const openLoadedBilling = async (): Promise<void> => {
    await openBilling(page)
    await expect(page.getByText(/^Expires \d\d\/\d\d$/).first()).toBeVisible({ timeout: PROVISIONING_TIMEOUT })
  }

  test.beforeAll(async ({ browser }) => {
    test.setTimeout(SETUP_TIMEOUT)
    const client = stripeSandboxFromEnv()
    if (!client) throw new Error(`${STRIPE_SANDBOX_KEY_ENV} is not set`)
    stripe = client
    const catalog = await fetchBillingCatalog()
    fullCatalog = await fetchBillingCatalog(FULL_CATALOG)

    const { email } = await registerAndVerify({ email: `user@${uniqueRef('stripe-lifecycle')}.invalid`.toLowerCase() })
    session = await loginViaApi(email)
    const { settingId } = await getSelf(session)
    orgId = await createSharedOrg(session, uniqueRef('E2E Stripe lifecycle'))
    await setDefaultOrg(session, settingId, orgId)

    await expect
      .poll(() => stripeCustomerOf(session, orgId).catch(() => null), {
        timeout: PROVISIONING_TIMEOUT,
        message: 'core attached no Stripe customer: run it with entitlements enabled on the same sandbox account as the runner (see e2e/README.md)',
      })
      .not.toBeNull()
    const coreCustomerId = (await stripeCustomerOf(session, orgId)) ?? ''
    customers.add(coreCustomerId)
    template = await coreCustomerTemplate(stripe, coreCustomerId)

    clockCustomer = await createClockCustomer(stripe, template, WORKING_CARD)
    clocks.add(clockCustomer.clockId)
    customers.add(clockCustomer.customerId)
    await linkOrgToClockCustomer(coreCustomerId)

    const subscribed = new Set(template.items.map(({ price }) => price))
    const available = [...catalog.modules, ...catalog.addons].filter((candidate) => !candidate.billing.prices.some(({ price_id }) => !!price_id && subscribed.has(price_id)))
    ;[product] = pickProducts(available, 1, 'unsubscribed products')

    page = await browser.newPage({ baseURL: test.info().project.use.baseURL })
    await loginViaForm(page, email, PASSWORD)
    await page.waitForURL(/\/dashboard/, { timeout: 60_000 }) // 1min
  })

  test.afterAll(async () => {
    if (!stripe) return
    try {
      const orgs = session ? await personalOrgIds(session) : []
      for (const result of await Promise.allSettled(orgs.map((id) => stripeCustomerOf(session, id)))) {
        if (result.status === 'fulfilled' && result.value) customers.add(result.value)
      }
      await page?.close()
      await deleteClocks(stripe, clocks)
      for (const id of coupons) await stripe.coupons.del(id).catch(() => undefined)
    } finally {
      await deleteCustomers(stripe, customers)
    }
  })

  test.describe('past due after the trial (ISS-3665)', () => {
    test('the upcoming cost is the current phase, not the ended trial', async () => {
      test.setTimeout(SCENARIO_TIMEOUT)
      const subscription = await postTrialSubscription({ paid: false })
      const expected = await stripe.invoices.createPreview({ customer: clockCustomer.customerId, schedule: subscription.scheduleId })

      const response = await page.request.get(`/api/stripe/upcoming-invoice?scheduleId=${subscription.scheduleId}`)
      expect(response.status(), await response.text()).toBe(200)
      const upcoming = (await response.json()) as UpcomingInvoiceResponse
      expect(upcoming.total).toBe(expected.total)

      await openLoadedBilling()
      await expect(page.getByText('Past due', { exact: true })).toBeVisible()
    })

    test('switching to annual starts it next period without prorating, and switching back cancels it', async () => {
      test.setTimeout(SCENARIO_TIMEOUT)
      const subscription = await postTrialSubscription({ paid: false })
      const before = currentAndNextPhase(await schedule(subscription.scheduleId)).current
      const monthly = pricesOf(before)

      await openLoadedBilling()
      await intervalButton(page, 'Annual (15% off)').click()
      await succeed('/api/stripe/schedules/switch', () => confirmDialog(page, 'Switch to annual billing?'))
      const annual = currentAndNextPhase(await schedule(subscription.scheduleId))
      expect(pricesOf(annual.current).sort()).toEqual([...monthly].sort())
      expect(annual.next?.start_date).toBe(before?.end_date)
      expect(pricesOf(annual.next).sort()).toEqual(monthly.map((price) => switchedPrice(fullCatalog, price, 'year')).sort())
      expect((await stripe.invoiceItems.list({ customer: clockCustomer.customerId, pending: true })).data).toEqual([])
      expect((await stripe.subscriptions.retrieve(subscription.subscriptionId)).status).toBe('past_due')

      await openLoadedBilling()
      await intervalButton(page, 'Monthly').click()
      await succeed('/api/stripe/schedules/switch', () => confirmDialog(page, 'Keep monthly billing?'))
      for (const phase of currentAndFuturePhases(await schedule(subscription.scheduleId))) expect(pricesOf(phase).sort()).toEqual([...monthly].sort())
    })

    test('subscribing adds the price to the current and future phases', async () => {
      test.setTimeout(SCENARIO_TIMEOUT)
      const subscription = await postTrialSubscription({ paid: false })

      await openLoadedBilling()
      await succeed('/api/stripe/schedules/update', async () => {
        await productAction(page, product, 'Subscribe').click()
        await confirmDialog(page, `Add ${product.display_name}?`)
      })
      for (const phase of currentAndFuturePhases(await schedule(subscription.scheduleId))) expect(pricesOf(phase)).toContain(priceIdFor(product, 'month'))
      await expect(productAction(page, product, 'Unsubscribe')).toBeVisible()
    })
  })

  test.describe('active after the trial', () => {
    test('unsubscribing removes the price from the next phase only and keeps the coupon', async () => {
      test.setTimeout(SCENARIO_TIMEOUT)
      const coupon = await stripe.coupons.create({ percent_off: COUPON_PERCENT, duration: 'forever', name: uniqueRef('e2e-lifecycle') })
      coupons.add(coupon.id)
      const price = priceIdFor(product, 'month')
      const subscription = await postTrialSubscription({ paid: true, extraPrices: [price], coupon: coupon.id })

      await openLoadedBilling()
      await succeed('/api/stripe/schedules/update', async () => {
        await productAction(page, product, 'Unsubscribe').click()
        await confirmDialog(page, `Remove ${product.display_name}?`)
      })

      const { current, next } = currentAndNextPhase(await schedule(subscription.scheduleId))
      expect(pricesOf(current)).toContain(price)
      expect(pricesOf(next)).not.toContain(price)
      expect(couponsOf(current)).toEqual([coupon.id])
      expect(couponsOf(next)).toEqual([coupon.id])
      expect(next?.add_invoice_items ?? []).toEqual([])
      await expect(productAction(page, product, 'Renew')).toBeVisible()
    })

    test('switching to annual keeps the coupon', async () => {
      test.setTimeout(SCENARIO_TIMEOUT)
      const coupon = await stripe.coupons.create({ percent_off: COUPON_PERCENT, duration: 'forever', name: uniqueRef('e2e-lifecycle') })
      coupons.add(coupon.id)
      const subscription = await postTrialSubscription({ paid: true, coupon: coupon.id })

      await openLoadedBilling()
      await intervalButton(page, 'Annual (15% off)').click()
      await succeed('/api/stripe/schedules/switch', () => confirmDialog(page, 'Switch to annual billing?'))

      for (const phase of currentAndFuturePhases(await schedule(subscription.scheduleId))) expect(couponsOf(phase)).toEqual([coupon.id])
    })

    test('cancelling ends the current paid phase, not the ended trial, and renewing restores it', async () => {
      test.setTimeout(SCENARIO_TIMEOUT)
      const subscription = await postTrialSubscription({ paid: true })
      const before = currentAndNextPhase(await schedule(subscription.scheduleId)).current

      await openLoadedBilling()
      await page.getByRole('button', { name: 'Cancel subscription', exact: true }).click()
      await succeed('/api/stripe/schedules/cancel', () => confirmDialog(page, 'Cancel subscription?'))

      const cancelled = await schedule(subscription.scheduleId)
      const kept = currentAndNextPhase(cancelled)
      expect(cancelled.end_behavior).toBe('cancel')
      expect(kept.current?.start_date).toBe(before?.start_date)
      expect(kept.current?.end_date).toBe(before?.end_date)
      expect(kept.next).toBeUndefined()
      await expect(page.getByRole('button', { name: 'Renew subscription', exact: true })).toBeVisible()
      await expect(page.getByText('Your trial subscription was cancelled and cannot be renewed.')).toHaveCount(0)

      await page.getByRole('button', { name: 'Renew subscription', exact: true }).click()
      await succeed('/api/stripe/schedules/renew', () => confirmDialog(page, 'Renew subscription?', 'Renew'))
      const renewed = await schedule(subscription.scheduleId)
      expect(renewed.end_behavior).toBe('release')
      expect(currentAndNextPhase(renewed).current?.start_date).toBe(before?.start_date)
      await expect(page.getByRole('button', { name: 'Cancel subscription', exact: true })).toBeVisible()
    })
  })

  test.describe('cancelled and ended', () => {
    test('the page reports the subscription expired and every change is refused without touching Stripe', async () => {
      test.setTimeout(SCENARIO_TIMEOUT)
      const subscription = await postTrialSubscription({ paid: true })
      const active = await schedule(subscription.scheduleId)
      await stripe.subscriptionSchedules.update(subscription.scheduleId, { end_behavior: 'cancel' })
      await advanceClock(stripe, clockCustomer.clockId, (active.current_phase?.end_date ?? 0) + DAY_SECONDS)

      expect((await stripe.subscriptions.retrieve(subscription.subscriptionId)).status).toBe('canceled')
      const ended = await schedule(subscription.scheduleId)
      expect(ended.status).toBe('completed')

      await openBilling(page)
      await expect(page.getByText('Your subscription has expired.')).toBeVisible()

      const body = { scheduleId: subscription.scheduleId }
      for (const [path, data] of [
        ['/api/stripe/schedules/switch', { ...body, interval: 'year' }],
        ['/api/stripe/schedules/update', { ...body, priceId: priceIdFor(product, 'month'), action: 'subscribe' }],
        ['/api/stripe/schedules/cancel', body],
        ['/api/stripe/schedules/renew', body],
      ] as const) {
        const response = await page.request.post(path, { data })
        expect(response.status(), `${path}: ${await response.text()}`).toBeGreaterThanOrEqual(400)
        expect(response.status(), path).toBeLessThan(500)
      }

      const after = await schedule(subscription.scheduleId)
      expect(after.status).toBe('completed')
      expect(after.phases.map(pricesOf)).toEqual(ended.phases.map(pricesOf))
    })
  })
})
