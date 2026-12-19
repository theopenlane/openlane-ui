import type { Page } from '@playwright/test'

import { test, expect } from '../fixtures/auth'
import { createAsset, createRisk, createVendor, deleteRisk, getOwnerApi, gql, type ApiSession } from '../utils/api'
import { uniqueName } from '../utils/unique'
import { expectMutationOk, readMutation, waitForMutation } from '../utils/mutations'

const escapeRegExp = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

const deleteVendor = async (sess: ApiSession, id: string): Promise<void> => {
  await gql(sess, `mutation($id: ID!){ deleteEntity(id: $id){ deletedID } }`, { id })
}

const openVendor = async (page: Page, id: string, name: string) => {
  await page.goto(`/registry/vendors/${id}`, { waitUntil: 'domcontentloaded', timeout: 180_000 })
  await expect(page.getByRole('heading', { name: new RegExp(escapeRegExp(name)) }).first()).toBeVisible({ timeout: 60_000 })
}

let ownerApi: ApiSession

test.beforeAll(async () => {
  ownerApi = await getOwnerApi()
})

test.describe('registry — vendor detail', () => {
  test('full-page edit mode persists contract fields from the properties sidebar', async ({ page }) => {
    test.slow()
    const name = uniqueName('E2E Vendor edit')
    const billingModel = uniqueName('E2E Billing')
    const id = await createVendor(ownerApi, name)

    try {
      await openVendor(page, id, name)
      await page.getByRole('button', { name: 'Edit vendor', exact: true }).click()

      const billing = page.getByLabel('Billing Model', { exact: true })
      await expect(billing).toBeEditable({ timeout: 30_000 })
      await billing.fill(billingModel)
      await page.getByRole('button', { name: /^Save( Changes)?$/ }).click()

      await expect(page.getByText('Vendor updated', { exact: true }).first()).toBeVisible({ timeout: 30_000 })

      await openVendor(page, id, name)
      await expect(page.getByText(billingModel, { exact: true }).first()).toBeVisible({ timeout: 30_000 })
    } finally {
      await deleteVendor(ownerApi, id)
    }
  })

  test('an additional info key used by another vendor is suggested, and Enter picks it without saving', async ({ page }) => {
    test.slow()
    const key = uniqueName('E2E Region')
    const name = uniqueName('E2E Vendor metadata')
    const sourceId = await createVendor(ownerApi, uniqueName('E2E Vendor metadata source'))
    const id = await createVendor(ownerApi, name)

    try {
      await gql(ownerApi, `mutation($id: ID!, $input: UpdateEntityInput!){ updateEntity(id: $id, input: $input){ entity { id } } }`, {
        id: sourceId,
        input: { vendorMetadata: { [key]: 'US' } },
      })

      await openVendor(page, id, name)
      await page.getByRole('button', { name: 'Edit vendor', exact: true }).click()
      await page.getByRole('button', { name: 'Add field' }).click()

      const keyInput = page.getByRole('combobox', { name: 'Additional info 1 key' })
      await keyInput.fill(key.toLowerCase())
      await expect(page.getByRole('option', { name: key, exact: true })).toBeVisible({ timeout: 30_000 })

      let saves = 0
      page.on('request', (request) => {
        if (/"operationName":"UpdateEntity"/i.test(request.postData() ?? '')) saves += 1
      })
      await keyInput.press('ArrowDown')
      await keyInput.press('Enter')
      await expect(keyInput).toHaveValue(key)
      await expect(keyInput).toHaveAttribute('aria-expanded', 'false')

      await page.getByRole('textbox', { name: 'Additional info 1 value' }).fill('EU')
      expect(saves).toBe(0)

      const pending = waitForMutation(page, 'UpdateEntity')
      await page.getByRole('button', { name: /^Save( Changes)?$/ }).click()
      const response = await pending
      expect((await readMutation(response)).errors).toEqual([])
      expect(response.request().postDataJSON().variables.input).toEqual({ vendorMetadata: { [key]: 'EU' } })

      await expect(page.getByText('EU', { exact: true }).first()).toBeVisible({ timeout: 30_000 })
    } finally {
      await deleteVendor(ownerApi, id)
      await deleteVendor(ownerApi, sourceId)
    }
  })

  test('cancelling edit mode discards the unsaved sidebar change', async ({ page }) => {
    test.slow()
    const name = uniqueName('E2E Vendor cancel')
    const id = await createVendor(ownerApi, name)

    try {
      await openVendor(page, id, name)
      await page.getByRole('button', { name: 'Edit vendor', exact: true }).click()

      const billing = page.getByLabel('Billing Model', { exact: true })
      await expect(billing).toBeEditable({ timeout: 30_000 })
      await billing.fill('discarded-by-e2e')
      await page.getByRole('button', { name: /^Cancel$/ }).click()

      await expect(page.getByRole('button', { name: 'Edit vendor', exact: true })).toBeVisible({ timeout: 30_000 })
      await expect(page.getByText('discarded-by-e2e', { exact: true })).toHaveCount(0, { timeout: 30_000 })

      await openVendor(page, id, name)
      await expect(page.getByText('discarded-by-e2e', { exact: true })).toHaveCount(0, { timeout: 30_000 })
    } finally {
      await deleteVendor(ownerApi, id)
    }
  })

  test('deleting a vendor from the actions menu redirects to the vendor list', async ({ page }) => {
    test.slow()
    const name = uniqueName('E2E Vendor delete')
    let deletedInUi = false
    const id = await createVendor(ownerApi, name)

    try {
      await openVendor(page, id, name)
      await page.getByTestId('vendor-actions-menu').click()
      await page.getByRole('menuitem', { name: /^Delete$/ }).click()

      const confirmation = page.getByRole('alertdialog')
      await expect(confirmation.getByRole('heading', { name: /^Delete Vendor$/ })).toBeVisible({ timeout: 15_000 })
      await confirmation.getByRole('button', { name: /^Delete$/ }).click()

      await expect(page.getByText('Vendor deleted successfully.', { exact: true }).first()).toBeVisible({ timeout: 30_000 })
      deletedInUi = true
      await expect(page).toHaveURL(/\/registry\/vendors$/, { timeout: 30_000 })

      await page.getByPlaceholder(/^Search$/).fill(name)
      await expect(page.getByRole('row', { name: new RegExp(escapeRegExp(name)) })).toHaveCount(0, { timeout: 30_000 })
    } finally {
      if (!deletedInUi) await deleteVendor(ownerApi, id)
    }
  })
})

test.describe('vendors — associated risks', () => {
  const expectListedRisk = async (page: Page, riskName: string) => {
    await page.getByTestId('assoc-view-toggle').getByRole('button', { name: 'List view' }).click()

    const section = page.getByRole('button', { name: /^Risks\s*1$/ })
    await expect(section).toBeVisible({ timeout: 30_000 })
    if ((await section.getAttribute('aria-expanded')) !== 'true') await section.click()
    await expect(page.getByText(riskName, { exact: true }).first()).toBeVisible({ timeout: 30_000 })
  }

  test('a risk already linked to the vendor is listed under Associated Objects', async ({ page }) => {
    test.slow()
    const vendorName = uniqueName('E2E Vendor risks')
    const riskName = uniqueName('E2E Vendor linked risk')
    const vendorId = await createVendor(ownerApi, vendorName)
    let riskId: string | undefined

    try {
      riskId = await createRisk(ownerApi, riskName, { entityIDs: [vendorId] })

      await openVendor(page, vendorId, vendorName)
      await expectListedRisk(page, riskName)
    } finally {
      if (riskId) await deleteRisk(ownerApi, riskId)
      await deleteVendor(ownerApi, vendorId)
    }
  })

  test('linking a risk from the vendor sends only that risk and shows it', async ({ page }) => {
    test.slow()
    const vendorName = uniqueName('E2E Vendor link risk')
    const riskName = uniqueName('E2E Vendor new risk')
    const vendorId = await createVendor(ownerApi, vendorName)
    let riskId: string | undefined

    try {
      riskId = await createRisk(ownerApi, riskName)

      await openVendor(page, vendorId, vendorName)
      await page.getByRole('button', { name: 'Add Association objects' }).click()

      const dialog = page.getByRole('dialog', { name: 'Associate Related Objects' })
      await dialog
        .getByRole('navigation', { name: 'Object types' })
        .getByRole('button', { name: /^Risks/ })
        .click()
      await dialog.getByPlaceholder(/^Search by/).fill(riskName)
      await dialog.getByRole('row').filter({ hasText: riskName }).getByRole('checkbox').check({ timeout: 30_000 })

      const pending = waitForMutation(page, 'UpdateEntity')
      await dialog.getByRole('button', { name: /^Save( Changes)?$/ }).click()
      const response = await pending
      expect((await readMutation(response)).errors).toEqual([])
      expect(response.request().postDataJSON().variables.input).toEqual({ addRiskIDs: [riskId] })
      await expect(dialog).toBeHidden({ timeout: 30_000 })

      await expectListedRisk(page, riskName)
    } finally {
      if (riskId) await deleteRisk(ownerApi, riskId)
      await deleteVendor(ownerApi, vendorId)
    }
  })
})

test.describe('vendors — overview dialogs', () => {
  test('a domain is added to a vendor from the Overview tab', async ({ page }) => {
    test.slow()
    const vendorId = await createVendor(ownerApi, uniqueName('E2E Vendor domain'))

    try {
      const domain = `${Date.now().toString(36)}.e2e-openlane.dev`

      await page.goto(`/registry/vendors/${vendorId}?tab=overview`, { waitUntil: 'domcontentloaded', timeout: 180_000 })
      await page.getByRole('button', { name: 'Add Domain' }).first().click()

      const dialog = page.getByRole('dialog')
      await expect(dialog.getByRole('heading', { name: 'Add Domain' })).toBeVisible({ timeout: 30_000 })
      await dialog.getByPlaceholder('example.com').fill(domain)

      await expectMutationOk(page, 'UpdateEntity', async () => {
        await dialog.getByRole('button', { name: /^Add Domain$/ }).click()
      })
      await expect(page.getByText('Domain added').first()).toBeVisible({ timeout: 30_000 })
    } finally {
      await deleteVendor(ownerApi, vendorId)
    }
  })

  test('an asset is added as a vendor dependency', async ({ page }) => {
    test.slow()
    const vendorId = await createVendor(ownerApi, uniqueName('E2E Vendor asset'))

    try {
      await createAsset(ownerApi, uniqueName('E2E Vendor dep asset'))

      await page.goto(`/registry/vendors/${vendorId}?tab=overview`, { waitUntil: 'domcontentloaded', timeout: 180_000 })
      await page.getByRole('tab', { name: 'Dependencies' }).click()
      await page.getByRole('button', { name: 'Add Asset' }).first().click()

      const dialog = page.getByRole('dialog')
      await expect(dialog.getByRole('heading', { name: 'Add Asset' })).toBeVisible({ timeout: 30_000 })
      await dialog.getByRole('combobox').first().click()
      await page.getByRole('option').first().click()

      await expectMutationOk(page, 'UpdateEntity', async () => {
        await dialog.getByRole('button', { name: /^Add Asset$/ }).click()
      })
      await expect(page.getByText('Asset added').first()).toBeVisible({ timeout: 30_000 })
    } finally {
      await deleteVendor(ownerApi, vendorId)
    }
  })
})
