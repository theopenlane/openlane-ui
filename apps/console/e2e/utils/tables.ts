import type { Locator, Page } from '@playwright/test'

type RecordRole = 'row' | 'cell'

const recordsWithText = (page: Page, role: RecordRole, text: string): Locator => page.getByRole(role).filter({ hasText: text, hasNot: page.getByRole('status') })

export const dataRows = (page: Page, text: string): Locator => recordsWithText(page, 'row', text)

export const dataCells = (page: Page, text: string): Locator => recordsWithText(page, 'cell', text)

export const openTableCreateOption = async (page: Page, optionTestId: string): Promise<void> => {
  await page
    .getByRole('button', { name: /^Create$/ })
    .first()
    .click({ timeout: 60_000 })
  await page.getByTestId(optionTestId).click({ timeout: 15_000 })
}
