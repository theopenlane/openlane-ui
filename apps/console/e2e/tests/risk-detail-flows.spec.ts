import type { Page } from '@playwright/test'

import { test, expect } from '../fixtures/auth'
import { createRisk, getOwnerApi, gql, type ApiSession } from '../utils/api'
import { uniqueName } from '../utils/unique'
import { waitForMutation } from '../utils/mutations'

const escapeRegExp = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

const deleteRisk = async (sess: ApiSession, id: string): Promise<void> => {
  await gql(sess, `mutation($id: ID!){ deleteRisk(id: $id){ deletedID } }`, { id })
}

const openRisk = async (page: Page, id: string, name: string, tab?: string) => {
  await page.goto(`/exposure/risks/${id}${tab ? `?tab=${tab}` : ''}`, { waitUntil: 'domcontentloaded', timeout: 180_000 })
  await expect(page.getByRole('heading', { name: new RegExp(escapeRegExp(name)) }).first()).toBeVisible({ timeout: 60_000 })
}

const openRiskScoring = (page: Page, id: string, name: string) => openRisk(page, id, name, 'risk-review')

const scoreBadge = (page: Page, label: string) => page.getByRole('img', { name: label, exact: true }).first()

const pickInherentCell = async (page: Page, cellLabel: string): Promise<void> => {
  const cell = page.getByRole('button', { name: cellLabel, exact: true })
  await expect(cell).toBeVisible({ timeout: 30_000 })
  await cell.click()
  await expect(cell).toHaveAttribute('aria-pressed', 'true')
}

const runQuickAction = async (page: Page, label: string): Promise<void> => {
  const direct = page.getByRole('button', { name: label, exact: true })
  if (await direct.isVisible().catch(() => false)) {
    await direct.click()
    return
  }
  await page.getByRole('button', { name: 'More quick actions' }).click()
  await page.getByRole('button', { name: label, exact: true }).click()
}

let ownerApi: ApiSession

test.beforeAll(async () => {
  ownerApi = await getOwnerApi()
})

test.describe('exposure — risk scoring grid', () => {
  test('a cell picked in edit mode survives a reload', async ({ page }) => {
    test.slow()
    const name = uniqueName('E2E Risk score')
    const id = await createRisk(ownerApi, name, { impact: 'HIGH', likelihood: 'UNLIKELY' })

    try {
      await openRiskScoring(page, id, name)
      await expect(scoreBadge(page, 'Risk score 4, Low')).toBeVisible({ timeout: 30_000 })
      await page.getByRole('button', { name: 'Edit risk', exact: true }).click()

      await pickInherentCell(page, 'Impact Critical, likelihood Likely: score 10')
      const update = waitForMutation(page, 'UpdateRisk')
      await page.getByRole('button', { name: /^Save( Changes)?$/ }).click()
      expect((await update).request().postDataJSON().variables.input).toEqual({ impact: 'CRITICAL', likelihood: 'LIKELY' })
      await expect(page.getByText('Risk updated', { exact: true }).first()).toBeVisible({ timeout: 30_000 })

      await openRiskScoring(page, id, name)
      await expect(scoreBadge(page, 'Risk score 10, Medium')).toBeVisible({ timeout: 30_000 })
    } finally {
      await deleteRisk(ownerApi, id)
    }
  })

  test('Cancel discards an unsaved cell pick', async ({ page }) => {
    test.slow()
    const name = uniqueName('E2E Risk cancel')
    const id = await createRisk(ownerApi, name, { impact: 'HIGH', likelihood: 'UNLIKELY' })

    try {
      await openRiskScoring(page, id, name)
      await page.getByRole('button', { name: 'Edit risk', exact: true }).click()

      await pickInherentCell(page, 'Impact Critical, likelihood Almost Certain: score 20')
      await page.getByRole('button', { name: /^Cancel$/ }).click()
      await expect(page.getByRole('button', { name: 'Edit risk', exact: true })).toBeVisible({ timeout: 30_000 })
      await expect(page.getByRole('img', { name: 'Impact High, likelihood Unlikely: score 4 (selected)', exact: true })).toBeVisible()

      await openRiskScoring(page, id, name)
      await expect(scoreBadge(page, 'Risk score 4, Low')).toBeVisible({ timeout: 30_000 })
    } finally {
      await deleteRisk(ownerApi, id)
    }
  })
})

test.describe('exposure — risk quick actions', () => {
  test('Mark as Remediated moves the risk to Mitigated', async ({ page }) => {
    test.slow()
    const name = uniqueName('E2E Risk remediate')
    const id = await createRisk(ownerApi, name)

    try {
      await openRisk(page, id, name)
      await runQuickAction(page, 'Mark as Remediated')

      await expect(page.getByText('Risk updated', { exact: true }).first()).toBeVisible({ timeout: 30_000 })

      await openRisk(page, id, name)
      await expect(page.getByText('Mitigated', { exact: true }).first()).toBeVisible({ timeout: 30_000 })
    } finally {
      await deleteRisk(ownerApi, id)
    }
  })
})
