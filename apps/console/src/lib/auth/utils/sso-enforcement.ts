import { OrgMembershipRole } from '@repo/codegen/src/schema'
import { getNodes } from '@/lib/graphql-hooks/connection'
import { type TCurrentUserOrganization } from '@/lib/graphql-hooks/organization'
import { getEmailDomain } from '@/utils/strings'

const isExemptDomain = (email: string | null | undefined, exemptDomains: string[] | null | undefined) => {
  const domain = getEmailDomain(email)
  return !!domain && (exemptDomains ?? []).some((exempt) => exempt.trim().toLowerCase() === domain)
}

export const userMustSSO = (organization: Pick<TCurrentUserOrganization, 'setting' | 'members'> | null | undefined, email: string | null | undefined): boolean => {
  if (!organization?.setting?.identityProviderLoginEnforced) return false

  const membership = getNodes(organization.members)[0]
  if (!membership) return false

  return membership.role !== OrgMembershipRole.OWNER && !membership.ssoExempt && !isExemptDomain(email, organization.setting.ssoExemptDomains)
}
