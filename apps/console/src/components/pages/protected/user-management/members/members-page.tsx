'use client'

import { pageStyles } from './page.styles'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@theopenlane/ui/tabs'
import { use, useEffect } from 'react'
import { useSearchParams } from 'next/navigation'
import { MembersTable } from './members-table'
import { useGetInvites } from '@/lib/graphql-hooks/organization'
import { OrganizationInvitesTable } from './table/organization-invites-table'
import { PENDING_INVITE_STATUSES } from './table/table-config'
import { useSmartRouter } from '@/hooks/useSmartRouter'
import { type TPagination } from '@theopenlane/ui/pagination-types'
import { BreadcrumbContext } from '@/providers/BreadcrumbContext'

const DEFAULT_TAB = 'members'
const BADGE_PAGINATION: TPagination = { page: 1, pageSize: 1, query: { first: 1 } }
const MEMBERS_TABS = [DEFAULT_TAB, 'invites', 'invite-history']

const MembersPage = () => {
  const { inviteCount, inviteRow } = pageStyles()
  const tabParam = useSearchParams().get('tab')
  const { replace } = useSmartRouter()
  const activeTab = MEMBERS_TABS.find((tab) => tab === tabParam) ?? DEFAULT_TAB
  const { data } = useGetInvites({ where: { statusIn: PENDING_INVITE_STATUSES }, pagination: BADGE_PAGINATION })
  const { setCrumbs } = use(BreadcrumbContext)

  const numInvites = data?.invites.totalCount ?? 0

  useEffect(() => {
    setCrumbs([
      { label: 'Home', href: '/dashboard' },
      { label: 'User Management', href: '/user-management' },
      { label: 'Members', href: '/user-management/members' },
    ])
  }, [setCrumbs])

  return (
    <>
      <Tabs variant="underline" value={activeTab} onValueChange={(value) => replace({ tab: value === DEFAULT_TAB ? null : value })}>
        <div className="flex flex-row items-center mb-3">
          <div className="w-2/5">
            <TabsList>
              <TabsTrigger value="members">Member List</TabsTrigger>
              <TabsTrigger value="invites">
                <div className={inviteRow()}>
                  <span>Awaiting Response</span>
                  {numInvites > 0 && <div className={inviteCount({ activeBg: true })}>{numInvites}</div>}
                </div>
              </TabsTrigger>
              <TabsTrigger value="invite-history">Invite History</TabsTrigger>
            </TabsList>
          </div>
        </div>
        <TabsContent value="members">
          <MembersTable />
        </TabsContent>
        <TabsContent value="invites">
          <OrganizationInvitesTable />
        </TabsContent>
        <TabsContent value="invite-history">
          <OrganizationInvitesTable closed />
        </TabsContent>
      </Tabs>
    </>
  )
}

export default MembersPage
