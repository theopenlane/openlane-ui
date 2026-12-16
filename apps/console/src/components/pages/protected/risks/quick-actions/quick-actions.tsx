'use client'

import React, { useMemo, useState } from 'react'
import { Button } from '@theopenlane/ui/button'
import { CheckCircle2, UserRoundSearch, SlidersHorizontal, CheckCheck, ListCheck, UserPlus } from 'lucide-react'
import { CreateTaskDialog } from '@/components/pages/protected/tasks/create-task/dialog/create-task-dialog.tsx'
import { ObjectTypeObjects } from '@/components/shared/object-association/object-association-config.ts'
import Link from 'next/link'
import type { TObjectAssociationMap } from '@/components/shared/object-association/types/TObjectAssociationMap.ts'
import QuickActionsBar, { type QuickActionItem } from '@/components/shared/crud-base/quick-actions/quick-actions-bar'
import RiskReviewSheet from '../risk-review/risk-review-sheet'
import AssignReviewDialog from '../risk-review/assign-review-dialog'
import { type TRiskReviewRisk } from '../risk-review/risk-review-utils'
import { RiskRiskDecision, RiskRiskStatus, type UpdateRiskInput } from '@repo/codegen/src/schema'
import { usePersistFormField, type TPersistOptions } from '@/components/shared/crud-base/persist-form-field'
import { type EditRisksFormData } from '../view/hooks/use-form-schema'
import { RiskDecisionDialog } from './decision-dialog'
import { useSmartRouter } from '@/hooks/useSmartRouter'
import MenuItem from '@/components/shared/menu/menu-item'

const EDIT_RESTRICTED_IDS = new Set(['mark-as-remediated', 'add-review', 'assign-review', 'set-risk-decision', 'add-action-plan'])

type RiskQuickActionsProps = {
  risk: TRiskReviewRisk
  canEdit: boolean
  handleUpdate: (input: UpdateRiskInput, options?: TPersistOptions) => Promise<void>
}

const RiskQuickActions: React.FC<RiskQuickActionsProps> = (props) => {
  const [isCreateReviewOpen, setIsCreateReviewOpen] = useState(false)
  const [isAssignReviewOpen, setIsAssignReviewOpen] = useState(false)
  const [isDecisionDialogOpen, setIsDecisionDialogOpen] = useState(false)
  const { replace } = useSmartRouter()

  const persistField = usePersistFormField<EditRisksFormData>()

  const taskInitialData = useMemo<TObjectAssociationMap>(() => {
    return { riskIDs: [props.risk.id] }
  }, [props.risk.id])

  const actions = useMemo<QuickActionItem[]>(() => {
    const baseActions: QuickActionItem[] = [
      {
        id: 'add-action-plan',
        label: 'Create Action Plan',
        icon: <ListCheck size={16} />,
        onClick: () => replace({ tab: 'mitigation', create: 'true' }),
      },
      {
        id: 'add-review',
        label: 'Start Review',
        icon: <UserRoundSearch size={16} />,
        onClick: () => setIsCreateReviewOpen(true),
      },
      {
        id: 'assign-review',
        label: 'Assign Review',
        icon: <UserPlus size={16} />,
        onClick: () => setIsAssignReviewOpen(true),
      },
      {
        id: 'set-risk-decision',
        label: 'Set Risk Decision',
        icon: <SlidersHorizontal size={16} />,
        onClick: () => setIsDecisionDialogOpen(true),
      },
      {
        id: 'mark-as-remediated',
        label: 'Mark as Remediated',
        icon: <CheckCheck size={16} />,
        onClick: async () => {
          const save = props.handleUpdate({ status: RiskRiskStatus.MITIGATED, riskDecision: RiskRiskDecision.MITIGATE }, { throwOnError: true })
          await Promise.all([persistField('status', RiskRiskStatus.MITIGATED, () => save), persistField('riskDecision', RiskRiskDecision.MITIGATE, () => save)])
        },
      },
      {
        id: 'create-task',
        label: 'Create Task',
        icon: <CheckCircle2 size={16} />,
      },
    ]

    return [...baseActions]
  }, [persistField, props, replace])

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
          defaultSelectedObject={ObjectTypeObjects.RISK}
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
        <MenuItem icon={action.icon} key={action.id} onSelect={action.onClick}>
          {action.label}
        </MenuItem>
      )
    }

    return (
      <Button key={action.id} type="button" variant="secondary" className="h-8 shrink-0 whitespace-nowrap px-3" icon={action.icon} iconPosition="left" onClick={action.onClick}>
        {action.label}
      </Button>
    )
  }

  return (
    <div className="space-y-3">
      <QuickActionsBar actions={filteredActions} renderAction={renderActionButton} />
      {isCreateReviewOpen && <RiskReviewSheet risk={props.risk} canEditRisk={props.canEdit} onClose={() => setIsCreateReviewOpen(false)} />}
      {isAssignReviewOpen && <AssignReviewDialog risk={props.risk} onClose={() => setIsAssignReviewOpen(false)} />}
      {isDecisionDialogOpen && (
        <RiskDecisionDialog
          key="risk-decision-dialog"
          open={isDecisionDialogOpen}
          onOpenChange={setIsDecisionDialogOpen}
          handleUpdate={async (input) => {
            if (!input.riskDecision) return
            const riskDecision = input.riskDecision
            await persistField('riskDecision', riskDecision, (options) => props.handleUpdate({ riskDecision }, options))
          }}
          internalEditing={null}
          setInternalEditing={() => {}}
        />
      )}
    </div>
  )
}

export default RiskQuickActions
