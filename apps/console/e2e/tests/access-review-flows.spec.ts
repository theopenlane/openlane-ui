import type { Page } from '@playwright/test'

import { test, expect } from '../fixtures/auth'
import { createAccessReview, createDirectoryAccount, createReview, deleteDirectoryAccount, deleteReview, getOwnerApi, gql, gqlData, type ApiSession } from '../utils/api'
import { readMutation, waitForMutation } from '../utils/mutations'
import { uniqueName, uniqueRef } from '../utils/unique'
import { openTableCreateOption } from '../utils/tables'

type Directory = { name: string; kept: string; removed: string; accountIds: string[] }

type AccessReviewState = {
  review: {
    status: string
    approved: boolean
    summary: string
    metadata: Record<string, { decision?: string; notes?: string }>
    files: { edges: Array<{ node: { providedFileName: string } }> }
    tasks: { edges: Array<{ node: { title: string } }> }
  }
}

let ownerApi: ApiSession

test.beforeAll(async () => {
  ownerApi = await getOwnerApi()
})

const countActiveIdentityHolders = async (directoryName: string) =>
  (
    await gqlData<{ directoryAccounts: { totalCount: number } }>(ownerApi, 'directory account people', `query($where: DirectoryAccountWhereInput){ directoryAccounts(where: $where){ totalCount } }`, {
      where: { directoryName, hasIdentityHolderWith: [{ isActive: true }] },
    })
  ).directoryAccounts.totalCount

const seedDirectory = async (): Promise<Directory> => {
  const name = uniqueName('E2E Directory')
  const kept = `${uniqueRef('kept').toLowerCase()}@e2e-openlane.dev`
  const removed = `${uniqueRef('removed').toLowerCase()}@e2e-openlane.dev`
  const accountIds = [await createDirectoryAccount(ownerApi, name, 'Kept Account', kept), await createDirectoryAccount(ownerApi, name, 'Removed Account', removed)]
  await expect.poll(() => countActiveIdentityHolders(name), { timeout: 30_000 }).toBe(accountIds.length)
  return { name, kept, removed, accountIds }
}

const removeDirectory = async ({ accountIds }: Directory) => {
  for (const id of accountIds) await deleteDirectoryAccount(ownerApi, id)
}

const readAccessReview = async (id: string) =>
  (
    await gqlData<AccessReviewState>(
      ownerApi,
      'access review',
      `query($id: ID!){ review(id: $id){ status approved summary metadata files { edges { node { providedFileName } } } tasks { edges { node { title } } } } }`,
      { id },
    )
  ).review

const accountRow = (page: Page, email: string) => page.getByRole('row').filter({ hasText: email })

const openAccessReview = async (page: Page, id: string) => {
  await page.goto(`/exposure/reviews/access/${id}`, { waitUntil: 'domcontentloaded', timeout: 180_000 })
  await expect(page.getByText(/ of 2 decided$/)).toBeVisible({ timeout: 60_000 })
}

test.describe('exposure — user access review', () => {
  test('starting a review from a directory creates it and opens the full page', async ({ page }) => {
    test.slow()
    const directory = await seedDirectory()
    let reviewId: string | undefined

    try {
      await page.goto('/exposure/reviews', { waitUntil: 'domcontentloaded', timeout: 180_000 })
      await openTableCreateOption(page, 'review-table-create-user-access-review')
      const dialog = page.getByRole('dialog')
      await dialog.getByRole('combobox', { name: 'Directory' }).click()
      await page.getByPlaceholder('Search directories').fill(directory.name)
      await page.getByRole('option').filter({ hasText: directory.name }).click()

      const pending = waitForMutation(page, 'CreateReview')
      await dialog.getByRole('button', { name: 'Start Review' }).click()
      const response = await pending
      expect((await readMutation(response)).errors).toEqual([])

      const { input } = response.request().postDataJSON().variables
      expect(input).toEqual({
        title: expect.stringMatching(/^Q[1-4] .+ Access Review$/),
        reviewKindName: 'User Access Review',
        source: directory.name,
        status: 'IN_PROGRESS',
        reportedAt: expect.any(String),
        reviewedByUserID: expect.any(String),
        internalOwnerUserID: expect.any(String),
        metadata: { accessReview: { directoryName: directory.name } },
      })
      expect(input.title).toContain(directory.name)

      await page.waitForURL(/\/exposure\/reviews\/access\/[^/?]+$/, { timeout: 60_000 })
      reviewId = new URL(page.url()).pathname.split('/').pop()
      await expect(page.getByText('0 of 2 decided', { exact: true })).toBeVisible({ timeout: 60_000 })
    } finally {
      if (reviewId) await deleteReview(ownerApi, reviewId)
      await removeDirectory(directory)
    }
  })

  test('saving a draft stores each decision by email and restores it after a reload', async ({ page }) => {
    test.slow()
    const directory = await seedDirectory()
    const id = await createAccessReview(ownerApi, uniqueName('E2E Access Review draft'), directory.name)

    try {
      await openAccessReview(page, id)
      await accountRow(page, directory.removed).getByRole('button', { name: 'Change', exact: true }).click()
      await page.getByRole('button', { name: 'Require MFA' }).click()
      await page.getByRole('button', { name: 'Save', exact: true }).click()
      await expect(page.getByText('1 of 2 decided', { exact: true })).toBeVisible()
      await expect(page.getByRole('button', { name: 'Review', exact: true })).toBeDisabled()

      const pending = waitForMutation(page, 'UpdateReview')
      await page.getByRole('button', { name: 'Save as Draft' }).click()
      const response = await pending
      expect((await readMutation(response)).errors).toEqual([])
      expect(response.request().postDataJSON().variables.input.metadata).toEqual({
        accessReview: { directoryName: directory.name },
        [directory.removed]: expect.objectContaining({ decision: 'CHANGE', notes: 'Require MFA' }),
      })

      await openAccessReview(page, id)
      await expect(page.getByText('1 of 2 decided', { exact: true })).toBeVisible({ timeout: 30_000 })
    } finally {
      await deleteReview(ownerApi, id)
      await removeDirectory(directory)
    }
  })

  test('completing a review stores the CSV, one follow-up task and the approval', async ({ page }) => {
    test.slow()
    const directory = await seedDirectory()
    const id = await createAccessReview(ownerApi, uniqueName('E2E Access Review complete'), directory.name)
    let taskId: string | undefined

    try {
      await openAccessReview(page, id)
      await accountRow(page, directory.kept).getByRole('button', { name: 'Keep', exact: true }).click()
      await accountRow(page, directory.removed).getByRole('button', { name: 'Remove', exact: true }).click()
      await expect(page.getByText('2 of 2 decided', { exact: true })).toBeVisible()
      await page.getByRole('button', { name: 'Review', exact: true }).click()
      await expect(page.getByLabel('Summary')).toHaveValue(`Reviewed 2 ${directory.name} accounts: 1 kept, 1 to remove, 0 to change.`, { timeout: 30_000 })

      const pendingTask = waitForMutation(page, 'CreateTask')
      await page.getByRole('button', { name: 'Complete and Approve' }).click()
      const taskResponse = await pendingTask
      expect((await readMutation(taskResponse)).errors).toEqual([])
      taskId = (await taskResponse.json()).data.createTask.task.id
      const { input: taskInput } = taskResponse.request().postDataJSON().variables
      expect(Object.keys(taskInput).sort()).toEqual(['assigneeID', 'details', 'due', 'title'])
      expect(taskInput.details).toContain(directory.removed)
      expect(taskInput.details).not.toContain(directory.kept)

      await expect(page.getByText('Approved', { exact: true })).toBeVisible({ timeout: 60_000 })

      const review = await readAccessReview(id)
      expect(review.status).toBe('COMPLETED')
      expect(review.approved).toBe(true)
      expect(review.metadata[directory.kept].decision).toBe('KEEP')
      expect(review.metadata[directory.removed].decision).toBe('REMOVE')
      expect(review.tasks.edges).toHaveLength(1)
      expect(review.files.edges.map(({ node }) => node.providedFileName)).toEqual([expect.stringMatching(/-access-review-\d{4}-\d{2}-\d{2}\.csv$/)])
    } finally {
      if (taskId) await gql(ownerApi, `mutation($id: ID!){ deleteTask(id: $id){ deletedID } }`, { id: taskId })
      await deleteReview(ownerApi, id)
      await removeDirectory(directory)
    }
  })

  test('the review link opens the full page, and an ordinary review still opens its sheet', async ({ page }) => {
    test.slow()
    const directory = await seedDirectory()
    const accessId = await createAccessReview(ownerApi, uniqueName('E2E Access Review link'), directory.name)
    const ordinaryId = await createReview(ownerApi, uniqueName('E2E Ordinary review'))

    try {
      await page.goto(`/exposure/reviews?id=${accessId}`, { waitUntil: 'domcontentloaded', timeout: 180_000 })
      await page.waitForURL(`**/exposure/reviews/access/${accessId}`, { timeout: 60_000 })

      await page.goto(`/exposure/reviews/access/${ordinaryId}`, { waitUntil: 'domcontentloaded', timeout: 180_000 })
      await page.waitForURL(`**/exposure/reviews?id=${ordinaryId}`, { timeout: 60_000 })
      await expect(page.getByRole('dialog')).toBeVisible({ timeout: 60_000 })
    } finally {
      await deleteReview(ownerApi, accessId)
      await deleteReview(ownerApi, ordinaryId)
      await removeDirectory(directory)
    }
  })
})
