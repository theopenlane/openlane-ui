import { type OauthGrantWhereInput, type PersonalAccessTokenWhereInput } from '@repo/codegen/src/schema'
import { FilterIcons, OAUTH_ACCESS_LEVEL_OPTIONS, OAUTH_GRANT_KIND_OPTIONS, OauthGrantFilterIcons } from '@/components/shared/enum-mapper/tokens-enum'
import { defineFilterFields } from '@/types'

export const TOKEN_FILTER_FIELDS = defineFilterFields<PersonalAccessTokenWhereInput>()([
  { key: 'nameContainsFold', label: 'Name', type: 'text', icon: FilterIcons.Name },
  { key: 'expiresAt', label: 'Expires At', type: 'dateRange', icon: FilterIcons.ExpiresAt },
])

export const TOKEN_SORT_FIELDS = [
  {
    key: 'expires_at',
    label: 'Expires At',
  },
  { key: 'is_active', label: 'Is Active' },
  { key: 'last_used_at', label: 'Last Used At' },
  {
    key: 'name',
    label: 'Name',
  },
  { key: 'created_at', label: 'Created At' },
  { key: 'updated_at', label: 'Updated At' },
]

export const OAUTH_GRANT_FILTER_FIELDS = defineFilterFields<OauthGrantWhereInput>()([
  { key: 'kindIn', label: 'Type', type: 'multiselect', icon: OauthGrantFilterIcons.Type, options: OAUTH_GRANT_KIND_OPTIONS },
  { key: 'accessLevelIn', label: 'Access', type: 'multiselect', icon: OauthGrantFilterIcons.Access, options: OAUTH_ACCESS_LEVEL_OPTIONS },
  {
    key: 'isActive',
    label: 'Status',
    type: 'radio',
    icon: OauthGrantFilterIcons.Status,
    radioOptions: [
      { value: true, label: 'Active' },
      { value: false, label: 'Revoked' },
    ],
  },
  { key: 'lastUsedAt', label: 'Last Used', type: 'dateRange', icon: OauthGrantFilterIcons.LastUsedAt },
  { key: 'createdAt', label: 'Connected', type: 'dateRange', icon: OauthGrantFilterIcons.CreatedAt },
])

export const OAUTH_GRANT_SORT_FIELDS = [
  { key: 'client_name', label: 'App' },
  { key: 'is_active', label: 'Is Active' },
  { key: 'last_used_at', label: 'Last Used At' },
  { key: 'created_at', label: 'Created At' },
  { key: 'updated_at', label: 'Updated At' },
]
