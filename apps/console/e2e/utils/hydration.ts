import { expect, type Locator } from '@playwright/test'

export const waitForHydration = async (control: Locator): Promise<void> => {
  await expect.poll(() => control.evaluate((node) => Object.keys(node).some((key) => key.startsWith('__reactProps$'))), { timeout: 15_000 }).toBe(true)
}
