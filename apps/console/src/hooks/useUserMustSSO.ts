import { useSession } from 'next-auth/react'
import { useOrganization } from '@/hooks/useOrganization'
import { userMustSSO } from '@/lib/auth/utils/sso-enforcement'

export const useUserMustSSO = (): boolean | undefined => {
  const { data: session } = useSession()
  const { currentOrgId, getOrganizationByID, isLoadingOrganizations } = useOrganization()

  const organization = getOrganizationByID(currentOrgId)?.node
  if (isLoadingOrganizations || !organization) return undefined

  return userMustSSO(organization, session?.user?.email)
}
