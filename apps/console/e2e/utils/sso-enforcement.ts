import type { Page } from '@playwright/test'

export const FAKE_IDP_ORIGIN = 'http://localhost:9124'

export interface SessionIdentity {
  userId: string
  organizationId: string
}

interface OrganizationNode {
  setting?: Record<string, unknown> | null
  members?: { edges?: { node?: Record<string, unknown> | null }[] | null } | null
}

interface OrganizationsResponse {
  data?: { organizations?: { edges?: { node?: OrganizationNode | null }[] | null } | null } | null
}

export const isOrganizationsQuery = (body: string | null): boolean => !!body && body.includes('query GetAllOrganizations')

export const readSessionIdentity = async (page: Page): Promise<SessionIdentity> => {
  const body = await (await page.request.get('/api/auth/session')).json()
  const userId = body?.user?.userId
  const organizationId = body?.user?.activeOrganizationId
  if (typeof userId !== 'string' || typeof organizationId !== 'string') throw new Error('signed-in session has no user or organization')
  return { userId, organizationId }
}

export const stubSsoEnforcedMembership = async (page: Page): Promise<void> => {
  await page.route('**/query', async (route) => {
    if (!isOrganizationsQuery(route.request().postData())) {
      await route.fallback()
      return
    }

    const response = await route.fetch()
    const json: OrganizationsResponse = await response.json()

    for (const edge of json.data?.organizations?.edges ?? []) {
      const organization = edge.node
      if (!organization) continue
      organization.setting = { ...organization.setting, identityProviderLoginEnforced: true, ssoExemptDomains: [] }
      for (const member of organization.members?.edges ?? []) {
        if (member.node) Object.assign(member.node, { role: 'MEMBER', ssoExempt: false })
      }
    }

    await route.fulfill({ response, json })
  })
}

export const stubSsoAuthorize = async (page: Page): Promise<Record<string, unknown>[]> => {
  const bodies: Record<string, unknown>[] = []
  await page.route('**/api/auth/sso/authorize', async (route) => {
    bodies.push(route.request().postDataJSON())
    await route.fulfill({ json: { success: true, redirect_uri: `${FAKE_IDP_ORIGIN}/authorize` } })
  })
  await page.route(`${FAKE_IDP_ORIGIN}/**`, (route) => route.fulfill({ contentType: 'text/html', body: 'identity provider' }))
  return bodies
}
