import { test, expect } from '../fixtures/auth'
import { createControl, createRisk, createTask, deleteRisk, getOwnerApi, gql, readField, type ApiSession } from '../utils/api'
import { uniqueName, uniqueRef } from '../utils/unique'
import { dragTo } from '../utils/dragdrop'
import { readMutation, toast, waitForMutation } from '../utils/mutations'
import { slideoutEdit, slideoutMenuAction } from '../utils/slideout'
import { linkObject, openCreateTaskDialog } from '../utils/tasks'

const escapeRegExp = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

let ownerApi: ApiSession
let taskId: string
let originalTitle: string

test.beforeAll(async () => {
  ownerApi = await getOwnerApi()
  originalTitle = uniqueName('E2E Task lifecycle')
  taskId = await createTask(ownerApi, originalTitle)
})

test.afterAll(async () => {
  if (!taskId) return
  await gql(ownerApi, `mutation($ids: [ID!]!){ deleteBulkTask(ids: $ids){ deletedIDs } }`, { ids: [taskId] })
})

test('a seeded task can be found by search and deleted from its detail sheet', async ({ page }) => {
  test.slow()

  await page.goto('/automation/tasks', { waitUntil: 'domcontentloaded', timeout: 180_000 })
  await expect(page.getByRole('heading', { level: 2, name: /^Tasks$/ })).toBeVisible({ timeout: 30_000 })

  const search = page.getByPlaceholder(/^Search$/)
  await search.fill(originalTitle)

  const originalRow = page.getByRole('row', { name: new RegExp(escapeRegExp(originalTitle)) })
  await expect(originalRow).toBeVisible({ timeout: 20_000 })
  await originalRow.getByRole('cell').filter({ hasText: originalTitle }).first().click()

  const sheet = page.getByRole('dialog')
  await expect(sheet).toBeVisible({ timeout: 20_000 })
  await slideoutMenuAction(page, sheet, /^Delete$/)

  const confirmation = page.getByRole('alertdialog')
  await expect(confirmation.getByRole('heading', { name: /^Delete Task$/ })).toBeVisible({ timeout: 15_000 })

  const confirmDelete = confirmation
    .getByRole('button')
    .filter({ hasText: /^Delete$/ })
    .first()
  await expect(confirmDelete).toBeEnabled({ timeout: 15_000 })
  await confirmDelete.dispatchEvent('click')

  await expect(sheet).toBeHidden({ timeout: 30_000 })
  await page.getByPlaceholder(/^Search$/).fill(originalTitle)
  await expect(page.getByRole('row', { name: new RegExp(escapeRegExp(originalTitle)) })).toHaveCount(0, { timeout: 20_000 })
})

test.describe('tasks — board drag and drop (ISS-2790)', () => {
  test('dragging a card into another column moves the task to that status', async ({ page }) => {
    test.slow()
    const title = uniqueName('E2E Task board move')
    const id = await createTask(ownerApi, title)

    try {
      await page.goto('/automation/tasks', { waitUntil: 'domcontentloaded', timeout: 180_000 })
      await expect(page.getByRole('heading', { level: 2, name: /^Tasks$/ })).toBeVisible({ timeout: 30_000 })

      await page.getByRole('button', { name: 'Board view' }).click()
      await page.getByPlaceholder(/^Search$/).fill(title)

      const card = page.getByRole('button', { name: title, exact: true })
      await expect(card).toBeVisible({ timeout: 60_000 })

      const target = page.getByText('In Progress', { exact: true }).first()
      await expect(target).toBeVisible({ timeout: 30_000 })

      const moved = toast(page, `${title} moved to In Progress.`)

      await expect(async () => {
        await dragTo(page, card, target)
        await expect(moved).toBeVisible({ timeout: 10_000 })
      }).toPass({ timeout: 90_000 })
      await expect.poll(async () => readField(ownerApi, 'task', id, 'status'), { timeout: 60_000 }).toBe('IN_PROGRESS')
    } finally {
      await gql(ownerApi, `mutation($ids: [ID!]!){ deleteBulkTask(ids: $ids){ deletedIDs } }`, { ids: [id] })
    }
  })
})

test.describe('tasks — linked objects (ISS-3711)', () => {
  let riskId: string
  let riskName: string

  test.beforeAll(async () => {
    riskName = uniqueName('E2E Task linked risk')
    riskId = await createRisk(ownerApi, riskName)
  })

  test.afterAll(async () => {
    if (riskId) await deleteRisk(ownerApi, riskId)
  })

  const deleteTask = (id: string) => gql(ownerApi, `mutation($ids: [ID!]!){ deleteBulkTask(ids: $ids){ deletedIDs } }`, { ids: [id] })

  test('a risk linked in the create dialog is sent with the new task', async ({ page }) => {
    test.slow()
    const title = uniqueName('E2E Task create linked')
    let createdId: string | undefined

    try {
      await page.goto('/automation/tasks', { waitUntil: 'domcontentloaded', timeout: 180_000 })
      await openCreateTaskDialog(page)
      const dialog = page.getByRole('dialog', { name: 'Create a new Task' })
      await dialog.getByLabel('Title').fill(title)
      await expect(dialog.getByText('No objects linked yet')).toBeVisible()

      await linkObject(page, dialog, /^Risks/, riskName)
      await expect(dialog.getByRole('listitem').filter({ hasText: riskName })).toBeVisible({ timeout: 30_000 })

      const pending = waitForMutation(page, 'CreateTask')
      await dialog.getByRole('button', { name: 'Create task' }).click()
      const response = await pending
      expect((await readMutation(response)).errors).toEqual([])
      createdId = (await response.json()).data.createTask.task.id
      expect(response.request().postDataJSON().variables.input).toMatchObject({ title, riskIDs: [riskId] })
    } finally {
      if (createdId) await deleteTask(createdId)
    }
  })

  test('staged links in the detail sheet are guarded on close and saved as add and remove keys only', async ({ page }) => {
    test.slow()
    const title = uniqueName('E2E Task edit linked')
    const refCode = uniqueRef('E2E-TASK-LINK')
    const controlId = await createControl(ownerApi, refCode)
    const id = await createTask(ownerApi, title, { controlIDs: [controlId] })

    try {
      await page.goto(`/automation/tasks?id=${id}`, { waitUntil: 'domcontentloaded', timeout: 180_000 })
      const sheet = page.getByRole('dialog').filter({ hasText: title })
      await expect(sheet.getByText(title).first()).toBeVisible({ timeout: 30_000 })
      await slideoutEdit(sheet).click()

      await sheet.getByRole('button', { name: `Remove ${refCode}` }).click({ timeout: 30_000 })
      await expect(sheet.getByRole('button', { name: `Remove ${refCode}` })).toHaveCount(0)

      await page.keyboard.press('Escape')
      const discardPrompt = page.getByRole('alertdialog')
      await expect(discardPrompt).toBeVisible({ timeout: 15_000 })
      await discardPrompt.getByRole('button', { name: 'Cancel' }).click()
      await expect(discardPrompt).toBeHidden()

      await linkObject(page, sheet, /^Risks/, riskName)
      await expect(sheet.getByRole('listitem').filter({ hasText: riskName })).toBeVisible({ timeout: 30_000 })

      const pending = waitForMutation(page, 'UpdateTask')
      await sheet.getByRole('button', { name: /^Save( Changes)?$/ }).click()
      const response = await pending
      expect((await readMutation(response)).errors).toEqual([])
      expect(response.request().postDataJSON().variables.input).toEqual({ addRiskIDs: [riskId], removeControlIDs: [controlId] })
      await expect(sheet.getByText(riskName).first()).toBeVisible({ timeout: 30_000 })
    } finally {
      await deleteTask(id)
      await gql(ownerApi, `mutation($id: ID!){ deleteControl(id: $id){ deletedID } }`, { id: controlId })
    }
  })
})
