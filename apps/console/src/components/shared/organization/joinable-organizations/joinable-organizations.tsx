'use client'
import { Panel, PanelHeader } from '@theopenlane/ui/panel'
import { Button } from '@theopenlane/ui/button'
import { Tag } from '@theopenlane/ui/tag'
import { Avatar } from '@/components/shared/avatar/avatar'
import { useNotification } from '@/hooks/useNotification'
import { useQueryErrorNotification } from '@/hooks/useQueryErrorNotification'
import { useJoinableOrganizations, useRequestToJoin } from '@/lib/query-hooks/join-requests'
import { handleSSORedirect } from '@/lib/user'
import { existingOrganizationsStyles } from '../existing-organizations/existing-organizations.styles'
import { ExistingOrganizationsSkeleton } from '../existing-organizations/existing-organizations-skeleton'

const JOIN_ORGANIZATIONS_PATH = '/organization'

export const JoinableOrganizations = () => {
  const { data, isLoading, error } = useJoinableOrganizations()
  const { mutateAsync: requestToJoin, isPending, variables: pendingOrganizationId } = useRequestToJoin()
  const { errorNotification, successNotification } = useNotification()
  const { container, orgWrapper, orgInfo, orgSelect, orgTitle } = existingOrganizationsStyles()

  useQueryErrorNotification({ error, description: 'Failed to load organizations you can ask to join' })

  if (isLoading) {
    return <ExistingOrganizationsSkeleton />
  }

  const organizations = data?.organizations ?? []

  if (organizations.length === 0 && !data?.needs_login) {
    return null
  }

  const handleRequest = async (organizationId: string) => {
    try {
      const response = await requestToJoin(organizationId)

      if (handleSSORedirect(response, JOIN_ORGANIZATIONS_PATH)) {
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
        <PanelHeader
          heading="Your teammates might already be in Openlane"
          subheading="These organizations use your email domain. Ask to join and an admin will review your request. You are not added until they accept it."
        />
        {data?.needs_login && (
          <div className={orgWrapper()}>
            <div className={orgInfo()}>Confirm your own login to see organizations you can ask to join.</div>
            <div className={orgSelect()}>
              <Button variant="secondary" size="md" onClick={() => handleSSORedirect({ needs_login: true }, JOIN_ORGANIZATIONS_PATH)}>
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
                {org.requested && <Tag>Request sent, waiting for an admin to accept</Tag>}
              </div>
              {!org.requested && (
                <div className={orgSelect()}>
                  <Button variant="secondary" size="md" disabled={isRequesting} loading={isRequesting} onClick={() => handleRequest(org.id)}>
                    Request to Join
                  </Button>
                </div>
              )}
            </div>
          )
        })}
      </Panel>
    </div>
  )
}
