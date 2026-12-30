import { expect, test, type Page } from '@playwright/test'

import { createSharedOrg, getSelf, loginViaApi, openJoinRequests, requestToJoin, setDefaultOrg } from '../utils/api'
import { PASSWORD } from '../utils/constants'
import { loginViaForm } from '../utils/login'
import { waitForMutation } from '../utils/mutations'
import { completeOnboarding, companyNameInput, setUpOrganizationButton } from '../utils/onboarding'
import { registerAndVerify } from '../utils/registerUser'
import { uniqueName } from '../utils/unique'

const PENDING_LABEL = 'Invitation or request pending'
const cardHeading = (page: Page) => page.getByRole('heading', { name: 'Your teammates might already be in Openlane' })

const uniqueDomain = (): string =>
  `${uniqueName('join')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')}.invalid`

const seedDiscoverableOrg = async () => {
  const domain = uniqueDomain()
  const ownerEmail = `owner@${domain}`
  await registerAndVerify({ email: ownerEmail })
  const session = await loginViaApi(ownerEmail)
  const { settingId } = await getSelf(session)
  const orgName = uniqueName('Join Org')
  const orgId = await createSharedOrg(session, orgName)
  await setDefaultOrg(session, settingId, orgId)
  await openJoinRequests(await loginViaApi(ownerEmail), orgId, domain)
  return { domain, ownerEmail, orgId, orgName }
}

const seedRequester = async (domain: string, name: string): Promise<string> => {
  const email = `${name}@${domain}`
  await registerAndVerify({ email })
  return email
}

const chooseInviteAction = async (page: Page, email: string, action: string): Promise<void> => {
  await page.getByRole('row').filter({ hasText: email }).getByTestId('invite-actions-trigger').click()
  await page.getByRole('menuitem', { name: action }).click()
}

test.describe('join requests', () => {
  test('a new user on a discoverable domain asks to join instead of creating an organization', async ({ page }) => {
    test.slow()
    const { domain, orgId, orgName } = await seedDiscoverableOrg()
    const email = await seedRequester(domain, 'member')
    await loginViaForm(page, email, PASSWORD)

    await expect(cardHeading(page)).toBeVisible({ timeout: 30_000 })
    await expect(page.getByText(orgName)).toBeVisible()
    await expect(companyNameInput(page)).toHaveCount(0)

    const pendingRequest = page.waitForRequest((request) => request.method() === 'POST' && new URL(request.url()).pathname === '/api/join-requests')
    await page.getByRole('button', { name: 'Request to Join' }).click()
    expect((await pendingRequest).postDataJSON()).toEqual({ organization_id: orgId })
    await expect(page.getByText(PENDING_LABEL)).toBeVisible()

    await page.reload()
    await expect(page.getByText(PENDING_LABEL)).toBeVisible({ timeout: 30_000 })
    await expect(page.getByRole('button', { name: 'Request to Join' })).toHaveCount(0)
  })

  test('the join card still leads to the full wizard', async ({ page }) => {
    test.slow()
    const { domain } = await seedDiscoverableOrg()
    const email = await seedRequester(domain, 'founder')
    await loginViaForm(page, email, PASSWORD)

    await expect(setUpOrganizationButton(page)).toBeVisible({ timeout: 30_000 })
    await completeOnboarding(page, { companyName: uniqueName('Wizard Org') })

    await expect(page).toHaveURL(/\/dashboard/)
  })

  test('an admin approves one request, declines another, and both move to Invite History', async ({ page }) => {
    test.slow()
    const { domain, ownerEmail, orgId } = await seedDiscoverableOrg()
    const approved = await seedRequester(domain, 'approved')
    const declined = await seedRequester(domain, 'declined')
    expect(await requestToJoin(await loginViaApi(approved), orgId)).toBe(true)
    expect(await requestToJoin(await loginViaApi(declined), orgId)).toBe(true)

    await loginViaForm(page, ownerEmail, PASSWORD)
    await page.waitForURL(/\/dashboard/, { timeout: 30_000 })
    await page.goto('/user-management/members?tab=invites')
    await expect(page.getByRole('tab', { name: /awaiting response\s*2/i })).toBeVisible({ timeout: 15_000 })

    const approval = waitForMutation(page, 'UpdateInvite')
    await chooseInviteAction(page, approved, 'Approve Request')
    expect((await approval).request().postDataJSON().variables.input).toEqual({ status: 'INVITATION_ACCEPTED' })
    await expect(page.getByRole('row').filter({ hasText: approved })).toHaveCount(0)

    const decline = waitForMutation(page, 'UpdateInvite')
    await chooseInviteAction(page, declined, 'Decline Request')
    await page.getByRole('button', { name: 'Decline', exact: true }).click()
    expect((await decline).request().postDataJSON().variables.input).toEqual({ status: 'INVITATION_DECLINED' })
    await expect(page.getByRole('row').filter({ hasText: declined })).toHaveCount(0)

    await page.getByRole('tab', { name: 'Invite History' }).click()
    await expect(page).toHaveURL(/tab=invite-history/)
    await expect(page.getByRole('row').filter({ hasText: approved })).toBeVisible({ timeout: 15_000 })
    await expect(page.getByRole('row').filter({ hasText: declined })).toBeVisible()
  })

  test('an invite is only accepted on click, and an invalid one says so', async ({ page }) => {
    const email = await seedRequester(uniqueDomain(), 'invited')
    await loginViaForm(page, email, PASSWORD)
    await page.waitForURL(/\/onboarding/, { timeout: 30_000 })

    const accepts: string[] = []
    page.on('request', (request) => {
      if (new URL(request.url()).pathname === '/api/auth/invite') accepts.push(request.method())
    })

    await page.goto('/invite?token=garbage-token')
    const accept = page.getByRole('button', { name: 'Accept invitation' })
    await expect(accept).toBeVisible({ timeout: 15_000 })
    expect(accepts).toEqual([])

    await accept.click()
    await expect(page.getByRole('heading', { name: 'Invite not found' })).toBeVisible({ timeout: 15_000 })
    expect(accepts).toEqual(['POST'])
  })
})
