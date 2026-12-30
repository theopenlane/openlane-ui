import React from 'react'
import { Panel, PanelHeader } from '@theopenlane/ui/panel'
import { Button } from '@theopenlane/ui/button'
import { Tag } from '@theopenlane/ui/tag'
import { Avatar } from '@/components/shared/avatar/avatar'
import { useNotification } from '@/hooks/useNotification'
import { type JoinableOrganizationsResponse, useRequestToJoin } from '@/lib/query-hooks/join-requests'
import { handleSSORedirect } from '@/lib/user'
import { existingOrganizationsStyles } from '../existing-organizations/existing-organizations.styles'

const JOINABLE_SUBHEADING = 'These organizations use your email domain. Ask to join and an admin will review your request. You are not added until they accept it.'
const NEEDS_LOGIN_SUBHEADING = 'Some organizations let people with your email domain ask to join. Confirm your own login to see them.'
const EMPTY_SUBHEADING = 'No organizations are accepting requests from your email domain right now.'

const getSubheading = (joinable?: JoinableOrganizationsResponse): string => {
  if (joinable?.organizations?.length) return JOINABLE_SUBHEADING
  return joinable?.needs_login ? NEEDS_LOGIN_SUBHEADING : EMPTY_SUBHEADING
}

type JoinableOrganizationsPanelProps = {
  joinable?: JoinableOrganizationsResponse
  returnPath: string
  children?: React.ReactNode
}

export const JoinableOrganizationsPanel = ({ joinable, returnPath, children }: JoinableOrganizationsPanelProps) => {
  const { mutateAsync: requestToJoin, isPending, variables: pendingOrganizationId } = useRequestToJoin()
  const { errorNotification, successNotification } = useNotification()
  const { container, orgWrapper, orgInfo, orgSelect, orgTitle } = existingOrganizationsStyles()

  const organizations = joinable?.organizations ?? []

  const handleRequest = async (organizationId: string) => {
    try {
      const response = await requestToJoin(organizationId)

      if (handleSSORedirect(response, returnPath)) {
        return
      }

      successNotification({
        title: 'Request sent successfully',
        description: 'An admin of the organization needs to accept your request before you can join.',
      })
    } catch (error) {
      errorNotification({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Please try again.',
      })
    }
  }

  return (
    <div className={container()}>
      <Panel>
        <PanelHeader heading="Your teammates might already be in Openlane" subheading={getSubheading(joinable)} />
        {joinable?.needs_login && (
          <div className={orgWrapper()}>
            <div className={orgInfo()}>Confirm your own login to see organizations you can ask to join.</div>
            <div className={orgSelect()}>
              <Button variant="secondary" size="md" onClick={() => handleSSORedirect({ needs_login: true }, returnPath)}>
                Confirm Login
              </Button>
            </div>
          </div>
        )}
        {organizations.map((org) => {
          const isRequesting = isPending && pendingOrganizationId === org.id

          return (
            <div key={org.id} className={orgWrapper()}>
              <div>
                <Avatar entity={{ displayName: org.display_name }} />
              </div>
              <div className={orgInfo()}>
                <div className={orgTitle()}>{org.display_name}</div>
                {org.requested && <Tag>Invitation or request pending</Tag>}
              </div>
              {!org.requested && (
                <div className={orgSelect()}>
                  <Button variant="secondary" size="md" disabled={isPending} loading={isRequesting} onClick={() => handleRequest(org.id)}>
                    Request to Join
                  </Button>
                </div>
              )}
            </div>
          )
        })}
        {children}
      </Panel>
    </div>
  )
}
