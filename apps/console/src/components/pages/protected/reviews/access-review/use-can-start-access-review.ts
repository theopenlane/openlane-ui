import { useSession } from 'next-auth/react'
import { ObjectTypes } from '@repo/codegen/src/type-names'
import { AccessEnum } from '@/lib/authz/enums/access-enum'
import { hasPermission } from '@/lib/authz/utils'
import { useOrganizationRoles } from '@/lib/query-hooks/permissions'
import { useHasObjectType } from '@/lib/subscription-plan/hooks/use-module-access'

export const useCanStartAccessReview = () => {
  const { data: session } = useSession()
  const { data: permission } = useOrganizationRoles()
  const hasReviews = useHasObjectType(ObjectTypes.REVIEW)
  return hasReviews && hasPermission(permission?.roles, AccessEnum.CanCreateReview, session)
}
