import { Activity, AppWindow, Users } from 'lucide-react'
import { OauthGrantOAuthAccessLevel, OauthGrantOAuthGrantKind, type OauthGrantWhereInput } from '@repo/codegen/src/schema'
import { enumToOptions, getEnumLabel } from '@/components/shared/enum-mapper/common-enum'
import { defineFilterFields } from '@/types'

const KIND_LABELS: Record<OauthGrantOAuthGrantKind, string> = {
  [OauthGrantOAuthGrantKind.USER]: 'Personal',
  [OauthGrantOAuthGrantKind.ORGANIZATION]: 'Organization',
}

const ACCESS_LABELS: Record<OauthGrantOAuthAccessLevel, string> = {
  [OauthGrantOAuthAccessLevel.READ]: 'Read only',
  [OauthGrantOAuthAccessLevel.WRITE]: 'Read and write',
}

export const getGrantKindLabel = (kind: OauthGrantOAuthGrantKind) => KIND_LABELS[kind] ?? getEnumLabel(kind)

export const getAccessLevelLabel = (level: OauthGrantOAuthAccessLevel) => ACCESS_LABELS[level] ?? getEnumLabel(level)

export const CONNECTED_APPS_FILTER_FIELDS = defineFilterFields<OauthGrantWhereInput>()([
  { key: 'clientNameContainsFold', label: 'App', type: 'text', icon: AppWindow },
  {
    key: 'kindIn',
    label: 'Type',
    type: 'multiselect',
    icon: Users,
    options: enumToOptions(OauthGrantOAuthGrantKind, KIND_LABELS),
  },
  {
    key: 'isActive',
    label: 'Status',
    type: 'radio',
    icon: Activity,
    radioOptions: [
      { value: true, label: 'Active' },
      { value: false, label: 'Revoked' },
    ],
  },
])

export const CONNECTED_APPS_SORT_FIELDS = [
  { key: 'client_name', label: 'App' },
  { key: 'is_active', label: 'Status' },
  { key: 'last_used_at', label: 'Last used' },
  { key: 'created_at', label: 'Connected' },
]
