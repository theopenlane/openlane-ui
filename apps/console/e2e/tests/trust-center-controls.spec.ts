import { test, expect } from '../fixtures/auth'
import type { Page, Response } from '@playwright/test'
import { createControl, deleteControl, getDemoApi, getSharedOrgs, gqlData, type ApiSession } from '../utils/api'
import { waitForMutation } from '../utils/mutations'
import { enableModules } from '../utils/system-admin'
import { uniqueName, uniqueRef } from '../utils/unique'

const DOMAIN = 'Access Control'

type TrustCenterControl = { id: string; title: string | null; description: string | null; trustCenterVisibility: string | null }

const inputOf = (response: Response) => response.request().postDataJSON().variables.input

const readTrustCenterControls = async (api: ApiSession, sourceRefCode: string): Promise<TrustCenterControl[]> => {
  const { controls } = await gqlData<{ controls: { edges: Array<{ node: TrustCenterControl }> } }>(
    api,
    'trust center controls',
    `query($where: ControlWhereInput){ controls(where: $where){ edges { node { id title description trustCenterVisibility } } } }`,
    { where: { isTrustCenterControl: true, refCode: `TC-${sourceRefCode}` } },
  )
  return controls.edges.map(({ node }) => node)
}

const createTrustCenterControl = async (api: ApiSession, controlID: string): Promise<string> => {
  const { createTrustCenterControlFromControl } = await gqlData<{ createTrustCenterControlFromControl: { control: { id: string } } }>(
    api,
    'createTrustCenterControlFromControl',
    `mutation($controlID: ID!){ createTrustCenterControlFromControl(controlID: $controlID, trustCenterVisibility: PUBLICLY_VISIBLE){ control { id } } }`,
    { controlID },
  )
  return createTrustCenterControlFromControl.control.id
}

const openYourControls = async (page: Page) => {
  await page.goto('/trust-center/controls?tab=your-controls', { waitUntil: 'domcontentloaded', timeout: 180_000 })
  await expect(page.getByRole('tab', { name: /^Your controls/ })).toHaveAttribute('aria-selected', 'true', { timeout: 90_000 })
}

test.describe('trust-center — public representations as controls (ISS-3675)', () => {
  test.use({ authProfile: 'demo' })

  let api: ApiSession
  const createdIds: string[] = []

  const seedSource = async (extra: Record<string, unknown> = {}) => {
    const refCode = uniqueRef('e2e-tc')
    const title = uniqueName('E2E TC source')
    const id = await createControl(api, refCode, { title, category: DOMAIN, ...extra })
    createdIds.push(id)
    return { id, refCode, title }
  }

  test.beforeAll(async () => {
    api = await getDemoApi()
    const [org] = await getSharedOrgs(api)
    await enableModules(org.id, ['compliance_module', 'trust_center_module'])
  })

  test.afterAll(async () => {
    for (const id of createdIds) await deleteControl(api, id)
  })

  test('publishing a public representation creates a separate trust center control', async ({ page }) => {
    test.slow()
    const source = await seedSource({ publicRepresentation: '<p>Access is <strong>reviewed</strong>.</p>' })
    await openYourControls(page)

    await page.getByRole('button', { name: `Add ${source.title}` }).click()
    await page.getByRole('button', { name: 'Publish', exact: true }).click()

    const create = waitForMutation(page, 'CreateTrustCenterControlFromControl')
    const update = waitForMutation(page, 'UpdateControl')
    await page.getByRole('dialog').getByRole('button', { name: 'Publish', exact: true }).click()

    expect((await create).request().postDataJSON().variables).toEqual({ controlID: source.id, trustCenterVisibility: 'NOT_VISIBLE' })
    expect(inputOf(await update)).toEqual({
      trustCenterVisibility: 'PUBLICLY_VISIBLE',
      implementationStatus: 'IMPLEMENTED',
      description: 'Access is reviewed.',
      clearSubcategory: true,
      clearTags: true,
    })
    await expect(page.getByText('Trust center control selections have been published.', { exact: true })).toBeVisible({ timeout: 30_000 })

    const [published] = await readTrustCenterControls(api, source.refCode)
    createdIds.push(published.id)
    expect(published.trustCenterVisibility).toBe('PUBLICLY_VISIBLE')

    await page.getByRole('tab', { name: /^Published/ }).click()
    await expect(page.getByText(source.title, { exact: true })).toBeVisible({ timeout: 30_000 })
  })

  test('creating a control requires every field and a control to link', async ({ page }) => {
    test.slow()
    const source = await seedSource()
    await seedSource({ publicRepresentation: '<p>Keeps the tab visible.</p>' })
    const title = uniqueName('E2E TC created')
    await openYourControls(page)

    await page.getByRole('button', { name: 'Create control' }).click()
    const dialog = page.getByRole('dialog')
    await dialog.getByRole('button', { name: 'Next' }).click()
    await expect(dialog.getByText('Title is required')).toBeVisible()
    await expect(dialog.getByText('Domain is required')).toBeVisible()

    await dialog.getByLabel(/^Title/).fill(title)
    await dialog.getByLabel(/^Description/).fill('We check every vendor.')
    await dialog.getByRole('combobox').click()
    await page.getByRole('option', { name: DOMAIN, exact: true }).click()
    await dialog.getByRole('button', { name: 'Next' }).click()

    await expect(dialog.getByRole('button', { name: 'Create and publish' })).toBeDisabled()
    await dialog.getByLabel('Search your controls').fill(source.refCode)
    await dialog.getByRole('radio', { name: new RegExp(source.refCode) }).click()

    const create = waitForMutation(page, 'CreateTrustCenterControlFromControl')
    await dialog.getByRole('button', { name: 'Create and publish' }).click()
    expect((await create).request().postDataJSON().variables.controlID).toBe(source.id)
    await expect(page.getByText(`${title} published`, { exact: true })).toBeVisible({ timeout: 30_000 })

    const [created] = await readTrustCenterControls(api, source.refCode)
    createdIds.push(created.id)
    expect(created).toMatchObject({ title, description: 'We check every vendor.', trustCenterVisibility: 'PUBLICLY_VISIBLE' })
  })

  test('editing the trust center text asks whether to update the linked control', async ({ page }) => {
    test.slow()
    const source = await seedSource({ publicRepresentation: '<p>Old text.</p>' })
    const trustCenterControlId = await createTrustCenterControl(api, source.id)
    createdIds.push(trustCenterControlId)
    await openYourControls(page)

    await page.getByRole('button', { name: `Edit ${source.title}` }).click()
    await page.getByLabel(/^Description/).fill('New text.')
    await page.getByRole('button', { name: 'Save', exact: true }).click()

    await expect(page.getByRole('heading', { name: 'Update the linked control too?' })).toBeVisible()
    const update = waitForMutation(page, 'UpdateControl')
    await page.getByRole('button', { name: 'Only the trust center' }).click()

    const { updateControlId, input } = (await update).request().postDataJSON().variables
    expect(updateControlId).toBe(trustCenterControlId)
    expect(input).toEqual({ description: 'New text.' })
    await expect(page.getByText('Control updated', { exact: true })).toBeVisible({ timeout: 30_000 })
  })

  test('deleting a trust center control removes its link and puts the source back in Your controls', async ({ page }) => {
    test.slow()
    const source = await seedSource({ publicRepresentation: '<p>Delete me.</p>' })
    const trustCenterControlId = await createTrustCenterControl(api, source.id)
    createdIds.push(trustCenterControlId)
    await openYourControls(page)

    await expect(page.getByRole('link', { name: new RegExp(source.refCode) })).toHaveAttribute('href', `/controls/${source.id}`)
    await page.getByRole('button', { name: `Delete ${source.title}` }).click()
    const dialog = page.getByRole('alertdialog')
    await expect(dialog).toContainText('and its public representation are kept')

    const unlink = waitForMutation(page, 'DeleteMappedControl')
    const remove = waitForMutation(page, 'DeleteControl')
    await dialog.getByRole('button', { name: 'Delete', exact: true }).click()
    expect((await unlink).request().postDataJSON().variables.deleteMappedControlId).toBeTruthy()
    expect((await remove).request().postDataJSON().variables).toEqual({ deleteControlId: trustCenterControlId })
    await expect(page.getByText('Control deleted', { exact: true })).toBeVisible({ timeout: 30_000 })
    createdIds.splice(createdIds.indexOf(trustCenterControlId), 1)

    await expect(page.getByRole('button', { name: `Add ${source.title}` })).toBeVisible({ timeout: 30_000 })
    expect(await readTrustCenterControls(api, source.refCode)).toEqual([])
  })

  test('clearing the public representation offers to take the control off the trust center', async ({ page }) => {
    test.slow()
    const source = await seedSource({ publicRepresentation: '<p>Remove me.</p>' })
    createdIds.push(await createTrustCenterControl(api, source.id))

    await page.goto(`/controls/${source.id}`, { waitUntil: 'domcontentloaded', timeout: 180_000 })
    await page.getByRole('button', { name: 'Edit control' }).click()
    const editor = page.locator('[data-slate-editor="true"][contenteditable="true"]').filter({ hasText: 'Remove me.' })
    await expect(async () => {
      await editor.getByText('Remove me.').click()
      await expect(editor).toBeFocused()
      await page.keyboard.press('ControlOrMeta+A')
      await page.keyboard.press('Backspace')
      await expect(page.getByText('Remove me.')).toHaveCount(0, { timeout: 1000 })
    }).toPass({ timeout: 30_000 })
    await page.getByRole('button', { name: /^Save/ }).click()

    await expect(page.getByRole('heading', { name: 'Remove it from the trust center too?' })).toBeVisible({ timeout: 30_000 })
    await page.getByRole('button', { name: 'Remove from trust center' }).click()

    await expect.poll(async () => (await readTrustCenterControls(api, source.refCode))[0]?.trustCenterVisibility, { timeout: 30_000 }).toBe('NOT_VISIBLE')
  })
})
