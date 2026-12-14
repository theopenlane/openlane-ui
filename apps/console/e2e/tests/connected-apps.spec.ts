import type { Page, Response } from '@playwright/test'

import { test, expect } from '../fixtures/auth'
import { waitForMutation } from '../utils/mutations'
import { FAKE_IDP_ORIGIN, isOrganizationsQuery, readSessionIdentity, stubSsoAuthorize, stubSsoEnforcedMembership } from '../utils/sso-enforcement'
import { uniqueName } from '../utils/unique'

interface FakeGrant {
  id: string
  clientName: string
  isActive: boolean
  userID?: string
  ssoAuthorizations?: Record<string, string>
}

const grantNode = ({ id, clientName, isActive, userID, ssoAuthorizations }: FakeGrant) => ({
  id,
  clientID: 'https://app.example.com/oauth/client.json',
  clientName,
  clientURI: null,
  logoURI: null,
  kind: userID ? 'USER' : 'ORGANIZATION',
  accessLevel: userID ? 'READ' : null,
  scopes: ['evidence:read', 'evidence:write'],
  ssoAuthorizations: ssoAuthorizations ?? null,
  installedByUserID: userID ?? 'e2e-unknown-user',
  userID: userID ?? null,
  lastUsedAt: null,
  isActive,
  revokedReason: null,
  revokedBy: null,
  revokedAt: null,
  createdAt: '2026-01-15T00:00:00Z',
  createdBy: null,
  updatedAt: '2026-01-15T00:00:00Z',
})

const stubGrants = async (page: Page, initial: FakeGrant): Promise<void> => {
  let grant: FakeGrant | null = initial

  await page.route('**/query', async (route) => {
    const body = route.request().postData() ?? ''

    if (body.includes('mutation UpdateOauthGrant')) {
      if (grant) grant = { ...grant, isActive: false }
      await route.fulfill({ json: { data: { updateOauthGrant: { oauthGrant: { id: initial.id } } } } })
      return
    }

    if (body.includes('mutation DeleteOauthGrant')) {
      grant = null
      await route.fulfill({ json: { data: { deleteOauthGrant: { deletedID: initial.id } } } })
      return
    }

    if (body.includes('oauthGrants(')) {
      const edges = grant ? [{ node: grantNode(grant) }] : []
      await route.fulfill({
        json: { data: { oauthGrants: { edges, pageInfo: { startCursor: null, endCursor: null, hasNextPage: false, hasPreviousPage: false }, totalCount: edges.length } } },
      })
      return
    }

    await route.fallback()
  })
}

const openConnectedApps = async (page: Page, clientName: string): Promise<void> => {
  await page.goto('/developers/connected-apps', { waitUntil: 'domcontentloaded', timeout: 180_000 })
  await expect(page.getByRole('heading', { level: 2, name: /^Connected apps$/ })).toBeVisible({ timeout: 30_000 })
  await expect(rowFor(page, clientName)).toBeVisible({ timeout: 30_000 })
}

const rowFor = (page: Page, clientName: string) => page.getByRole('row').filter({ hasText: clientName })

const chooseAction = async (page: Page, clientName: string, action: string): Promise<void> => {
  await page.getByRole('button', { name: `Actions for ${clientName}` }).click()
  await page.getByRole('menuitem', { name: action }).click()
}

const variablesOf = (response: Response) => response.request().postDataJSON().variables

test.describe('connected apps', () => {
  test('revoking keeps the app listed as revoked', async ({ page }) => {
    const clientName = uniqueName('E2E App')
    await stubGrants(page, { id: 'e2e-grant-revoke', clientName, isActive: true })
    await openConnectedApps(page, clientName)

    await chooseAction(page, clientName, 'Revoke access')
    const mutation = waitForMutation(page, 'UpdateOauthGrant')
    await page.getByRole('button', { name: 'Revoke', exact: true }).click()

    expect(variablesOf(await mutation)).toEqual({ updateOauthGrantId: 'e2e-grant-revoke', input: { isActive: false } })
    await expect(rowFor(page, clientName).getByText('Revoked')).toBeVisible()

    await page.getByRole('button', { name: `Actions for ${clientName}` }).click()
    await expect(page.getByRole('menuitem', { name: 'Delete' })).toBeVisible()
    await expect(page.getByRole('menuitem', { name: 'Revoke access' })).toHaveCount(0)
  })

  test('deleting removes the app from the list', async ({ page }) => {
    const clientName = uniqueName('E2E App')
    await stubGrants(page, { id: 'e2e-grant-delete', clientName, isActive: true })
    await openConnectedApps(page, clientName)

    await chooseAction(page, clientName, 'Delete')
    const mutation = waitForMutation(page, 'DeleteOauthGrant')
    await page.getByRole('button', { name: 'Delete', exact: true }).click()

    expect(variablesOf(await mutation)).toEqual({ deleteOauthGrantId: 'e2e-grant-delete' })
    await expect(rowFor(page, clientName)).toHaveCount(0)
  })

  test('a personal app not yet authorized for SSO warns, and the warning starts the authorization', async ({ page }) => {
    const clientName = uniqueName('E2E App')
    const { userId, organizationId } = await readSessionIdentity(page)
    await stubGrants(page, { id: 'e2e-grant-sso', clientName, isActive: true, userID: userId })
    await stubSsoEnforcedMembership(page)
    const authorizeBodies = await stubSsoAuthorize(page)
    await openConnectedApps(page, clientName)

    await rowFor(page, clientName)
      .getByRole('button', { name: `requires SSO, so ${clientName} can't access it yet` })
      .click()

    await expect(page).toHaveURL(`${FAKE_IDP_ORIGIN}/authorize`)
    expect(authorizeBodies).toEqual([{ organization_id: organizationId, token_id: 'e2e-grant-sso', token_type: 'oauth' }])
  })

  test('a personal app already authorized for SSO shows no warning', async ({ page }) => {
    const clientName = uniqueName('E2E App')
    const { userId, organizationId } = await readSessionIdentity(page)
    await stubGrants(page, { id: 'e2e-grant-sso-ok', clientName, isActive: true, userID: userId, ssoAuthorizations: { [organizationId]: '2026-01-15T00:00:00Z' } })
    await stubSsoEnforcedMembership(page)
    const organizationsLoaded = page.waitForResponse((response) => isOrganizationsQuery(response.request().postData()))
    await openConnectedApps(page, clientName)
    await organizationsLoaded

    await expect(rowFor(page, clientName).getByText('Active')).toBeVisible()
    await expect(rowFor(page, clientName).getByRole('button', { name: /requires SSO/ })).toHaveCount(0)
    await page.getByRole('button', { name: `Actions for ${clientName}` }).click()
    await expect(page.getByRole('menuitem', { name: 'Revoke access' })).toBeVisible()
    await expect(page.getByRole('menuitem', { name: 'Authorize for SSO' })).toHaveCount(0)
  })
})
