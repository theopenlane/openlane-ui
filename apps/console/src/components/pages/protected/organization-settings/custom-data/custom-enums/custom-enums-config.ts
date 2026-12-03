import { type CustomTypeEnumWhereInput } from '@repo/codegen/src/schema'
import { compareNatural } from '@/lib/sort'
import {
  ASSET_DATA_CLASSIFICATION_ENUM,
  ASSET_SUBTYPE_ENUM,
  CONTROL_KIND_ENUM,
  ENTITY_CATEGORY_ENUM,
  ENTITY_RELATIONSHIP_STATE_ENUM,
  ENTITY_SECURITY_QUESTIONNAIRE_STATUS_ENUM,
  ENTITY_SOURCE_TYPE_ENUM,
  FILE_CATEGORY_ENUM,
  FINDING_STATUS_ENUM,
  GLOBAL_ENUM_FIELD,
  GLOBAL_ENUM_OBJECT_TYPE,
  INTERNAL_POLICY_KIND_ENUM,
  PROCEDURE_KIND_ENUM,
  PROGRAM_KIND_ENUM,
  REVIEW_CLASSIFICATION_ENUM,
  REVIEW_KIND_ENUM,
  RISK_CATEGORY_ENUM,
  RISK_KIND_ENUM,
  TASK_KIND_ENUM,
  TRUST_CENTER_DOC_KIND_ENUM,
  TRUST_CENTER_SUBPROCESSOR_KIND_ENUM,
  VULNERABILITY_STATUS_ENUM,
} from '@/lib/graphql-hooks/custom-type-enum'
import {
  Drill,
  type LucideIcon,
  Eye,
  CopyCheck,
  SlidersHorizontal,
  TriangleAlert,
  FolderOpen,
  Compass,
  ScrollText,
  FileText,
  Server,
  FolderTree,
  Folder,
  Globe2,
  Focus,
  ScanEye,
  EarthLock,
  Layers,
  CircleGauge,
  Blend,
  CircleDot,
  GitBranch,
  ShieldAlert,
  SearchCheck,
  MessageSquareMore,
  Tags,
  Files,
  MapPin,
  Shapes,
} from 'lucide-react'

export type EnumGroupConfig = {
  label: string
  objectType?: string
  field?: string
  icon: LucideIcon
}

export const GLOBAL_ENUM_GROUP = 'global'

export const isGlobalEnumGroup = (config?: EnumGroupConfig) => config?.objectType === GLOBAL_ENUM_GROUP

export const toApiObjectType = (objectType: string) => (objectType === GLOBAL_ENUM_GROUP ? GLOBAL_ENUM_OBJECT_TYPE : objectType)

export const fromApiObjectType = (objectType?: string | null) => objectType || GLOBAL_ENUM_GROUP

const ALL_ENUMS_GROUP = 'All Enums'

export const DEFAULT_ENUM_GROUP = 'Environments'

export const ENUM_GROUP_MAP: Record<string, EnumGroupConfig> = {
  [ALL_ENUMS_GROUP]: {
    label: ALL_ENUMS_GROUP,
    icon: Eye,
  },
  Environments: {
    label: 'Environments',
    field: GLOBAL_ENUM_FIELD.environment,
    objectType: GLOBAL_ENUM_GROUP,
    icon: Globe2,
  },
  Scopes: {
    label: 'Scopes',
    field: GLOBAL_ENUM_FIELD.scope,
    objectType: GLOBAL_ENUM_GROUP,
    icon: Focus,
  },
  'File Categories': {
    label: 'File Categories',
    field: FILE_CATEGORY_ENUM.field,
    objectType: GLOBAL_ENUM_GROUP,
    icon: Files,
  },
  'Task Kinds': {
    label: 'Task Kinds',
    objectType: TASK_KIND_ENUM.objectType,
    field: TASK_KIND_ENUM.field,
    icon: CopyCheck,
  },
  'Control Kinds': {
    label: 'Control Kinds',
    objectType: CONTROL_KIND_ENUM.objectType,
    field: CONTROL_KIND_ENUM.field,
    icon: SlidersHorizontal,
  },
  'Control Origins': {
    label: 'Control Origins',
    objectType: GLOBAL_ENUM_GROUP,
    field: GLOBAL_ENUM_FIELD.controlOrigin,
    icon: MapPin,
  },
  'Risk Kinds': {
    label: 'Risk Kinds',
    objectType: RISK_KIND_ENUM.objectType,
    field: RISK_KIND_ENUM.field,
    icon: TriangleAlert,
  },
  'Risk Categories': {
    label: 'Risk Categories',
    objectType: RISK_CATEGORY_ENUM.objectType,
    field: RISK_CATEGORY_ENUM.field,
    icon: FolderOpen,
  },
  'Program Kinds': {
    label: 'Program Kinds',
    objectType: PROGRAM_KIND_ENUM.objectType,
    field: PROGRAM_KIND_ENUM.field,
    icon: Compass,
  },
  'Policy Kinds': {
    label: 'Policy Kinds',
    objectType: INTERNAL_POLICY_KIND_ENUM.objectType,
    field: INTERNAL_POLICY_KIND_ENUM.field,
    icon: ScrollText,
  },
  'Procedure Kinds': {
    label: 'Procedure Kinds',
    objectType: PROCEDURE_KIND_ENUM.objectType,
    field: PROCEDURE_KIND_ENUM.field,
    icon: Drill,
  },
  'Trust Center Doc Kinds': {
    label: 'Trust Center Doc Kinds',
    objectType: TRUST_CENTER_DOC_KIND_ENUM.objectType,
    field: TRUST_CENTER_DOC_KIND_ENUM.field,
    icon: FileText,
  },
  'Trust Center Subprocessor Kinds': {
    label: 'Trust Center Subprocessor Kinds',
    objectType: TRUST_CENTER_SUBPROCESSOR_KIND_ENUM.objectType,
    field: TRUST_CENTER_SUBPROCESSOR_KIND_ENUM.field,
    icon: Server,
  },
  'Asset Subtypes': {
    label: 'Asset Subtypes',
    objectType: ASSET_SUBTYPE_ENUM.objectType,
    field: ASSET_SUBTYPE_ENUM.field,
    icon: FolderTree,
  },
  'Data Classifications': {
    label: 'Data Classifications',
    objectType: ASSET_DATA_CLASSIFICATION_ENUM.objectType,
    field: ASSET_DATA_CLASSIFICATION_ENUM.field,
    icon: Folder,
  },
  'Access Models': {
    label: 'Access Models',
    objectType: GLOBAL_ENUM_GROUP,
    field: GLOBAL_ENUM_FIELD.accessModel,
    icon: ScanEye,
  },
  'Encryption Statuses': {
    label: 'Encryption Statuses',
    objectType: GLOBAL_ENUM_GROUP,
    field: GLOBAL_ENUM_FIELD.encryptionStatus,
    icon: EarthLock,
  },
  'Security Tiers': {
    label: 'Security Tiers',
    objectType: GLOBAL_ENUM_GROUP,
    field: GLOBAL_ENUM_FIELD.securityTier,
    icon: Layers,
  },
  'Criticality Levels': {
    label: 'Criticality Levels',
    objectType: GLOBAL_ENUM_GROUP,
    field: GLOBAL_ENUM_FIELD.criticality,
    icon: CircleGauge,
  },
  'Relationship States': {
    label: 'Relationship States',
    objectType: ENTITY_RELATIONSHIP_STATE_ENUM.objectType,
    field: ENTITY_RELATIONSHIP_STATE_ENUM.field,
    icon: Blend,
  },
  'Security Questionnaire Statuses': {
    label: 'Security Questionnaire Statuses',
    objectType: ENTITY_SECURITY_QUESTIONNAIRE_STATUS_ENUM.objectType,
    field: ENTITY_SECURITY_QUESTIONNAIRE_STATUS_ENUM.field,
    icon: CircleDot,
  },
  'Source Types': {
    label: 'Source Types',
    objectType: ENTITY_SOURCE_TYPE_ENUM.objectType,
    field: ENTITY_SOURCE_TYPE_ENUM.field,
    icon: GitBranch,
  },
  'Vulnerability Statuses': {
    label: 'Vulnerability Statuses',
    objectType: VULNERABILITY_STATUS_ENUM.objectType,
    field: VULNERABILITY_STATUS_ENUM.field,
    icon: ShieldAlert,
  },
  'Finding Statuses': {
    label: 'Finding Statuses',
    objectType: FINDING_STATUS_ENUM.objectType,
    field: FINDING_STATUS_ENUM.field,
    icon: SearchCheck,
  },
  'Vendor Categories': {
    label: 'Vendor Categories',
    objectType: ENTITY_CATEGORY_ENUM.objectType,
    field: ENTITY_CATEGORY_ENUM.field,
    icon: Shapes,
  },
  'Review Categories': {
    label: 'Review Categories',
    objectType: REVIEW_KIND_ENUM.objectType,
    field: REVIEW_KIND_ENUM.field,
    icon: MessageSquareMore,
  },
  'Review Classifications': {
    label: 'Review Classifications',
    objectType: REVIEW_CLASSIFICATION_ENUM.objectType,
    field: REVIEW_CLASSIFICATION_ENUM.field,
    icon: Tags,
  },
}

const TYPED_ENUM_GROUPS = Object.keys(ENUM_GROUP_MAP)
  .filter((group) => group !== ALL_ENUMS_GROUP)
  .sort(compareNatural)

export const ENUM_GROUP_OPTIONS = [ALL_ENUMS_GROUP, ...TYPED_ENUM_GROUPS].map((value) => ({ value, label: ENUM_GROUP_MAP[value].label }))

export const ENUM_OWNERSHIPS = ['all', 'system', 'custom'] as const

export type TEnumOwnership = (typeof ENUM_OWNERSHIPS)[number]

export const DEFAULT_ENUM_OWNERSHIP: TEnumOwnership = 'all'

export const ENUM_OWNERSHIP_MAP: Record<TEnumOwnership, { label: string; where: CustomTypeEnumWhereInput }> = {
  all: { label: 'All', where: {} },
  system: { label: 'System', where: { systemOwned: true } },
  custom: { label: 'Custom', where: { or: [{ systemOwned: false }, { systemOwnedIsNil: true }] } },
}

export const getEnumFilter = (view: string, search: string, ownership: TEnumOwnership): CustomTypeEnumWhereInput => {
  const filter: CustomTypeEnumWhereInput = { nameContainsFold: search, ...ENUM_OWNERSHIP_MAP[ownership].where }
  const config = ENUM_GROUP_MAP[view]

  if (!config || view === ALL_ENUMS_GROUP) return filter

  if (config.objectType) filter.objectType = toApiObjectType(config.objectType)
  if (config.field) filter.field = config.field

  return filter
}
