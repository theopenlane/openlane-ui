import type { Locator, Page } from '@playwright/test'

import { test, expect } from '../fixtures/auth'
import { createControl, createReview, createRisk, createVendor, deleteControl, deleteReview, deleteRisk, getOwnerApi, gql, gqlData, uploadFileTo, type ApiSession } from '../utils/api'
import { readMutation, toast, waitForMutation } from '../utils/mutations'
import { uniqueName } from '../utils/unique'
import { expectSlideoutMenuAction, slideoutClose, slideoutEdit, slideoutMenuAction, slideoutReady } from '../utils/slideout'

const escapeRegExp = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

const openControlReview = async (page: Page, id: string) => {
  await page.goto(`/exposure/reviews?id=${id}`, { waitUntil: 'domcontentloaded', timeout: 180_000 })
  const sheet = page.getByRole('dialog')
  await expect(sheet).toBeVisible({ timeout: 60_000 })
  await expect(sheet.getByText('Reviewed Controls', { exact: true })).toBeVisible({ timeout: 60_000 })
  return sheet
}

const openReview = async (page: Page, id: string) => {
  await page.goto(`/exposure/reviews?id=${id}`, { waitUntil: 'domcontentloaded', timeout: 180_000 })
  const sheet = page.getByRole('dialog')
  await expect(sheet).toBeVisible({ timeout: 60_000 })
  await slideoutReady(sheet)
  return sheet
}

let ownerApi: ApiSession

test.beforeAll(async () => {
  ownerApi = await getOwnerApi()
})

test.describe('exposure — review detail sheet', () => {
  test('editing a review persists its text fields across a reload', async ({ page }) => {
    test.slow()
    const title = uniqueName('E2E Review edit')
    const source = uniqueName('E2E Source')
    const summary = uniqueName('E2E Summary')
    const id = await createReview(ownerApi, title)

    try {
      const sheet = await openReview(page, id)
      await sheet
        .getByRole('button', { name: /^Edit$/ })
        .first()
        .click()

      await sheet.getByRole('button', { name: 'More details' }).click()
      await sheet.getByLabel('Source', { exact: true }).fill(source)
      await sheet.getByLabel('Summary', { exact: true }).fill(summary)
      await sheet.getByRole('button', { name: /^Save( Changes)?$/ }).click()

      await expect(page.getByText('Review Updated', { exact: true }).first()).toBeVisible({ timeout: 30_000 })

      const reopened = await openReview(page, id)
      await expect(reopened.getByText(source, { exact: true }).first()).toBeVisible({ timeout: 30_000 })
      await expect(reopened.getByText(summary, { exact: true }).first()).toBeVisible({ timeout: 30_000 })
    } finally {
      await deleteReview(ownerApi, id)
    }
  })

  test('deleting a review from its detail sheet removes it from the table', async ({ page }) => {
    test.slow()
    const title = uniqueName('E2E Review delete')
    let deletedInUi = false
    const id = await createReview(ownerApi, title)

    try {
      const sheet = await openReview(page, id)
      await slideoutMenuAction(page, sheet, /^Delete$/)

      const confirmation = page.getByRole('alertdialog')
      await expect(confirmation.getByRole('heading', { name: /^Delete Review$/ })).toBeVisible({ timeout: 15_000 })
      await confirmation.getByRole('button', { name: /^Delete$/ }).click()

      await expect(page.getByText(/has been successfully deleted/i).first()).toBeVisible({ timeout: 30_000 })
      deletedInUi = true

      await page.getByPlaceholder(/^Search$/).fill(title)
      await expect(page.getByRole('row', { name: new RegExp(escapeRegExp(title)) })).toHaveCount(0, { timeout: 30_000 })
    } finally {
      if (!deletedInUi) await deleteReview(ownerApi, id)
    }
  })
})

test.describe('exposure — a review resolves to the sheet its subject calls for', () => {
  test('a control-linked review opens the control review body, not the generic sheet', async ({ page }) => {
    test.slow()
    const refCode = uniqueName('E2E-REV-CTL')
    const controlId = await createControl(ownerApi, refCode)
    const reviewId = await createReview(ownerApi, uniqueName('E2E Control Review'), { controlIDs: [controlId] })

    try {
      const sheet = await openControlReview(page, reviewId)
      await expect(sheet.getByText(refCode, { exact: true }).first()).toBeVisible({ timeout: 30_000 })
      await expect(sheet.getByRole('heading', { name: 'Reviewing' })).toHaveCount(0)
    } finally {
      await deleteReview(ownerApi, reviewId)
      await deleteControl(ownerApi, controlId)
    }
  })

  test('a review with no subject falls back to the generic review sheet', async ({ page }) => {
    test.slow()
    const reviewId = await createReview(ownerApi, uniqueName('E2E Plain Review'))

    try {
      const sheet = await openReview(page, reviewId)
      await expectSlideoutMenuAction(page, sheet, /^Copy link$/)
      await expect(sheet.getByText('Reviewed Controls', { exact: true })).toBeHidden()
    } finally {
      await deleteReview(ownerApi, reviewId)
    }
  })

  test('the control review body survives a reload of the deep link', async ({ page }) => {
    test.slow()
    const refCode = uniqueName('E2E-REV-RELOAD')
    const controlId = await createControl(ownerApi, refCode)
    const reviewId = await createReview(ownerApi, uniqueName('E2E Reload Review'), { controlIDs: [controlId] })

    try {
      await openControlReview(page, reviewId)
      await page.reload({ waitUntil: 'domcontentloaded' })

      const reopened = page.getByRole('dialog')
      await expect(reopened).toBeVisible({ timeout: 60_000 })
      await expect(reopened.getByText('Reviewed Controls', { exact: true })).toBeVisible({ timeout: 60_000 })
    } finally {
      await deleteReview(ownerApi, reviewId)
      await deleteControl(ownerApi, controlId)
    }
  })
})

test.describe('exposure — risk review sheet: see all fields (ISS-3748)', () => {
  const expectRiskReviewForm = async (sheet: Locator, riskName: string) => {
    await expect(sheet.getByText(riskName, { exact: true }).first()).toBeVisible({ timeout: 60_000 })
    await expect(sheet.getByRole('heading', { name: 'Reviewing' })).toHaveCount(0)
  }

  const seedRiskReview = async () => {
    const riskName = uniqueName('E2E See All Fields Risk')
    const riskId = await createRisk(ownerApi, riskName)
    const reviewTitle = uniqueName('E2E See All Fields Review')
    const reviewId = await createReview(ownerApi, reviewTitle, { riskIDs: [riskId] })
    return { riskName, riskId, reviewId, reviewTitle }
  }

  test('completing a risk review from all fields stamps the review and the risk, then flips back', async ({ page }) => {
    test.slow()
    const { riskName, riskId, reviewId } = await seedRiskReview()

    try {
      const sheet = await openReview(page, reviewId)
      await expectRiskReviewForm(sheet, riskName)

      await slideoutMenuAction(page, sheet, /^See all fields$/)
      await expect(sheet.getByRole('heading', { name: 'Reviewing' })).toBeVisible({ timeout: 30_000 })

      await slideoutEdit(sheet).click()
      await sheet.getByRole('combobox', { name: 'Status' }).click()
      await page.getByRole('option', { name: /^Completed$/ }).click()

      const reviewUpdate = waitForMutation(page, 'UpdateReview')
      const riskUpdate = waitForMutation(page, 'UpdateRisk')
      await sheet.getByRole('button', { name: /^Save$/ }).click()

      const reviewResponse = await reviewUpdate
      expect((await readMutation(reviewResponse)).errors).toEqual([])
      const reviewInput = reviewResponse.request().postDataJSON().variables.input
      expect(Object.keys(reviewInput).sort()).toEqual(['reviewedAt', 'status'])
      expect(reviewInput.status).toBe('COMPLETED')

      const riskResponse = await riskUpdate
      expect((await readMutation(riskResponse)).errors).toEqual([])
      const riskRequest = riskResponse.request().postDataJSON().variables
      expect(riskRequest.updateRiskId).toBe(riskId)
      expect(Object.keys(riskRequest.input)).toEqual(['lastReviewedAt'])

      await slideoutMenuAction(page, sheet, /^Back to review form$/)
      await expectRiskReviewForm(sheet, riskName)
      await expect(sheet.getByText('Completed', { exact: true }).first()).toBeVisible({ timeout: 30_000 })
    } finally {
      await deleteReview(ownerApi, reviewId)
      await deleteRisk(ownerApi, riskId)
    }
  })

  test('closing the sheet in all fields reopens the review on its risk form', async ({ page }) => {
    test.slow()
    const { riskName, riskId, reviewId, reviewTitle } = await seedRiskReview()

    try {
      const sheet = await openReview(page, reviewId)
      await expectRiskReviewForm(sheet, riskName)
      await slideoutMenuAction(page, sheet, /^See all fields$/)
      await expect(sheet.getByRole('heading', { name: 'Reviewing' })).toBeVisible({ timeout: 30_000 })

      await slideoutClose(sheet).click()
      await expect(sheet).toBeHidden({ timeout: 30_000 })

      await page.getByPlaceholder(/^Search$/).fill(reviewTitle)
      await page
        .getByRole('row', { name: new RegExp(escapeRegExp(reviewTitle)) })
        .first()
        .click()
      const reopened = page.getByRole('dialog')
      await expect(reopened).toBeVisible({ timeout: 60_000 })
      await expectRiskReviewForm(reopened, riskName)
    } finally {
      await deleteReview(ownerApi, reviewId)
      await deleteRisk(ownerApi, riskId)
    }
  })
})

test.describe('control and vendor review sheets: see all fields (ISS-3748)', () => {
  const generalHeading = (sheet: Locator) => sheet.getByRole('heading', { name: 'Reviewing' })

  const flipToAllFieldsAndBack = async (page: Page, sheet: Locator, expectSpecificForm: () => Promise<void>) => {
    await expectSpecificForm()
    await expect(generalHeading(sheet)).toHaveCount(0)

    await slideoutMenuAction(page, sheet, /^See all fields$/)
    await expect(generalHeading(sheet)).toBeVisible({ timeout: 30_000 })

    await slideoutMenuAction(page, sheet, /^Back to review form$/)
    await expectSpecificForm()
    await expect(generalHeading(sheet)).toHaveCount(0)
  }

  const deleteVendor = async (id: string) => {
    await gql(ownerApi, `mutation($id: ID!){ deleteEntity(id: $id){ deletedID } }`, { id })
  }

  test('a control review from the Reviews table flips to all fields and back', async ({ page }) => {
    test.slow()
    const refCode = uniqueName('E2E-REV-FLIP')
    const controlId = await createControl(ownerApi, refCode)
    const reviewId = await createReview(ownerApi, uniqueName('E2E Control Flip Review'), { controlIDs: [controlId] })

    try {
      const sheet = await openControlReview(page, reviewId)
      await flipToAllFieldsAndBack(page, sheet, async () => {
        await expect(sheet.getByText('Reviewed Controls', { exact: true })).toBeVisible({ timeout: 30_000 })
      })
    } finally {
      await deleteReview(ownerApi, reviewId)
      await deleteControl(ownerApi, controlId)
    }
  })

  test('a control review opened from the control page flips to all fields and back', async ({ page }) => {
    test.slow()
    const refCode = uniqueName('E2E-REV-CTLPAGE')
    const controlId = await createControl(ownerApi, refCode)
    const reviewId = await createReview(ownerApi, uniqueName('E2E Control Page Review'), { controlIDs: [controlId] })

    try {
      await page.goto(`/controls/${controlId}?reviewId=${reviewId}`, { waitUntil: 'domcontentloaded', timeout: 180_000 })
      const sheet = page.getByRole('dialog')
      await expect(sheet).toBeVisible({ timeout: 60_000 })
      await flipToAllFieldsAndBack(page, sheet, async () => {
        await expect(sheet.getByText('Reviewed Controls', { exact: true })).toBeVisible({ timeout: 60_000 })
      })
    } finally {
      await deleteReview(ownerApi, reviewId)
      await deleteControl(ownerApi, controlId)
    }
  })

  test('a vendor review from the Reviews table flips to all fields and back', async ({ page }) => {
    test.slow()
    const vendorId = await createVendor(ownerApi, uniqueName('E2E Flip Vendor'))
    const reviewId = await createReview(ownerApi, uniqueName('E2E Vendor Flip Review'), { entityIDs: [vendorId] })

    try {
      const sheet = await openReview(page, reviewId)
      await flipToAllFieldsAndBack(page, sheet, async () => {
        await expect(sheet.getByText('Risk Tier', { exact: true }).first()).toBeVisible({ timeout: 60_000 })
      })
    } finally {
      await deleteReview(ownerApi, reviewId)
      await deleteVendor(vendorId)
    }
  })

  test('a vendor review opened from the vendor Risk Review tab flips to all fields and back', async ({ page }) => {
    test.slow()
    const vendorId = await createVendor(ownerApi, uniqueName('E2E Flip Vendor Tab'))
    const reviewTitle = uniqueName('E2E Vendor Tab Flip Review')
    const reviewId = await createReview(ownerApi, reviewTitle, { entityIDs: [vendorId] })

    try {
      await page.goto(`/registry/vendors/${vendorId}?tab=risk-review`, { waitUntil: 'domcontentloaded', timeout: 180_000 })
      await page
        .getByRole('row', { name: new RegExp(escapeRegExp(reviewTitle)) })
        .first()
        .click({ timeout: 60_000 })
      const sheet = page.getByRole('dialog')
      await expect(sheet).toBeVisible({ timeout: 60_000 })
      await flipToAllFieldsAndBack(page, sheet, async () => {
        await expect(sheet.getByText('Risk Tier', { exact: true }).first()).toBeVisible({ timeout: 60_000 })
      })
    } finally {
      await deleteReview(ownerApi, reviewId)
      await deleteVendor(vendorId)
    }
  })
})

test.describe('exposure — review Type filter (ISS-2748)', () => {
  test('filtering by Control keeps a control review and drops a vendor review', async ({ page }) => {
    test.slow()
    const marker = uniqueName('E2E RevType')
    const refCode = `${marker}-CTL`
    const controlId = await createControl(ownerApi, refCode)
    const vendorId = await createVendor(ownerApi, `${marker} vendor`)

    const controlReviewTitle = `${marker} control review`
    const vendorReviewTitle = `${marker} vendor review`
    const controlReviewId = await createReview(ownerApi, controlReviewTitle, { controlIDs: [controlId] })
    const vendorReviewId = await createReview(ownerApi, vendorReviewTitle, { entityIDs: [vendorId] })

    try {
      await page.goto('/exposure/reviews', { waitUntil: 'domcontentloaded', timeout: 180_000 })
      await expect(page.getByRole('heading', { level: 2, name: /^Reviews$/ })).toBeVisible({ timeout: 30_000 })

      await page.getByPlaceholder(/^Search$/).fill(marker)
      await expect(page.getByRole('cell').filter({ hasText: controlReviewTitle }).first()).toBeVisible({ timeout: 30_000 })
      await expect(page.getByRole('cell').filter({ hasText: vendorReviewTitle }).first()).toBeVisible({ timeout: 30_000 })

      await page.getByRole('button', { name: /^Filter( \d+)?$/ }).click()
      const panel = page.getByRole('menu').last()
      await panel.getByText('Type', { exact: true }).click()

      const controlOption = panel
        .getByRole('option')
        .filter({ hasText: /^Control$/ })
        .first()
      await expect(controlOption).toBeVisible({ timeout: 15_000 })
      await controlOption.click()
      await page.getByRole('button', { name: /^View Results$/ }).click()

      await expect(page.getByRole('cell').filter({ hasText: controlReviewTitle }).first()).toBeVisible({ timeout: 30_000 })
      await expect(page.getByRole('cell').filter({ hasText: vendorReviewTitle })).toHaveCount(0, { timeout: 30_000 })
    } finally {
      await deleteReview(ownerApi, controlReviewId)
      await deleteReview(ownerApi, vendorReviewId)
      await deleteControl(ownerApi, controlId)
    }
  })
})

interface EntityFileIds {
  entity: { files: { edges: Array<{ node: { id: string; name: string | null } }> } }
}

const uploadReviewFile = (reviewId: string, displayName: string) =>
  uploadFileTo(ownerApi, {
    mutationField: 'updateReview',
    inputType: 'UpdateReviewInput',
    payloadField: 'review',
    uploadField: 'reviewFiles',
    metadataField: 'reviewFilesMetadata',
    id: reviewId,
    displayName,
  })

const uploadVendorFile = async (vendorId: string, displayName: string): Promise<string> => {
  await uploadFileTo(ownerApi, {
    mutationField: 'updateEntity',
    inputType: 'UpdateEntityInput',
    payloadField: 'entity',
    uploadField: 'entityFiles',
    metadataField: 'entityFilesMetadata',
    id: vendorId,
    displayName,
  })
  const { entity } = await gqlData<EntityFileIds>(ownerApi, 'entity files', `query($id: ID!){ entity(id: $id){ files { edges { node { id name } } } } }`, { id: vendorId })
  const id = entity.files.edges.find(({ node }) => node.name === displayName)?.node.id
  if (!id) throw new Error(`file ${displayName} is not readable back from vendor ${vendorId}`)
  return id
}

const openExistingFiles = async (page: Page, vendorId: string, reviewTitle: string, search: string): Promise<{ sheet: Locator; dialog: Locator }> => {
  await page.goto(`/registry/vendors/${vendorId}?tab=risk-review`, { waitUntil: 'domcontentloaded', timeout: 180_000 })
  await page.getByRole('cell').filter({ hasText: reviewTitle }).first().click({ timeout: 60_000 })

  const sheet = page.getByRole('dialog').first()
  await slideoutReady(sheet)
  await slideoutEdit(sheet).click()
  await sheet.getByRole('button', { name: /^Add Files$/ }).click({ timeout: 30_000 })

  const dialog = page.getByRole('dialog', { name: 'Add Documents' })
  await expect(dialog.getByRole('button', { name: /^Add$/ })).toBeDisabled({ timeout: 15_000 })
  await dialog.getByRole('tab', { name: 'Existing Files' }).click()
  await dialog.getByPlaceholder('Search files...').fill(search, { timeout: 30_000 })
  return { sheet, dialog }
}

test.describe('vendor review — add existing files (ISS-3826)', () => {
  let vendorId: string
  let reviewId: string
  let reviewTitle: string

  test.beforeEach(async () => {
    reviewTitle = uniqueName('E2E Vendor review files')
    vendorId = await createVendor(ownerApi, uniqueName('E2E Vendor files'))
    reviewId = await createReview(ownerApi, reviewTitle, { entityIDs: [vendorId] })
  })

  test.afterEach(async () => {
    await deleteReview(ownerApi, reviewId)
    await gql(ownerApi, `mutation($id: ID!){ deleteEntity(id: $id){ deletedID } }`, { id: vendorId })
  })

  test('a file already on the vendor is attached to a saved review', async ({ page }) => {
    test.slow()
    const fileName = uniqueName('E2E Vendor Report')
    const fileId = await uploadVendorFile(vendorId, fileName)
    const { sheet, dialog } = await openExistingFiles(page, vendorId, reviewTitle, fileName)

    await dialog.getByRole('row').filter({ hasText: fileName }).first().getByRole('checkbox').first().check({ timeout: 30_000 })

    const reviewUpdate = waitForMutation(page, 'UpdateReview')
    await dialog.getByRole('button', { name: /^Add$/ }).click()
    const response = await reviewUpdate
    expect((await readMutation(response)).errors).toEqual([])
    expect(response.request().postDataJSON().variables.input).toEqual({ addFileIDs: [fileId] })

    await expect(toast(page, 'Documents added')).toBeVisible({ timeout: 30_000 })
    await expect(dialog).toBeHidden({ timeout: 30_000 })
    await expect(sheet.getByRole('row').filter({ hasText: fileName }).first()).toBeVisible({ timeout: 30_000 })
  })

  test('a file already on this review is not offered again', async ({ page }) => {
    test.slow()
    const prefix = uniqueName('E2E Review Files')
    const linked = `${prefix} linked`
    const available = `${prefix} available`
    await uploadReviewFile(reviewId, linked)
    await uploadVendorFile(vendorId, available)

    const { dialog } = await openExistingFiles(page, vendorId, reviewTitle, prefix)

    await expect(dialog.getByRole('row').filter({ hasText: available }).first()).toBeVisible({ timeout: 30_000 })
    await expect(dialog.getByRole('row').filter({ hasText: linked })).toHaveCount(0)
  })
})
