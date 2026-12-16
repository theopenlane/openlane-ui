import type { Page, Request } from '@playwright/test'

import { test, expect } from '../fixtures/auth'
import { FAKE_IDP_ORIGIN, readSessionIdentity, stubSsoAuthorize, stubSsoEnforcedMembership } from '../utils/sso-enforcement'

const REQUEST_ID = 'tolq_e2e.signature'
const CALLBACK_ORIGIN = 'http://localhost:9123'

const AUTHORIZATION_REQUEST = {
  success: true,
  requestID: REQUEST_ID,
  clientID: 'https://app.example.com/oauth/client.json',
  clientName: 'E2E Assistant',
  kind: 'USER',
  scopes: ['openlane:user', 'openlane:read', 'openlane:write'],
  defaultScopes: ['control:read', 'control:write', 'risk:read', 'task:read', 'task:write', 'task:delete'],
}

const stubAuthorizationRequest = async (page: Page, status = 200, body: object = AUTHORIZATION_REQUEST): Promise<void> => {
  await page.route('**/api/oauth/request**', (route) => route.fulfill({ status, json: body }))
}

const stubConsent = async (page: Page): Promise<void> => {
  await page.route('**/api/oauth/consent', (route) => route.fulfill({ json: { success: true, redirectURL: `${CALLBACK_ORIGIN}/callback?code=e2e` } }))
  await page.route(`${CALLBACK_ORIGIN}/**`, (route) => route.fulfill({ contentType: 'text/html', body: 'application callback' }))
}

const openConsent = async (page: Page): Promise<void> => {
  await page.goto(`/oauth/consent?request_id=${REQUEST_ID}`, { waitUntil: 'domcontentloaded' })
  await expect(page.getByRole('heading', { name: 'E2E Assistant wants to access Openlane' })).toBeVisible({ timeout: 30_000 })
}

const stubPersonalGrantLookup = async (page: Page, ssoAuthorizations: Record<string, string> | null): Promise<Record<string, unknown>[]> => {
  const lookups: Record<string, unknown>[] = []
  await page.route('**/query', async (route) => {
    const body = route.request().postData() ?? ''
    if (!body.includes('query OauthGrantsWithFilter')) {
      await route.fallback()
      return
    }
    lookups.push(route.request().postDataJSON().variables)
    const node = { id: 'e2e-sso-grant', clientID: AUTHORIZATION_REQUEST.clientID, clientName: AUTHORIZATION_REQUEST.clientName, kind: 'USER', isActive: true, ssoAuthorizations }
    await route.fulfill({ json: { data: { oauthGrants: { edges: [{ node }], pageInfo: { startCursor: null, endCursor: null, hasNextPage: false, hasPreviousPage: false }, totalCount: 1 } } } })
  })
  return lookups
}

const isConsentSubmit = (request: Request): boolean => request.url().endsWith('/api/oauth/consent')

const decide = async (page: Page, name: 'Approve' | 'Deny') => {
  const submitted = page.waitForRequest(isConsentSubmit)
  await page.getByRole('button', { name, exact: true }).click()
  return (await submitted).postDataJSON()
}

test.describe('oauth consent', () => {
  test('approving sends every requested scope and returns to the application', async ({ page }) => {
    await stubAuthorizationRequest(page)
    await stubConsent(page)
    await openConsent(page)
    await expect(page.getByText('Includes deleting: Task')).toBeVisible()

    const body = await decide(page, 'Approve')

    expect(body).toEqual({ requestID: REQUEST_ID, approve: true, kind: 'USER', scopes: ['openlane:user', ...AUTHORIZATION_REQUEST.defaultScopes] })
    await expect(page).toHaveURL(`${CALLBACK_ORIGIN}/callback?code=e2e`)
  })

  test('unticked objects are left out of the grant', async ({ page }) => {
    await stubAuthorizationRequest(page)
    await stubConsent(page)
    await openConsent(page)

    await page.getByRole('button', { name: 'Customize' }).click()
    await page.getByRole('checkbox', { name: 'Read Control', exact: true }).click()
    await page.getByRole('checkbox', { name: 'Write Task', exact: true }).click()
    await expect(page.getByText('2 read · 0 write')).toBeVisible()

    const body = await decide(page, 'Approve')

    expect(body).toEqual({ requestID: REQUEST_ID, approve: true, kind: 'USER', scopes: ['openlane:user', 'risk:read', 'task:read'] })
  })

  test('approval is blocked with nothing selected, and reset restores the defaults', async ({ page }) => {
    await stubAuthorizationRequest(page)
    await openConsent(page)

    await page.getByRole('button', { name: 'Customize' }).click()
    await page.getByRole('checkbox', { name: 'Read all' }).click()
    await expect(page.getByText('0 read · 0 write')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Approve', exact: true })).toBeDisabled()

    await page.getByRole('button', { name: 'Reset to defaults' }).click()
    await expect(page.getByText('3 read · 2 write')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Approve', exact: true })).toBeEnabled()
  })

  test('denying sends no scopes', async ({ page }) => {
    await stubAuthorizationRequest(page)
    await stubConsent(page)
    await openConsent(page)

    const body = await decide(page, 'Deny')

    expect(body).toEqual({ requestID: REQUEST_ID, approve: false })
    await expect(page).toHaveURL(`${CALLBACK_ORIGIN}/callback?code=e2e`)
  })

  test('in an SSO-enforced org, approving authorizes the app for SSO before returning to it', async ({ page }) => {
    const { userId, organizationId } = await readSessionIdentity(page)
    await stubAuthorizationRequest(page)
    await stubConsent(page)
    await stubSsoEnforcedMembership(page)
    const lookups = await stubPersonalGrantLookup(page, null)
    const authorizeBodies = await stubSsoAuthorize(page)
    await openConsent(page)
    await expect(page.getByText(/requires single sign-on\. After you approve, you sign in with your identity provider/)).toBeVisible({ timeout: 30_000 })

    const body = await decide(page, 'Approve')

    expect(body).toEqual({ requestID: REQUEST_ID, approve: true, kind: 'USER', scopes: ['openlane:user', ...AUTHORIZATION_REQUEST.defaultScopes] })
    await expect(page).toHaveURL(`${FAKE_IDP_ORIGIN}/authorize`)
    expect(lookups).toEqual([{ where: { clientID: AUTHORIZATION_REQUEST.clientID, userID: userId, ownerID: organizationId, kind: 'USER', isActive: true }, first: 1 }])
    expect(authorizeBodies).toEqual([{ organization_id: organizationId, token_id: 'e2e-sso-grant', token_type: 'oauth' }])

    await page.goto('/oauth/complete?token_authorized=1', { waitUntil: 'domcontentloaded' })
    await expect(page).toHaveURL(`${CALLBACK_ORIGIN}/callback?code=e2e`, { timeout: 30_000 })
  })

  test('in an SSO-enforced org, an app already authorized for SSO returns straight to the application', async ({ page }) => {
    const { organizationId } = await readSessionIdentity(page)
    await stubAuthorizationRequest(page)
    await stubConsent(page)
    await stubSsoEnforcedMembership(page)
    await stubPersonalGrantLookup(page, { [organizationId]: '2026-01-15T00:00:00Z' })
    const authorizeBodies = await stubSsoAuthorize(page)
    await openConsent(page)
    await expect(page.getByText(/requires single sign-on/)).toBeVisible({ timeout: 30_000 })

    await decide(page, 'Approve')

    await expect(page).toHaveURL(`${CALLBACK_ORIGIN}/callback?code=e2e`)
    expect(authorizeBodies).toEqual([])
  })

  test('finishing a connection with nothing pending explains the link expired', async ({ page }) => {
    await page.goto('/oauth/complete', { waitUntil: 'domcontentloaded' })

    await expect(page.getByRole('heading', { name: 'Finish connecting' })).toBeVisible({ timeout: 30_000 })
    await expect(page.getByText('This authorization link expired or was already used.')).toBeVisible()
  })

  test('an expired request cannot be approved', async ({ page }) => {
    await stubAuthorizationRequest(page, 404, { success: false, error: 'not found' })
    await page.goto(`/oauth/consent?request_id=${REQUEST_ID}`, { waitUntil: 'domcontentloaded' })

    await expect(page.getByText('This authorization request expired or was already used.')).toBeVisible({ timeout: 30_000 })
    await expect(page.getByRole('button', { name: 'Approve', exact: true })).toHaveCount(0)
  })
})
