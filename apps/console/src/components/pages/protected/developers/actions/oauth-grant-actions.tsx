'use client'

import { Ban, KeyRound, MoreHorizontal, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useSession } from 'next-auth/react'
import { OauthGrantOAuthGrantKind } from '@repo/codegen/src/schema'
import { useDeleteOauthGrant, useUpdateOauthGrant, type OauthGrantsNodeNonNull } from '@/lib/graphql-hooks/oauth-grant'
import { useNotification } from '@/hooks/useNotification'
import { useOrganization } from '@/hooks/useOrganization'
import { useSSOAuthorize } from '../hooks/sso'
import { ConfirmationDialog } from '@repo/ui/confirmation-dialog'
import { parseErrorMessage } from '@/utils/graphQlErrorMatcher'
import { Button } from '@repo/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@repo/ui/dropdown-menu'

type OauthGrantActionProps = {
  grant: OauthGrantsNodeNonNull
}

export const OauthGrantAction = ({ grant }: OauthGrantActionProps) => {
  const { mutateAsync: updateGrant } = useUpdateOauthGrant()
  const { mutateAsync: deleteGrant } = useDeleteOauthGrant()
  const { successNotification, errorNotification } = useNotification()
  const { currentOrgId, getOrganizationByID } = useOrganization()
  const { data: session } = useSession()
  const [isRevokeDialogOpen, setIsRevokeDialogOpen] = useState(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const { handleSSOAuthorize, isAuthorizingSSO } = useSSOAuthorize({ tokenType: 'oauth', tokenId: grant.id })

  const appName = grant.clientName || grant.clientID
  const ssoEnforced = !!getOrganizationByID(currentOrgId)?.node?.setting?.identityProviderLoginEnforced
  const ssoAuthorizations = grant.ssoAuthorizations as Record<string, string> | null
  const needsSSO = grant.isActive && grant.kind === OauthGrantOAuthGrantKind.USER && grant.userID === session?.user?.userId && ssoEnforced && !!currentOrgId && !ssoAuthorizations?.[currentOrgId]

  const handleRevoke = async () => {
    try {
      await updateGrant({ updateOauthGrantId: grant.id, input: { isActive: false } })
      successNotification({ title: `${appName} access revoked` })
    } catch (error) {
      errorNotification({ title: 'Error', description: parseErrorMessage(error) })
    } finally {
      setIsRevokeDialogOpen(false)
    }
  }

  const handleDelete = async () => {
    try {
      await deleteGrant({ deleteOauthGrantId: grant.id })
      successNotification({ title: `${appName} removed` })
    } catch (error) {
      errorNotification({ title: 'Error', description: parseErrorMessage(error) })
    } finally {
      setIsDeleteDialogOpen(false)
    }
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="secondary" className="-mr-2" aria-label={`Actions for ${appName}`}>
            <MoreHorizontal className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-40">
          {needsSSO && (
            <DropdownMenuItem disabled={isAuthorizingSSO} onClick={() => handleSSOAuthorize(currentOrgId)}>
              <KeyRound className="h-4 w-4 mr-2" />
              {isAuthorizingSSO ? 'Authorizing...' : 'Authorize for SSO'}
            </DropdownMenuItem>
          )}

          {grant.isActive && (
            <DropdownMenuItem onClick={() => setIsRevokeDialogOpen(true)}>
              <Ban className="h-4 w-4 mr-2" />
              Revoke
            </DropdownMenuItem>
          )}

          <DropdownMenuItem className="text-destructive focus:text-destructive focus:bg-destructive/10" onClick={() => setIsDeleteDialogOpen(true)}>
            <Trash2 className="h-4 w-4 mr-2" />
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <ConfirmationDialog
        open={isRevokeDialogOpen}
        onOpenChange={setIsRevokeDialogOpen}
        onConfirm={handleRevoke}
        title={`Revoke ${appName}`}
        description={
          <>
            <b>{appName}</b> will lose access immediately and its tokens will stop working.
          </>
        }
      />

      <ConfirmationDialog
        open={isDeleteDialogOpen}
        onOpenChange={setIsDeleteDialogOpen}
        onConfirm={handleDelete}
        title={`Delete ${appName}`}
        description={
          <>
            This action cannot be undone. This will permanently remove <b>{appName}</b> from the organization.
          </>
        }
      />
    </>
  )
}
