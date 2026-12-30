import { type GetAllOrganizationsQuery } from '@repo/codegen/src/schema'
import { useEnterOrganization } from '@/hooks/useEnterOrganization'
import { type SwitchOrganizationOutcome, useSwitchOrganization } from '@/hooks/useSwitchOrganization'
import { getNodes } from '@/lib/graphql-hooks/connection'

export const useEnterRemainingOrganization = () => {
  const enterOrganization = useEnterOrganization()
  const switchOrganization = useSwitchOrganization()

  return async (organizations: Pick<GetAllOrganizationsQuery['organizations'], 'edges'>, lostOrganizationId?: string): Promise<SwitchOrganizationOutcome['status']> => {
    const remaining = getNodes(organizations).filter(({ id }) => id !== lostOrganizationId)
    const next = remaining[0]

    if (!next) {
      return 'failed'
    }

    const status = await enterOrganization(next.id)
    const personal = remaining.find(({ id, personalOrg }) => personalOrg && id !== next.id)

    return status === 'failed' && personal ? (await switchOrganization(personal.id)).status : status
  }
}
