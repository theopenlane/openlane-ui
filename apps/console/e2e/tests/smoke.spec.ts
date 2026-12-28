import { expect, test } from '@playwright/test'

test('smoke — login page renders', async ({ page }) => {
  await page.goto('/login')
  await expect(page).toHaveURL(/\/login/)
})

// TEMPORARY, remove before merge
test('smoke — fails on the first job attempt only', () => {
  // eslint-disable-next-line turbo/no-undeclared-env-vars
  expect(Number(process.env.BUILDKITE_RETRY_COUNT || 0)).toBeGreaterThan(0)
})
