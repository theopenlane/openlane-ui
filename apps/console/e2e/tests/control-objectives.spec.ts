import type { Locator, Page } from '@playwright/test'

import { test, expect, readManifest } from '../fixtures/auth'
import { getOwnerApi, gqlData, type ApiSession } from '../utils/api'
import { readMutation, waitForMutation } from '../utils/mutations'
import { uniqueName } from '../utils/unique'

type UpdateObjectiveBody = { variables: { updateControlObjectiveId: string; input: Record<string, string> } }

type DeleteObjectiveBody = { variables: { deleteControlObjectiveId: string } }

const toast = (page: Page, title: string) => page.getByText(title, { exact: true })

let ownerApi: ApiSession

const findObjectiveId = async (name: string): Promise<string | undefined> => {
  const data = await gqlData<{ controlObjectives: { edges: Array<{ node: { id: string } }> } }>(
    ownerApi,
    'controlObjectives lookup',
    `query($n: String!){ controlObjectives(where: { name: $n }, first: 1){ edges { node { id } } } }`,
    { n: name },
  )
  return data.controlObjectives.edges[0]?.node.id
}

const openObjectives = async (page: Page) => {
  const { sharedControlId } = readManifest()
  await page.goto(`/controls/${sharedControlId}/control-objectives`, { waitUntil: 'domcontentloaded', timeout: 180_000 })
  await expect(page.getByRole('heading', { name: 'Control Objectives' })).toBeVisible({ timeout: 60_000 })
}

const objectiveSheet = (page: Page): Locator => page.getByRole('dialog')

const openCreateSheet = async (page: Page): Promise<Locator> => {
  const sheet = objectiveSheet(page)

  await expect(async () => {
    if (!(await sheet.isVisible().catch(() => false))) {
      await page
        .getByRole('button', { name: /^Create$/ })
        .first()
        .click()
    }
    await expect(sheet.getByRole('button', { name: /^Create$/ })).toBeVisible({ timeout: 5_000 })
  }).toPass({ timeout: 60_000 })

  return sheet
}

const objectiveActions = (page: Page, name: string): Locator => page.getByRole('button', { name: `Objective actions for ${name}`, exact: true })

const createObjective = async (page: Page, name: string) => {
  const sheet = await openCreateSheet(page)
  await sheet.getByRole('textbox').first().fill(name)
  await sheet.getByRole('button', { name: /^Create$/ }).click()
  await expect.poll(async () => Boolean(await findObjectiveId(name)), { timeout: 60_000 }).toBe(true)
  await expect(objectiveActions(page, name)).toBeVisible({ timeout: 30_000 })
}

const openObjectiveAction = async (page: Page, name: string, action: 'Edit' | 'Delete') => {
  const trigger = objectiveActions(page, name)
  const item = page.getByRole('button', { name: action, exact: true })

  await expect(async () => {
    if (!(await item.isVisible().catch(() => false))) await trigger.click()
    await item.click({ timeout: 5_000 })
  }).toPass({ timeout: 45_000 })
}

test.describe('controls — control objectives (seeded control)', () => {
  test.describe.configure({ mode: 'serial' })

  test.beforeAll(async () => {
    ownerApi = await getOwnerApi()
  })

  test('creating an objective without a name surfaces the required-field error', async ({ page }) => {
    test.slow()
    await openObjectives(page)

    const sheet = await openCreateSheet(page)
    await sheet.getByRole('button', { name: /^Create$/ }).click()

    await expect(page.getByText('Name is required')).toBeVisible({ timeout: 15_000 })
    await expect(toast(page, 'Control Objective created')).toBeHidden()
  })

  test('an objective can be created, renamed and deleted', async ({ page }) => {
    test.slow()
    await openObjectives(page)

    const name = uniqueName('E2E Objective')
    await createObjective(page, name)
    const objectiveId = await findObjectiveId(name)
    expect(objectiveId).toBeTruthy()

    await openObjectiveAction(page, name, 'Edit')
    const sheet = objectiveSheet(page)
    await expect(sheet.getByRole('textbox').first()).toHaveValue(name, { timeout: 30_000 })

    const renamed = `${name} revised`
    await sheet.getByRole('textbox').first().fill(renamed)
    const update = waitForMutation(page, 'UpdateControlObjective')
    await sheet.getByRole('button', { name: /^Save( Changes)?$/ }).click()
    const updateResponse = await update
    expect((await readMutation(updateResponse)).errors).toEqual([])
    const { updateControlObjectiveId, input } = (updateResponse.request().postDataJSON() as UpdateObjectiveBody).variables
    expect(updateControlObjectiveId).toBe(objectiveId)
    expect(input.name).toBe(renamed)
    expect(Object.keys(input).filter((key) => key !== 'RevisionBump')).toEqual(['name'])
    await expect.poll(async () => findObjectiveId(renamed), { timeout: 60_000 }).toBe(objectiveId)
    await expect(objectiveActions(page, renamed)).toBeVisible({ timeout: 30_000 })

    await openObjectiveAction(page, renamed, 'Edit')
    await expect(objectiveSheet(page).getByRole('textbox').first()).toHaveValue(renamed, { timeout: 30_000 })
    await objectiveSheet(page)
      .getByRole('button', { name: /^Cancel$/ })
      .click()

    const remove = waitForMutation(page, 'DeleteControlObjective')
    await openObjectiveAction(page, renamed, 'Delete')
    const deleteResponse = await remove
    expect((await readMutation(deleteResponse)).errors).toEqual([])
    expect((deleteResponse.request().postDataJSON() as DeleteObjectiveBody).variables.deleteControlObjectiveId).toBe(objectiveId)
    await expect.poll(async () => findObjectiveId(renamed), { timeout: 60_000 }).toBeUndefined()
  })

  test('a new objective defaults to Draft status and a user-defined source', async ({ page }) => {
    test.slow()
    await openObjectives(page)

    const sheet = await openCreateSheet(page)
    await expect(sheet.getByRole('combobox').filter({ hasText: 'Draft' })).toBeVisible({ timeout: 15_000 })
    await expect(sheet.getByRole('combobox').filter({ hasText: 'User Defined' })).toBeVisible({ timeout: 15_000 })
  })
})
