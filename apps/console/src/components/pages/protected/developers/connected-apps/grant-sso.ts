import { useMemo } from 'react'
import { useSession } from 'next-auth/react'
import { OauthGrantOAuthGrantKind } from '@repo/codegen/src/schema'
import { useOrganization } from '@/hooks/useOrganization'
import { useUserMustSSO } from '@/hooks/useUserMustSSO'
import { type OauthGrantsNodeNonNull } from '@/lib/graphql-hooks/oauth-grant'

export type TGrantSSOContext = {
  userId?: string
  organizationId?: string
  mustSSO: boolean
}

export const useGrantSSOContext = (): TGrantSSOContext => {
  const { data: session } = useSession()
  const { currentOrgId } = useOrganization()
  const mustSSO = useUserMustSSO()

  const userId = session?.user?.userId

  return useMemo(() => ({ userId, organizationId: currentOrgId, mustSSO: !!mustSSO }), [userId, currentOrgId, mustSSO])
}

export const isOwnGrant = (grant: OauthGrantsNodeNonNull, { userId }: TGrantSSOContext) => grant.kind === OauthGrantOAuthGrantKind.USER && !!userId && grant.userID === userId

export const grantNeedsSSO = (grant: OauthGrantsNodeNonNull, context: TGrantSSOContext) =>
  isOwnGrant(grant, context) && grant.isActive && context.mustSSO && !!context.organizationId && !grant.ssoAuthorizations?.[context.organizationId]
