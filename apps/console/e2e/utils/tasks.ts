import { expect, type Locator, type Page } from '@playwright/test'

export const openCreateTaskDialog = async (page: Page): Promise<Locator> => {
  const trigger = page
    .getByRole('main')
    .getByRole('button', { name: /^create$/i })
    .first()
  await expect(trigger).toBeVisible({ timeout: 30_000 })
  await trigger.click()

  await page.getByRole('menuitem', { name: /^From Scratch$/i }).click()

  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible({ timeout: 10_000 })
  return dialog
}

export const linkObject = async (page: Page, scope: Locator, railName: RegExp, objectName: string): Promise<void> => {
  await scope.getByRole('button', { name: 'Link Object' }).click()

  const picker = page.getByRole('dialog', { name: 'Associate Related Objects' })
  await picker.getByRole('navigation', { name: 'Object types' }).getByRole('button', { name: railName }).click()
  await picker.getByPlaceholder(/^Search by/).fill(objectName)
  await picker.getByRole('row').filter({ hasText: objectName }).getByRole('checkbox').check({ timeout: 30_000 })
  await picker.getByRole('button', { name: /^Save( Changes)?$/ }).click()
  await expect(picker).toBeHidden({ timeout: 30_000 })
}
