import { defineConfig, devices } from '@playwright/test'

import baseConfig from './playwright.config'

export default defineConfig({
  ...baseConfig,
  globalSetup: undefined,
  projects: [{ name: 'stripe-sandbox', testMatch: ['**/billing-stripe-sandbox.spec.ts', '**/billing-stripe-lifecycle.spec.ts'], use: { ...devices['Desktop Chrome'] } }],
})
