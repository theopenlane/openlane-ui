'use client'

import React from 'react'
import { ExternalLink } from 'lucide-react'
import { Sheet, SheetContent } from '@theopenlane/ui/sheet'
import { SlideoutHeader, type SlideoutPrimaryAction } from '@/components/shared/crud-base/slideout-header'
import { ObjectAssociationNodeEnum } from '@/components/shared/object-association/types/object-association-types'
import type { SheetKind } from '@/providers/sheet-navigation-provider'
import {
  DocumentSheetSkeleton,
  EvidenceSheetSkeleton,
  FieldCardsSheetSkeleton,
  RemediationSheetSkeleton,
  RiskSheetSkeleton,
  ScanSheetSkeleton,
  SummarySheetSkeleton,
  TaskSheetSkeleton,
  VulnerabilitySheetSkeleton,
} from './detail-sheet-skeletons'
import { DETAIL_SHEET_WIDTH, EVIDENCE_SHEET_WIDTH, SCAN_SHEET_WIDTH, TASK_SHEET_WIDTH } from './sheet-widths'

type LoadingSheetLayout = {
  title: string
  skeleton: React.ReactNode
  width?: { minWidth: number | string; initialWidth: number | string }
  hasFullPageLink?: boolean
}

const LAYOUTS: Record<SheetKind, LoadingSheetLayout> = {
  [ObjectAssociationNodeEnum.POLICY]: { title: 'Policy', skeleton: <DocumentSheetSkeleton />, hasFullPageLink: true },
  [ObjectAssociationNodeEnum.PROCEDURE]: { title: 'Procedure', skeleton: <DocumentSheetSkeleton />, hasFullPageLink: true },
  [ObjectAssociationNodeEnum.VULNERABILITY]: { title: 'Vulnerability', skeleton: <VulnerabilitySheetSkeleton />, hasFullPageLink: true },
  [ObjectAssociationNodeEnum.RISKS]: { title: 'Risk', skeleton: <RiskSheetSkeleton />, hasFullPageLink: true },
  [ObjectAssociationNodeEnum.SCAN]: { title: 'Scan', skeleton: <ScanSheetSkeleton />, width: SCAN_SHEET_WIDTH },
  [ObjectAssociationNodeEnum.FINDING]: { title: 'Finding', skeleton: <FieldCardsSheetSkeleton />, hasFullPageLink: true },
  [ObjectAssociationNodeEnum.REMEDIATION]: { title: 'Remediation', skeleton: <RemediationSheetSkeleton /> },
  [ObjectAssociationNodeEnum.ASSET]: { title: 'Asset', skeleton: <FieldCardsSheetSkeleton />, hasFullPageLink: true },
  [ObjectAssociationNodeEnum.CONTROL_OBJECTIVE]: { title: 'Control Objective', skeleton: <SummarySheetSkeleton columnCount={5} /> },
  [ObjectAssociationNodeEnum.CONTROL_IMPLEMENTATION]: { title: 'Control Implementation', skeleton: <SummarySheetSkeleton columnCount={3} />, hasFullPageLink: true },
  [ObjectAssociationNodeEnum.TASK]: { title: 'Task', skeleton: <TaskSheetSkeleton />, width: TASK_SHEET_WIDTH },
  [ObjectAssociationNodeEnum.EVIDENCE]: { title: 'Evidence', skeleton: <EvidenceSheetSkeleton />, width: EVIDENCE_SHEET_WIDTH },
  [ObjectAssociationNodeEnum.ENTITY]: { title: 'Vendor', skeleton: <FieldCardsSheetSkeleton />, hasFullPageLink: true },
  [ObjectAssociationNodeEnum.IDENTITY_HOLDER]: { title: 'Personnel', skeleton: <FieldCardsSheetSkeleton />, hasFullPageLink: true },
  [ObjectAssociationNodeEnum.CONTACT]: { title: 'Contact', skeleton: <FieldCardsSheetSkeleton />, hasFullPageLink: true },
  [ObjectAssociationNodeEnum.SYSTEM_DETAIL]: { title: 'System Detail', skeleton: <FieldCardsSheetSkeleton /> },
  [ObjectAssociationNodeEnum.REVIEW]: { title: 'Review', skeleton: <FieldCardsSheetSkeleton /> },
}

const FULL_PAGE_PLACEHOLDER: SlideoutPrimaryAction = {
  label: 'Open full page',
  icon: <ExternalLink size={16} />,
  variant: 'secondary',
  disabled: true,
}

type LoadingSheetProps = {
  kind: SheetKind
  onClose: () => void
}

export const LoadingSheet = ({ kind, onClose }: LoadingSheetProps) => {
  const { title, skeleton, width = DETAIL_SHEET_WIDTH, hasFullPageLink } = LAYOUTS[kind]

  return (
    <Sheet open onOpenChange={(open) => !open && onClose()}>
      <SheetContent {...width} className="flex flex-col" header={<SlideoutHeader title={title} onClose={onClose} primaryAction={hasFullPageLink ? FULL_PAGE_PLACEHOLDER : undefined} />}>
        {skeleton}
      </SheetContent>
    </Sheet>
  )
}
