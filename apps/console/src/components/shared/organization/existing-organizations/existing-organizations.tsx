'use client'
import { Panel, PanelHeader } from '@theopenlane/ui/panel'
import { existingOrganizationsStyles } from './existing-organizations.styles'
import { Button } from '@theopenlane/ui/button'
import { Tag } from '@theopenlane/ui/tag'
import { useEnterOrganization } from '@/hooks/useEnterOrganization'
import { useEnterRemainingOrganization } from '@/hooks/useEnterRemainingOrganization'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { getCurrentUserOrgRole, useGetOrganizationsForCurrentUser, useLeaveOrganization } from '@/lib/graphql-hooks/organization'
import { invalidateMembershipQueries } from '@/lib/graphql-hooks/membership-cache'
import { type Organization, OrgMembershipRole } from '@repo/codegen/src/schema'
import { Avatar } from '@/components/shared/avatar/avatar'
import { ConfirmationDialog } from '@theopenlane/ui/confirmation-dialog'
import { useState } from 'react'
import { useNotification } from '@/hooks/useNotification'
import { useQueryClient } from '@tanstack/react-query'
import { parseErrorMessage } from '@/utils/graphQlErrorMatcher'
import { useQueryErrorNotification } from '@/hooks/useQueryErrorNotification'
import { ExistingOrganizationsSkeleton } from './existing-organizations-skeleton'
import { getEnumLabel } from '@/components/shared/enum-mapper/common-enum'

export const ExistingOrganizations = () => {
  const [showLeaveConfirmation, setShowLeaveConfirmation] = useState<string | null>(null)
  const { data: sessionData } = useSession()
  const currentOrg = sessionData?.user.activeOrganizationId
  const { errorNotification, successNotification } = useNotification()
  const queryClient = useQueryClient()
  const { mutateAsync: leaveOrganization } = useLeaveOrganization()
  const enterOrganization = useEnterOrganization()
  const enterRemainingOrganization = useEnterRemainingOrganization()

  const { container, orgWrapper, orgInfo, orgSelect, orgTitle } = existingOrganizationsStyles()

  const { data, isLoadingOrganizations, error } = useGetOrganizationsForCurrentUser()

  useQueryErrorNotification({ error, description: 'Failed to load organizations' })

  const { push } = useRouter()

  if (isLoadingOrganizations) {
    return <ExistingOrganizationsSkeleton />
  }

  if (!data) {
    return null
  }

  const orgs = data.organizations.edges?.filter((org) => !org?.node?.personalOrg) || []

  if (orgs.length === 0) {
    return null
  }

  const handleOrganizationSwitch = async (orgId?: string) => {
    if (orgId && (await enterOrganization(orgId)) === 'switched') {
      push('/dashboard')
    }
  }

  const handleLeaveOrganization = async (orgId: string) => {
    let left = false
    try {
      await leaveOrganization({ organizationID: orgId })
      left = true

      successNotification({
        title: 'Successfully left organization',
      })

      if (orgId === currentOrg) {
        await enterRemainingOrganization(data.organizations, orgId)
      }
    } catch (error) {
      const errorMessage = parseErrorMessage(error)
      errorNotification({
        title: 'Error',
        description: errorMessage,
      })
    } finally {
      if (left) {
        invalidateMembershipQueries(queryClient)
      }
      setShowLeaveConfirmation(null)
    }
  }

  return (
    <div className={container()}>
      <Panel>
        <PanelHeader heading="Existing organizations" />
        {orgs.map((org) => {
          const role = getCurrentUserOrgRole(org?.node) ?? OrgMembershipRole.OWNER

          return (
            <div key={org?.node?.id} className={`${orgWrapper()} group`}>
              <div>
                <Avatar entity={org?.node as Organization} />
              </div>
              <div className={orgInfo()}>
                <div className={orgTitle()}>{org?.node?.displayName}</div>
                <Tag>{getEnumLabel(role)}</Tag>
              </div>
              <>
                {currentOrg !== org?.node?.id && (
                  <div className={orgSelect()}>
                    <Button variant="secondary" size="md" onClick={() => handleOrganizationSwitch(org?.node?.id)}>
                      Select
                    </Button>
                  </div>
                )}

                {role !== OrgMembershipRole.OWNER && (
                  <div className={orgSelect()}>
                    <Button variant="destructive" size="md" onClick={() => setShowLeaveConfirmation(org?.node?.id || null)}>
                      Leave
                    </Button>
                    <ConfirmationDialog
                      open={showLeaveConfirmation === org?.node?.id}
                      onOpenChange={() => setShowLeaveConfirmation(null)}
                      onConfirm={() => org?.node?.id && handleLeaveOrganization(org.node.id)}
                      title="Leave Organization"
                      confirmationText="Leave"
                      description={
                        <>
                          This action cannot be undone. You will be permanently removed from <b>{org?.node?.displayName}</b>.
                        </>
                      }
                    />
                  </div>
                )}
              </>
            </div>
          )
        })}
      </Panel>
    </div>
  )
}
