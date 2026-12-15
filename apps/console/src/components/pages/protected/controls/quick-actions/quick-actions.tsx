'use client'

import React, { useMemo, useState } from 'react'
import { Button } from '@theopenlane/ui/button'
import { PlusSquare, Upload, CheckCircle2, Target, GitBranch, ClipboardCheck } from 'lucide-react'
import { CreateTaskDialog } from '@/components/pages/protected/tasks/create-task/dialog/create-task-dialog.tsx'
import { ObjectTypeObjects } from '@/components/shared/object-association/object-association-config.ts'
import Link from 'next/link'
import EvidenceCreateSheet from '@/components/pages/protected/evidence/evidence-create-sheet'
import CreateControlReviewSheet from '@/components/pages/protected/controls/quick-actions/create-control-review-sheet'
import CreateControlImplementationSheet from '@/components/pages/protected/controls/tabs/implementation/control-implementation-components/create-control-implementation-sheet'
import type { TObjectAssociationMap } from '@/components/shared/object-association/types/TObjectAssociationMap.ts'
import QuickActionsBar, { type QuickActionItem } from '@/components/shared/crud-base/quick-actions/quick-actions-bar'
import { Globe } from 'lucide-react'
import { useIsAuditor } from '@/lib/graphql-hooks/member'
import { buildEvidenceControlParam } from '@/components/pages/protected/controls/evidence-data'
import { useEvidenceFormData } from '@/components/pages/protected/controls/use-evidence-form-data'
import CreateControlObjectiveSheet from '../tabs/implementation/control-objectives-components/create-control-objective-sheet'
import PublicRepresentationDialog from '@/components/pages/protected/controls/public-representation-dialog'
import { ObjectTypes } from '@repo/codegen/src/type-names'
import MenuItem from '@/components/shared/menu/menu-item'
import type { ControlByIdNode } from '@/lib/graphql-hooks/control'
import type { SubcontrolByIdNode } from '@/lib/graphql-hooks/subcontrol'
import { isPlateValueEmpty } from '@/components/shared/plate/plate-utils'

const EDIT_RESTRICTED_IDS = new Set(['add-implementation', 'add-objective', 'create-subcontrol', 'map-control', 'add-public-representation'])

type ControlLike = Pick<NonNullable<ControlByIdNode>, 'id' | 'referenceFramework' | 'refCode' | 'publicRepresentation'>

type SubcontrolLike = Pick<NonNullable<SubcontrolByIdNode>, 'id' | 'referenceFramework' | 'refCode' | 'publicRepresentation' | 'controlObjectives'>

type BaseQuickActionsProps = {
  controlId: string
  canEdit: boolean
}

type ControlQuickActionsProps = BaseQuickActionsProps & {
  kind: 'control'
  control: ControlLike
}

type SubcontrolQuickActionsProps = BaseQuickActionsProps & {
  kind: 'subcontrol'
  subcontrolId: string
  subcontrol: SubcontrolLike
}

type QuickActionsProps = ControlQuickActionsProps | SubcontrolQuickActionsProps

const ControlQuickActions: React.FC<QuickActionsProps> = (props) => {
  const [isEvidenceSheetOpen, setIsEvidenceSheetOpen] = useState(false)
  const [showCreateImplementationSheet, setShowCreateImplementationSheet] = useState(false)
  const [showCreateObjectiveSheet, setShowCreateObjectiveSheet] = useState(false)
  const [showCreateReviewSheet, setShowCreateReviewSheet] = useState(false)
  const [showPublicRepresentationDialog, setShowPublicRepresentationDialog] = useState(false)

  const { isAuditor } = useIsAuditor()
  const isSubcontrol = props.kind === 'subcontrol'
  const subcontrolId = isSubcontrol ? props.subcontrolId : undefined
  const controlId = props.controlId
  const controlData = props.kind === 'control' ? props.control : undefined
  const subcontrolData = props.kind === 'subcontrol' ? props.subcontrol : undefined

  const evidenceControlParam = useMemo(() => {
    if (isSubcontrol) return undefined
    return buildEvidenceControlParam(controlData)
  }, [controlData, isSubcontrol])

  const { formData: evidenceFormData, isPrefillReady: isEvidencePrefillReady } = useEvidenceFormData(
    props.kind === 'subcontrol' ? { kind: 'subcontrol', subcontrol: subcontrolData ?? null } : { kind: 'control', control: controlData ?? null },
  )

  const taskInitialData = useMemo<TObjectAssociationMap>(() => {
    if (isSubcontrol) {
      return { subcontrolIDs: subcontrolId ? [subcontrolId] : [] }
    }

    return { controlIDs: controlId ? [controlId] : [] }
  }, [isSubcontrol, controlId, subcontrolId])

  const publicRepresentation = isSubcontrol ? subcontrolData?.publicRepresentation : controlData?.publicRepresentation
  const hasPublicRepresentation = useMemo(() => !isPlateValueEmpty(publicRepresentation), [publicRepresentation])

  const actions = useMemo<QuickActionItem[]>(() => {
    const baseActions: QuickActionItem[] = [
      {
        id: 'add-implementation',
        label: 'Implementation',
        icon: <PlusSquare size={16} />,
        onClick: () => setShowCreateImplementationSheet(true),
      },
      {
        id: 'add-objective',
        label: 'Objective',
        icon: <Target size={16} />,
        onClick: () => setShowCreateObjectiveSheet(true),
      },
      {
        id: 'upload-evidence',
        label: 'Evidence',
        icon: <Upload size={16} />,
        onClick: () => setIsEvidenceSheetOpen(true),
        disabled: !isEvidencePrefillReady,
      },
      {
        id: 'create-task',
        label: 'Task',
        icon: <CheckCircle2 size={16} />,
      },
      ...(isAuditor
        ? [
            {
              id: 'create-review',
              label: 'Review',
              icon: <ClipboardCheck size={16} />,
              onClick: () => setShowCreateReviewSheet(true),
            },
          ]
        : []),
    ]

    if (isSubcontrol) {
      return [
        ...baseActions,
        {
          id: 'map-control',
          label: 'Map Control',
          icon: <GitBranch size={16} />,
          href: `/controls/${controlId}/${subcontrolId}/map-control`,
        },
        ...(hasPublicRepresentation
          ? []
          : [
              {
                id: 'add-public-representation',
                label: 'Public Representation',
                icon: <Globe size={16} />,
                onClick: () => setShowPublicRepresentationDialog(true),
              },
            ]),
      ]
    }

    return [
      ...baseActions,
      {
        id: 'create-subcontrol',
        label: 'Subcontrol',
        icon: <PlusSquare size={16} />,
        href: `/controls/${controlId}/create-subcontrol`,
      },
      {
        id: 'map-control',
        label: 'Map Control',
        icon: <GitBranch size={16} />,
        href: `/controls/${controlId}/map-control`,
      },
      ...(hasPublicRepresentation
        ? []
        : [
            {
              id: 'add-public-representation',
              label: 'Public Representation',
              icon: <Globe size={16} />,
              onClick: () => setShowPublicRepresentationDialog(true),
            },
          ]),
    ]
  }, [isSubcontrol, controlId, subcontrolId, isAuditor, hasPublicRepresentation, isEvidencePrefillReady])

  const filteredActions = useMemo(() => {
    if (props.canEdit) return actions
    return actions.filter((action) => !EDIT_RESTRICTED_IDS.has(action.id))
  }, [actions, props.canEdit])

  const renderActionButton = (action: QuickActionItem, { inMenu }: { inMenu: boolean }) => {
    if (action.id === 'create-task' && !inMenu) {
      return (
        <CreateTaskDialog
          key={action.id}
          trigger={
            <Button type="button" variant="secondary" className="h-8 shrink-0 whitespace-nowrap px-3" icon={action.icon} iconPosition="left">
              {action.label}
            </Button>
          }
          defaultSelectedObject={isSubcontrol ? ObjectTypeObjects.SUB_CONTROL : ObjectTypeObjects.CONTROL}
          initialData={taskInitialData}
          hideObjectAssociation
        />
      )
    }

    if (action.href) {
      if (inMenu) {
        return (
          <MenuItem key={action.id} href={action.href} icon={action.icon}>
            {action.label}
          </MenuItem>
        )
      }
      return (
        <Link key={action.id} href={action.href}>
          <Button type="button" variant="secondary" className="h-8 shrink-0 whitespace-nowrap px-3" icon={action.icon} iconPosition="left">
            {action.label}
          </Button>
        </Link>
      )
    }

    if (inMenu) {
      return (
        <MenuItem icon={action.icon} key={action.id} onSelect={action.onClick} disabled={action.disabled}>
          {action.label}
        </MenuItem>
      )
    }

    return (
      <Button
        key={action.id}
        type="button"
        variant="secondary"
        className="h-8 shrink-0 whitespace-nowrap px-3"
        icon={action.icon}
        iconPosition="left"
        onClick={action.onClick}
        disabled={action.disabled}
      >
        {action.label}
      </Button>
    )
  }

  const controlParam = useMemo(() => {
    if (isSubcontrol) {
      const referenceFramework = Object.values(evidenceFormData.subcontrolReferenceFramework ?? {})[0] ?? ''
      const refCode = evidenceFormData.subcontrolRefCodes?.[0] ?? ''
      return {
        id: evidenceFormData.subcontrolID ?? subcontrolId ?? '',
        referenceFramework,
        refCode,
        __typename: ObjectTypes.SUBCONTROL,
      }
    }

    const referenceFramework = evidenceControlParam?.referenceFramework ?? evidenceFormData.referenceFramework ?? {}
    const controlRefCodes = evidenceControlParam?.controlRefCodes ?? evidenceFormData.controlRefCodes ?? []
    return {
      id: evidenceControlParam?.id ?? evidenceFormData.controlID ?? controlId,
      referenceFramework: Object.values(referenceFramework)[0] ?? '',
      refCode: controlRefCodes[0] ?? '',
      __typename: ObjectTypes.CONTROL,
    }
  }, [evidenceFormData, isSubcontrol, controlId, subcontrolId, evidenceControlParam])

  return (
    <div className="space-y-3">
      <QuickActionsBar actions={filteredActions} renderAction={renderActionButton} />
      <EvidenceCreateSheet
        open={isEvidenceSheetOpen}
        onEvidenceCreateSuccess={() => setIsEvidenceSheetOpen(false)}
        onOpenChange={setIsEvidenceSheetOpen}
        formData={isEvidencePrefillReady ? evidenceFormData : undefined}
        controlParam={[controlParam]}
        allowedObjectTypes={[ObjectTypeObjects.CONTROL_IMPLEMENTATION, ObjectTypeObjects.CONTROL_OBJECTIVE, ObjectTypeObjects.SCAN, ObjectTypeObjects.TASK]}
        defaultSelectedObject={ObjectTypeObjects.TASK}
      />
      <CreateControlImplementationSheet open={showCreateImplementationSheet} onOpenChange={setShowCreateImplementationSheet} createDefaults={taskInitialData} />
      <CreateControlObjectiveSheet open={showCreateObjectiveSheet} onOpenChange={setShowCreateObjectiveSheet} />
      {showPublicRepresentationDialog && <PublicRepresentationDialog open onOpenChange={setShowPublicRepresentationDialog} controlId={controlId} subcontrolId={subcontrolId} />}
      {isAuditor && <CreateControlReviewSheet open={showCreateReviewSheet} onOpenChange={setShowCreateReviewSheet} controlId={controlId} subcontrolId={subcontrolId} />}
    </div>
  )
}

export default ControlQuickActions
