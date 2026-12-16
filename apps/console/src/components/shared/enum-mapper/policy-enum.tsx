import { Archive, CalendarClock, CircleDot, FileCheck2, FilePen, GitFork, Link, MessageCircle, ScanEye, Settings2, ShieldCheck, Stamp, Tag, UsersRound, Wrench, type LucideIcon } from 'lucide-react'
import { type ControlImplementationDocumentStatus, InternalPolicyDocumentManagementMode, InternalPolicyDocumentStatus, ProcedureDocumentStatus } from '@repo/codegen/src/schema.ts'
import { Badge } from '@theopenlane/ui/badge'
import { enumToOptions, getEnumLabel } from '@/components/shared/enum-mapper/common-enum'

type TDocumentStatus = InternalPolicyDocumentStatus | ProcedureDocumentStatus | ControlImplementationDocumentStatus

export const DocumentIconMapper: Record<TDocumentStatus, React.ReactNode> = {
  [InternalPolicyDocumentStatus.APPROVED]: <Stamp height={16} width={16} className="text-approved" />,
  [InternalPolicyDocumentStatus.DRAFT]: <FilePen height={16} width={16} className="text-draft" />,
  [InternalPolicyDocumentStatus.NEEDS_APPROVAL]: <ScanEye height={16} width={16} className="text-needs-approval" />,
  [InternalPolicyDocumentStatus.PUBLISHED]: <FileCheck2 height={16} width={16} className="text-published" />,
  [InternalPolicyDocumentStatus.ARCHIVED]: <Archive height={16} width={16} className="text-archived" />,
  [InternalPolicyDocumentStatus.PENDING]: <Wrench height={16} width={16} className="text-pending" />,
}

const DocumentStatusColorMapper: Record<TDocumentStatus, string> = {
  [InternalPolicyDocumentStatus.DRAFT]: 'text-document-draft-text bg-document-draft-muted border-document-draft-border',
  [InternalPolicyDocumentStatus.APPROVED]: 'text-document-approved-text bg-document-approved-muted border-document-approved-border',
  [InternalPolicyDocumentStatus.NEEDS_APPROVAL]: 'text-document-needs-approval-text bg-document-needs-approval-muted border-document-needs-approval-border',
  [InternalPolicyDocumentStatus.PUBLISHED]: 'text-document-published-text bg-document-published-muted border-document-published-border',
  [InternalPolicyDocumentStatus.ARCHIVED]: 'text-document-archived-text bg-document-archived-muted border-document-archived-border',
  [InternalPolicyDocumentStatus.PENDING]: 'text-document-pending-text bg-document-pending-muted border-document-pending-border',
}

export const getDocumentStatusClassName = (status: TDocumentStatus) => DocumentStatusColorMapper[status] ?? ''

export function DocumentStatusBadge({ status }: { status: TDocumentStatus }) {
  return (
    <Badge variant="outline" className={`flex items-center text-center gap-2 ${getDocumentStatusClassName(status)}`}>
      {getEnumLabel(status)}
    </Badge>
  )
}

export const DocumentStatusTooltips: Record<TDocumentStatus, string> = {
  [InternalPolicyDocumentStatus.APPROVED]: 'The document has been approved by the a user, it needs to be published to be used within the program.',
  [InternalPolicyDocumentStatus.DRAFT]: 'The document is a draft and has not been approved.',
  [InternalPolicyDocumentStatus.NEEDS_APPROVAL]: 'The document needs approval from the approver group.',
  [InternalPolicyDocumentStatus.PUBLISHED]: 'The document has been published and the active version used within the organization.',
  [InternalPolicyDocumentStatus.ARCHIVED]: 'The document has been archived and is no longer available.',
  [InternalPolicyDocumentStatus.PENDING]: 'The document is pending updates and will require approval afterwards.',
}

export enum PoliciesProceduresFilterIconName {
  ApproverGroup = 'ApproverGroup',
  Control = 'Control',
  Subcontrol = 'Subcontrol',
  Type = 'Type',
  ReviewDue = 'ReviewDue',
  Status = 'Status',
  ProgramName = 'ProgramName',
  LinkedControls = 'LinkedControls',
  Comments = 'Comments',
}

export const FilterIcons: Record<PoliciesProceduresFilterIconName, LucideIcon> = {
  [PoliciesProceduresFilterIconName.ApproverGroup]: UsersRound,
  [PoliciesProceduresFilterIconName.Control]: Settings2,
  [PoliciesProceduresFilterIconName.Subcontrol]: GitFork,
  [PoliciesProceduresFilterIconName.Type]: Tag,
  [PoliciesProceduresFilterIconName.ReviewDue]: CalendarClock,
  [PoliciesProceduresFilterIconName.Status]: CircleDot,
  [PoliciesProceduresFilterIconName.ProgramName]: ShieldCheck,
  [PoliciesProceduresFilterIconName.LinkedControls]: Link,
  [PoliciesProceduresFilterIconName.Comments]: MessageCircle,
}

// Status options for select dropdowns
export const InternalPolicyStatusOptions = Object.values(InternalPolicyDocumentStatus).map((value) => ({
  label: value
    .split('_')
    .map((word) => word.charAt(0) + word.slice(1).toLowerCase())
    .join(' '),
  value,
}))

export const ProcedureStatusOptions = Object.values(ProcedureDocumentStatus).map((value) => ({
  label: value
    .split('_')
    .map((word) => word.charAt(0) + word.slice(1).toLowerCase())
    .join(' '),
  value,
}))

// Status options for table filters (using Object.entries for key-value pairs)
export const InternalPolicyStatusFilterOptions = Object.entries(InternalPolicyDocumentStatus).map(([key, value]) => ({
  label: key
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase()),
  value,
}))

export const ProcedureStatusFilterOptions = Object.entries(ProcedureDocumentStatus).map(([key, value]) => ({
  label: key
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase()),
  value,
}))

const MANAGEMENT_MODE_LABELS: Partial<Record<InternalPolicyDocumentManagementMode, string>> = {
  [InternalPolicyDocumentManagementMode.OPENLANE_MANAGED]: 'Manage in Openlane',
  [InternalPolicyDocumentManagementMode.EXTERNAL_REFERENCE]: 'Keep as uploaded document',
  [InternalPolicyDocumentManagementMode.INTEGRATION]: 'Sync from integration',
}

export const ManagementModeOptions = enumToOptions(InternalPolicyDocumentManagementMode, MANAGEMENT_MODE_LABELS).filter((option) => option.value !== InternalPolicyDocumentManagementMode.INTEGRATION)

export const ManagementModeLabel = (mode: InternalPolicyDocumentManagementMode | null | undefined): string => {
  const resolved = mode ?? InternalPolicyDocumentManagementMode.OPENLANE_MANAGED
  return MANAGEMENT_MODE_LABELS[resolved] ?? getEnumLabel(resolved)
}
