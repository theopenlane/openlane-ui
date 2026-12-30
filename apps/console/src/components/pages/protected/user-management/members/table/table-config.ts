import { History } from 'lucide-react'
import { AUTH_PROVIDER_LABELS } from '@/components/shared/enum-mapper/auth-provider-enum'
import { enumToOptions } from '@/components/shared/enum-mapper/common-enum'
import { InvitesFilterIcons, MembersFilterIcons } from '@/components/shared/enum-mapper/members-enum'
import { defineFilterFields } from '@/types'
import { isOneOf } from '@/utils/type-guards'
import { InviteInviteStatus, InviteRole, OrgMembershipRole, UserAuthProvider, type InviteWhereInput, type OrgMembershipWhereInput } from '@repo/codegen/src/schema'

const INVITE_STATUS_LABELS: Partial<Record<InviteInviteStatus, string>> = {
  [InviteInviteStatus.INVITATION_ACCEPTED]: 'Accepted',
  [InviteInviteStatus.INVITATION_EXPIRED]: 'Expired',
  [InviteInviteStatus.INVITATION_SENT]: 'Outstanding',
  [InviteInviteStatus.APPROVAL_REQUIRED]: 'Approval required',
  [InviteInviteStatus.INVITATION_DECLINED]: 'Declined',
}

export const PENDING_INVITE_STATUSES = [InviteInviteStatus.INVITATION_SENT, InviteInviteStatus.APPROVAL_REQUIRED, InviteInviteStatus.INVITATION_EXPIRED]

const INVITE_STATUS_OPTIONS = enumToOptions(InviteInviteStatus, INVITE_STATUS_LABELS)
const isPendingInviteStatus = isOneOf(PENDING_INVITE_STATUSES)

export const MEMBERS_REMAPPED_FILTER_KEYS = ['authProviderIn'] as const

export const MEMBERS_FILTER_FIELDS = defineFilterFields<OrgMembershipWhereInput, (typeof MEMBERS_REMAPPED_FILTER_KEYS)[number]>()([
  {
    key: 'authProviderIn',
    label: 'Providers',
    type: 'multiselect',
    icon: MembersFilterIcons.Providers,
    options: enumToOptions(UserAuthProvider, AUTH_PROVIDER_LABELS),
  },
  {
    key: 'roleIn',
    label: 'Role',
    type: 'multiselect',
    icon: MembersFilterIcons.Role,
    options: enumToOptions(OrgMembershipRole),
  },
  { key: 'includeDeleted', label: 'Include previous members', type: 'boolean', icon: History },
])

export type TMemberFilterKey = (typeof MEMBERS_FILTER_FIELDS)[number]['key']

const buildInvitesFilterFields = (statusOptions: typeof INVITE_STATUS_OPTIONS) =>
  defineFilterFields<InviteWhereInput>()([
    { key: 'createdAt', label: 'Created At', type: 'dateRange', icon: InvitesFilterIcons.CreatedAt },
    {
      key: 'roleIn',
      label: 'Role',
      type: 'multiselect',
      icon: InvitesFilterIcons.Role,
      options: enumToOptions(InviteRole),
    },
    {
      key: 'statusIn',
      label: 'Status',
      type: 'multiselect',
      icon: InvitesFilterIcons.Status,
      options: statusOptions,
    },
  ])

export const PENDING_INVITES_FILTER_FIELDS = buildInvitesFilterFields(INVITE_STATUS_OPTIONS.filter(({ value }) => isPendingInviteStatus(value)))
export const INVITE_HISTORY_FILTER_FIELDS = buildInvitesFilterFields(INVITE_STATUS_OPTIONS.filter(({ value }) => !isPendingInviteStatus(value)))

export const INVITE_HISTORY_SORT_FIELDS = [
  { key: 'expires', label: 'Expires' },
  { key: 'STATUS', label: 'Status' },
  { key: 'created_at', label: 'Created At' },
  { key: 'updated_at', label: 'Updated At' },
]

export const PENDING_INVITES_SORT_FIELDS = [{ key: 'send_attempts', label: 'Send Attempts' }, ...INVITE_HISTORY_SORT_FIELDS]

export const MEMBERS_SORT_FIELDS = [
  { key: 'ROLE', label: 'Role' },
  { key: 'created_at', label: 'Created At' },
  { key: 'updated_at', label: 'Updated At' },
]

export const mapMembersFilterKey = (key: string, value: unknown): OrgMembershipWhereInput => {
  if (key === 'authProviderIn') {
    return { hasUserWith: [{ authProviderIn: value as UserAuthProvider[] }] }
  }

  return { [key]: value }
}
