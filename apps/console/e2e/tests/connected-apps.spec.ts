import type { Page, Response } from '@playwright/test'

import { test, expect } from '../fixtures/auth'
import { waitForMutation } from '../utils/mutations'
import { uniqueName } from '../utils/unique'

interface FakeGrant {
  id: string
  clientName: string
  isActive: boolean
}

const grantNode = ({ id, clientName, isActive }: FakeGrant) => ({
  id,
  clientID: 'https://app.example.com/oauth/client.json',
  clientName,
  clientURI: null,
  logoURI: null,
  kind: 'ORGANIZATION',
  accessLevel: null,
  scopes: ['evidence:read', 'evidence:write'],
  ssoAuthorizations: null,
  installedByUserID: 'e2e-unknown-user',
  userID: null,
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
})
