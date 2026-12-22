import AxeBuilder from '@axe-core/playwright'
import { expect, type Locator, type Page, type TestInfo } from '@playwright/test'

export const A11Y_TAG = '@a11y'

const WCAG_AA_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']

export const COLOR_SCHEMES = ['light', 'dark'] as const

type AxeResults = Awaited<ReturnType<AxeBuilder['analyze']>>

type AxeViolation = AxeResults['violations'][number]

export type ReadyLocator = (page: Page) => Locator

export type ScannedRoute = { path: string; ready?: ReadyLocator }

const MAX_TARGETS_PER_RULE = 5

const describeViolation = (violation: AxeViolation): string => {
  const targets = violation.nodes.slice(0, MAX_TARGETS_PER_RULE).map((node) => node.target.join(' '))
  const more = violation.nodes.length > MAX_TARGETS_PER_RULE ? ` (+${violation.nodes.length - MAX_TARGETS_PER_RULE} more)` : ''
  return `[${violation.impact ?? 'unknown'}] ${violation.id}: ${violation.help} — ${violation.nodes.length} node(s): ${targets.join(', ')}${more}`
}

export const heading =
  (name: RegExp): ReadyLocator =>
  (page) =>
    page.getByRole('heading', { name }).first()

export const dashboardWelcome: ReadyLocator = (page) => page.getByText(/^Welcome, \S.*!$/)

const firstHeading: ReadyLocator = (page) => page.getByRole('heading').filter({ visible: true }).first()

const LOADING_INDICATORS = '.animate-custom-pulse, [aria-busy="true"]'

const LOADING_TEXT = /^\s*Loading\b.*(\.\.\.|…)\s*$/

const QUIET_POLLS_REQUIRED = 3

const QUIET_POLL_INTERVAL_MS = 250

export const waitForLoadingToFinish = async (page: Page): Promise<void> => {
  const loading = page.locator(LOADING_INDICATORS).or(page.getByText(LOADING_TEXT)).filter({ visible: true })
  let quietPolls = 0
  await expect
    .poll(
      async () => {
        quietPolls = (await loading.count()) === 0 ? quietPolls + 1 : 0
        return quietPolls
      },
      { timeout: 30_000, intervals: [QUIET_POLL_INTERVAL_MS] }, // 30s
    )
    .toBeGreaterThanOrEqual(QUIET_POLLS_REQUIRED)
}

const TITLE_GRACE_MS = 15_000 // 15s

const TITLE_POLL_MS = 250

const waitForTitleGrace = async (page: Page): Promise<void> => {
  const deadline = Date.now() + TITLE_GRACE_MS
  while (Date.now() < deadline && (await page.title()).trim() === '') {
    await page.waitForTimeout(TITLE_POLL_MS)
  }
}

export const waitForPageToSettle = async (page: Page, ready: ReadyLocator = firstHeading): Promise<void> => {
  await expect(ready(page)).toBeVisible({ timeout: 60_000 }) // 1min
  await waitForTitleGrace(page)
  await waitForLoadingToFinish(page)
}

const MAX_SCAN_ATTEMPTS = 3

type LoadingWatch = { observer: MutationObserver; sawLoading: boolean }

type LoadingWatchWindow = Window & { __a11yLoadingWatch?: LoadingWatch }

type LoadingWatchArgs = { scope: string | null; selector: string; textPattern: string }

const startLoadingWatch = (page: Page, scope?: string): Promise<void> =>
  page.evaluate(
    ({ scope: watchScope, selector, textPattern }: LoadingWatchArgs) => {
      const win = window as LoadingWatchWindow
      win.__a11yLoadingWatch?.observer.disconnect()
      const root = (watchScope && document.querySelector(watchScope)) || document.body
      const loadingText = new RegExp(textPattern)
      const isShown = (el: Element) => el.checkVisibility({ visibilityProperty: true })
      const hasVisibleLoading = () => {
        if (Array.from(root.querySelectorAll(selector)).some(isShown)) return true
        const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
        for (let node = walker.nextNode(); node; node = walker.nextNode()) {
          const parent = node.parentElement
          if (parent && loadingText.test(parent.textContent ?? '') && isShown(parent)) return true
        }
        return false
      }
      const watch: LoadingWatch = {
        sawLoading: hasVisibleLoading(),
        observer: new MutationObserver(() => {
          if (!watch.sawLoading && hasVisibleLoading()) watch.sawLoading = true
        }),
      }
      watch.observer.observe(root, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['class', 'aria-busy', 'style', 'hidden'] })
      win.__a11yLoadingWatch = watch
    },
    { scope: scope ?? null, selector: LOADING_INDICATORS, textPattern: LOADING_TEXT.source },
  )

const stopLoadingWatch = (page: Page): Promise<boolean> =>
  page.evaluate(() => {
    const watch = (window as LoadingWatchWindow).__a11yLoadingWatch
    if (!watch) return true
    watch.observer.disconnect()
    delete (window as LoadingWatchWindow).__a11yLoadingWatch
    return watch.sawLoading
  })

const FREEZE_MOTION_CSS = '*, *::before, *::after { transition: none !important; animation: none !important; }'

export const expectNoA11yViolations = async (page: Page, testInfo: TestInfo, include?: string): Promise<void> => {
  await page.addStyleTag({ content: FREEZE_MOTION_CSS })
  const builder = new AxeBuilder({ page }).withTags(WCAG_AA_TAGS).setLegacyMode()
  const scan = include ? builder.include(include) : builder

  let violations: AxeViolation[] = []
  let settledScan = false
  for (let attempt = 1; attempt <= MAX_SCAN_ATTEMPTS && !settledScan; attempt++) {
    await startLoadingWatch(page, include)
    try {
      violations = (await scan.analyze()).violations
    } finally {
      settledScan = !(await stopLoadingWatch(page))
    }

    if (violations.length > 0) {
      await testInfo.attach(`axe-violations-attempt-${attempt}.json`, { body: JSON.stringify(violations, null, 2), contentType: 'application/json' })
    }

    if (!settledScan && attempt < MAX_SCAN_ATTEMPTS) await waitForLoadingToFinish(page)
  }

  expect(violations.map(describeViolation), `axe found WCAG 2.2 AA violations on ${page.url()}`).toEqual([])
  expect(settledScan, `page kept loading during every axe scan of ${page.url()}`).toBe(true)
}
