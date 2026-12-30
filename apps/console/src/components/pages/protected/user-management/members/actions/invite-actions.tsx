'use client'

import { useState } from 'react'
import { MoreHorizontal, RotateCw, Trash2, UserCheck } from 'lucide-react'
import { ConfirmationDialog } from '@theopenlane/ui/confirmation-dialog'

import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuTrigger } from '@theopenlane/ui/dropdown-menu'
import { useUpdateInvite, useCreateBulkInvite, useDeleteOrganizationInvite } from '@/lib/graphql-hooks/organization'
import { useNotification } from '@/hooks/useNotification'
import { useQueryClient } from '@tanstack/react-query'
import { InviteInviteStatus, InviteRole, type CreateInviteInput, type InputMaybe } from '@repo/codegen/src/schema'
import { invalidateMembershipQueries } from '@/lib/graphql-hooks/membership-cache'
import { parseErrorMessage } from '@/utils/graphQlErrorMatcher'
import { Button } from '@theopenlane/ui/button'
import { useOrgMemberPermissions } from '@/lib/authz/use-org-member-permissions'

type InviteActionsProps = {
  inviteId: string
  recipient: string
  role: InviteRole
  joinRequest: boolean
}

const ICON_SIZE = 12

export const InviteActions = ({ inviteId, recipient, role, joinRequest }: InviteActionsProps) => {
  const { mutateAsync: updateInvite } = useUpdateInvite()
  const { canDeleteInvites, canInviteMembers, canInviteAdmins } = useOrgMemberPermissions()
  // Resend re-issues the invite, so it follows the invite grant
  // Delete follows canDeleteInvites so support users can clean up invites
  const canResend = role === InviteRole.ADMIN || role === InviteRole.OWNER || role === InviteRole.SUPER_ADMIN ? canInviteAdmins : canInviteMembers
  const { successNotification, errorNotification } = useNotification()
  const { mutateAsync: deleteInvite } = useDeleteOrganizationInvite()
  const { mutateAsync: inviteMembers } = useCreateBulkInvite()
  const queryClient = useQueryClient()
  const [isDeclineDialogOpen, setIsDeclineDialogOpen] = useState(false)

  const decline = async () => {
    try {
      await updateInvite({ updateInviteId: inviteId, input: { status: InviteInviteStatus.INVITATION_DECLINED } })
      successNotification({
        title: 'Request declined successfully',
      })
      queryClient.invalidateQueries({ queryKey: ['invites'] })
    } catch (error) {
      const errorMessage = parseErrorMessage(error)
      errorNotification({
        title: 'Error',
        description: errorMessage,
      })
    }
  }

  const handleDeleteInvite = async () => {
    try {
      await deleteInvite({ deleteInviteId: inviteId })
      successNotification({
        title: 'Invite deleted successfully',
      })
      queryClient.invalidateQueries({ queryKey: ['invites'] })
    } catch (error) {
      const errorMessage = parseErrorMessage(error)
      errorNotification({
        title: 'Error',
        description: errorMessage,
      })
    }
  }

  const approve = async () => {
    try {
      await updateInvite({ updateInviteId: inviteId, input: { status: InviteInviteStatus.INVITATION_ACCEPTED } })
      successNotification({
        title: 'Request approved successfully',
        description: `${recipient} is now a member of this organization.`,
      })
      queryClient.invalidateQueries({ queryKey: ['invites'] })
      invalidateMembershipQueries(queryClient)
    } catch (error) {
      const errorMessage = parseErrorMessage(error)
      errorNotification({
        title: 'Error',
        description: errorMessage,
      })
    }
  }

  const resend = async () => {
    const inviteInput: InputMaybe<CreateInviteInput[]> = [
      {
        recipient,
        role,
      },
    ]

    try {
      await inviteMembers({ input: inviteInput })
      successNotification({
        title: 'Invite resent successfully',
      })
      queryClient.invalidateQueries({ queryKey: ['invites'] })
    } catch (error) {
      const errorMessage = parseErrorMessage(error)
      errorNotification({
        title: 'Error',
        description: errorMessage,
      })
    }
  }

  const canAct = joinRequest ? canInviteAdmins : canResend
  const canRemove = joinRequest ? canInviteAdmins : canDeleteInvites

  if (!canAct && !canRemove) {
    return null
  }

  return (
    <>
      <ConfirmationDialog
        open={isDeclineDialogOpen}
        onOpenChange={setIsDeclineDialogOpen}
        onConfirm={decline}
        title="Decline request"
        description={
          <>
            Decline the request from <b>{recipient}</b> to join this organization? They will not be added as a member.
          </>
        }
        confirmationText="Decline"
        confirmationTextVariant="destructive"
      />
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="secondary" aria-label="Invite actions" className="-mr-2" data-testid="invite-actions-trigger">
            <MoreHorizontal className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent className="w-10">
          <DropdownMenuGroup>
            {canInviteAdmins && joinRequest && (
              <DropdownMenuItem onSelect={approve}>
                <UserCheck width={ICON_SIZE} /> Approve Request
              </DropdownMenuItem>
            )}
            {canResend && !joinRequest && (
              <DropdownMenuItem onSelect={resend}>
                <RotateCw width={ICON_SIZE} /> Resend Invite
              </DropdownMenuItem>
            )}
            {canRemove && joinRequest && (
              <DropdownMenuItem onSelect={() => setIsDeclineDialogOpen(true)}>
                <Trash2 width={ICON_SIZE} /> Decline Request
              </DropdownMenuItem>
            )}
            {canRemove && !joinRequest && (
              <DropdownMenuItem onSelect={handleDeleteInvite}>
                <Trash2 width={ICON_SIZE} /> Delete Invite
              </DropdownMenuItem>
            )}
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  )
}
