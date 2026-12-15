'use client'

import { useState } from 'react'
import { Ban, KeyRound, MoreHorizontal, Trash2 } from 'lucide-react'
import { Button } from '@theopenlane/ui/button'
import { ConfirmationDialog } from '@theopenlane/ui/confirmation-dialog'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@theopenlane/ui/dropdown-menu'
import { useNotification } from '@/hooks/useNotification'
import { type OauthGrantsNodeNonNull, useDeleteOauthGrant, useUpdateOauthGrant } from '@/lib/graphql-hooks/oauth-grant'
import { parseErrorMessage } from '@/utils/graphQlErrorMatcher'
import { useSSOAuthorize } from '../hooks/sso'
import { grantNeedsSSO, isOwnGrant, type TGrantSSOContext } from './grant-sso'

type ConnectedAppActionsProps = {
  grant: OauthGrantsNodeNonNull
  canManageOrganization: boolean
  ssoContext: TGrantSSOContext
}

type ConfirmedAction = 'revoke' | 'delete'

export const ConnectedAppActions: React.FC<ConnectedAppActionsProps> = ({ grant, canManageOrganization, ssoContext }) => {
  const { successNotification, errorNotification } = useNotification()
  const { mutateAsync: updateGrant } = useUpdateOauthGrant()
  const { mutateAsync: deleteGrant } = useDeleteOauthGrant()
  const { handleSSOAuthorize, isAuthorizingSSO } = useSSOAuthorize({ tokenType: 'oauth', tokenId: grant.id })
  const [confirming, setConfirming] = useState<ConfirmedAction | null>(null)
  const isOwnConnection = isOwnGrant(grant, ssoContext)
  const needsSSO = grantNeedsSSO(grant, ssoContext)

  if (!isOwnConnection && !canManageOrganization) return null

  const runConfirmed = async (title: string, run: () => Promise<unknown>) => {
    try {
      await run()
      successNotification({ title })
    } catch (error) {
      errorNotification({ title: 'Error', description: parseErrorMessage(error) })
    }
  }

  const handleConfirm = () =>
    confirming === 'revoke'
      ? runConfirmed('Access revoked', () => updateGrant({ updateOauthGrantId: grant.id, input: { isActive: false } }))
      : runConfirmed('Connected app deleted', () => deleteGrant({ deleteOauthGrantId: grant.id }))

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="secondary" className="-mr-2" aria-label={`Actions for ${grant.clientName}`}>
            <MoreHorizontal className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-40">
          {needsSSO && (
            <DropdownMenuItem disabled={isAuthorizingSSO} onClick={() => handleSSOAuthorize()}>
              <KeyRound className="mr-2 h-4 w-4" />
              Authorize for SSO
            </DropdownMenuItem>
          )}
          {grant.isActive && (
            <DropdownMenuItem onClick={() => setConfirming('revoke')}>
              <Ban className="mr-2 h-4 w-4" />
              Revoke access
            </DropdownMenuItem>
          )}
          <DropdownMenuItem className="text-destructive focus:bg-destructive/10 focus:text-destructive" onClick={() => setConfirming('delete')}>
            <Trash2 className="mr-2 h-4 w-4" />
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <ConfirmationDialog
        open={confirming === 'revoke'}
        onOpenChange={(open) => !open && setConfirming(null)}
        onConfirm={handleConfirm}
        title="Revoke access"
        confirmationText="Revoke"
        description={
          <>
            <b>{grant.clientName}</b> loses access right away and stays listed as revoked. To use it again, connect it from the application.
          </>
        }
      />
      <ConfirmationDialog
        open={confirming === 'delete'}
        onOpenChange={(open) => !open && setConfirming(null)}
        onConfirm={handleConfirm}
        title="Delete connected app"
        description={
          <>
            <b>{grant.clientName}</b> {grant.isActive ? 'loses access right away and is removed' : 'is removed'} from this list. This cannot be undone.
          </>
        }
      />
    </>
  )
}
