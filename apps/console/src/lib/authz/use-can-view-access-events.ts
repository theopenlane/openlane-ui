import { useSession } from 'next-auth/react'
import { AccessEnum } from '@/lib/authz/enums/access-enum'
import { hasPermission } from '@/lib/authz/utils'
import { useOrganizationRoles } from '@/lib/query-hooks/permissions'

export const useCanViewAccessEvents = () => {
  const { data: session } = useSession()
  const { data: orgPermission, isPending } = useOrganizationRoles()
  const canViewAccessEvents = hasPermission(orgPermission?.roles, AccessEnum.CanViewAccessEvent, session)

  return { canViewAccessEvents, isLoading: !canViewAccessEvents && isPending }
}
