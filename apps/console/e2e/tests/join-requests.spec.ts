import { expect, test, type Page } from '@playwright/test'

import { createInvite, createSharedOrg, findInvites, getSelf, loginViaApi, openJoinRequests, postJoinRequest, requestToJoin, setDefaultOrg, setInviteStatus } from '../utils/api'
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

const seedOrgOnDomain = async ({ acceptRequests = true }: { acceptRequests?: boolean } = {}) => {
  const domain = uniqueDomain()
  const ownerEmail = `owner@${domain}`
  await registerAndVerify({ email: ownerEmail })
  const session = await loginViaApi(ownerEmail)
  const { settingId } = await getSelf(session)
  const orgName = uniqueName('Join Org')
  const orgId = await createSharedOrg(session, orgName)
  await setDefaultOrg(session, settingId, orgId)
  const owner = await loginViaApi(ownerEmail)
  await openJoinRequests(owner, orgId, domain, acceptRequests)
  return { domain, ownerEmail, owner, orgId, orgName }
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

const requestButton = (page: Page) => page.getByRole('button', { name: 'Request to Join' })

const expectInviteSearch = async (page: Page, term: string): Promise<void> => {
  const search = page.waitForRequest((request) => {
    if (!request.url().endsWith('/query')) return false
    const body = request.postDataJSON()
    return body.operationName === 'GetInvites' && JSON.stringify(body.variables.where).includes('recipientContainsFold')
  })
  await page.getByRole('textbox', { name: 'Search by email' }).fill(`  ${term}  `)
  const { variables } = (await search).postDataJSON()
  expect(variables.where.and).toContainEqual({ recipientContainsFold: term })
  expect(variables).toMatchObject({ first: 10 })
  expect([variables.last, variables.after, variables.before].filter(Boolean)).toEqual([])
}

test.describe('join requests', () => {
  test('a new user on a discoverable domain asks to join instead of creating an organization', async ({ page }) => {
    test.slow()
    const { domain, orgId, orgName } = await seedOrgOnDomain()
    const email = await seedRequester(domain, 'member')
    await loginViaForm(page, email, PASSWORD)

    await expect(cardHeading(page)).toBeVisible({ timeout: 30_000 })
    await expect(page.getByText(orgName)).toBeVisible()
    await expect(companyNameInput(page)).toHaveCount(0)

    const pendingRequest = page.waitForRequest((request) => request.method() === 'POST' && new URL(request.url()).pathname === '/api/join-requests')
    await requestButton(page).click()
    expect((await pendingRequest).postDataJSON()).toEqual({ organization_id: orgId })
    await expect(page.getByText(PENDING_LABEL)).toBeVisible({ timeout: 30_000 })

    await page.reload()
    await expect(page.getByText(PENDING_LABEL)).toBeVisible({ timeout: 30_000 })
    await expect(requestButton(page)).toHaveCount(0)
  })

  test('the join card still leads to the full wizard', async ({ page }) => {
    test.slow()
    const { domain } = await seedOrgOnDomain()
    const email = await seedRequester(domain, 'founder')
    await loginViaForm(page, email, PASSWORD)

    await expect(setUpOrganizationButton(page)).toBeVisible({ timeout: 30_000 })
    await completeOnboarding(page, { companyName: uniqueName('Wizard Org') })

    await expect(page).toHaveURL(/\/dashboard/)
  })

  test('a matching domain with requests turned off goes straight to the wizard', async ({ page }) => {
    test.slow()
    const { domain, owner, orgId } = await seedOrgOnDomain({ acceptRequests: false })
    const email = await seedRequester(domain, 'closed')
    await loginViaForm(page, email, PASSWORD)

    await expect(companyNameInput(page)).toBeVisible({ timeout: 30_000 })
    await expect(cardHeading(page)).toHaveCount(0)
    expect(await postJoinRequest(await loginViaApi(email), orgId)).toBe(400)
    expect(await findInvites(owner, email)).toEqual([])
  })

  test('someone who already has an invite sees it as pending and cannot also ask to join', async ({ page }) => {
    test.slow()
    const { domain, owner, orgId } = await seedOrgOnDomain()
    const email = await seedRequester(domain, 'invitee')
    const inviteId = await createInvite(owner, email)
    await loginViaForm(page, email, PASSWORD)

    await expect(page.getByText(PENDING_LABEL)).toBeVisible({ timeout: 30_000 })
    await expect(requestButton(page)).toHaveCount(0)
    expect(await postJoinRequest(await loginViaApi(email), orgId)).toBe(400)
    expect(await findInvites(owner, email)).toEqual([{ id: inviteId, status: 'INVITATION_SENT', role: 'MEMBER', joinRequest: false }])
  })

  test('a declined user can ask again, and opens the organization once approved', async ({ page }) => {
    test.slow()
    const { domain, owner } = await seedOrgOnDomain()
    const email = await seedRequester(domain, 'retry')
    await loginViaForm(page, email, PASSWORD)

    await requestButton(page).click({ timeout: 30_000 })
    await expect(page.getByText(PENDING_LABEL)).toBeVisible({ timeout: 30_000 })
    const [first] = await findInvites(owner, email)
    await setInviteStatus(owner, first.id, 'INVITATION_DECLINED')

    await page.reload()
    await requestButton(page).click({ timeout: 30_000 })
    await expect(page.getByText(PENDING_LABEL)).toBeVisible({ timeout: 30_000 })
    const [second] = await findInvites(owner, email)
    expect(second.id).not.toBe(first.id)
    await setInviteStatus(owner, second.id, 'INVITATION_ACCEPTED')

    await page.reload()
    await page.getByRole('button', { name: 'Open', exact: true }).click({ timeout: 30_000 })
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 30_000 })
    expect((await findInvites(owner, email)).map(({ status }) => status)).toEqual(['INVITATION_ACCEPTED', 'INVITATION_DECLINED'])
  })

  test('both invite tabs search by email from the first page', async ({ page }) => {
    test.slow()
    const { domain, ownerEmail, owner, orgId } = await seedOrgOnDomain()
    const declined = await seedRequester(domain, 'past')
    expect(await requestToJoin(await loginViaApi(declined), orgId)).toBe(true)
    const [request] = await findInvites(owner, declined)
    await setInviteStatus(owner, request.id, 'INVITATION_DECLINED')
    const oldest = `needle@${domain}`
    await createInvite(owner, oldest)
    for (let i = 0; i < 11; i++) await createInvite(owner, `filler-${i}@${domain}`)

    await loginViaForm(page, ownerEmail, PASSWORD)
    await page.waitForURL(/\/dashboard/, { timeout: 30_000 })
    await page.goto('/user-management/members?tab=invites')
    const badge = page.getByRole('tab', { name: /awaiting response\s*12/i })
    await expect(badge).toBeVisible({ timeout: 15_000 })
    const needle = page.getByRole('row').filter({ hasText: oldest })
    await expect(page.getByRole('row').filter({ hasText: 'filler-10@' })).toBeVisible()
    await expect(needle).toHaveCount(0)

    await page.getByRole('button', { name: /next page/i }).click()
    await expect(needle).toBeVisible()
    await expectInviteSearch(page, 'FILLER-10')
    await expect(page.getByRole('row').filter({ hasText: 'filler-10@' })).toBeVisible()
    await expect(needle).toHaveCount(0)
    await expect(badge).toBeVisible()

    await expectInviteSearch(page, 'nobody')
    await expect(page.getByText('No invites match your search')).toBeVisible()
    await page.getByRole('button', { name: 'Clear search' }).click()
    await expect(page.getByRole('row').filter({ hasText: 'filler-10@' })).toBeVisible()

    await page.getByRole('tab', { name: 'Invite History' }).click()
    await expect(page.getByRole('row').filter({ hasText: declined })).toBeVisible()
    await expect(page.getByRole('textbox', { name: 'Search by email' })).toHaveValue('')
    await expectInviteSearch(page, 'PAST@')
    await expect(page.getByRole('row').filter({ hasText: declined })).toBeVisible()
  })

  test('an admin approves one request, declines another, and both move to Invite History', async ({ page }) => {
    test.slow()
    const { domain, ownerEmail, orgId } = await seedOrgOnDomain()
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
