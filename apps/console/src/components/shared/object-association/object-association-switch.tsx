import { CardTitle } from '@theopenlane/ui/cardpanel'
import React, { useRef, useState } from 'react'
import { ArrowLeft, ChevronsDownUp, ChevronsUpDown, Expand, LayoutList, List, Waypoints } from 'lucide-react'
import ObjectAssociationGraph from '@/components/shared/object-association/object-association-graph.tsx'
import { SetControlAssociationDialog } from '@/components/pages/protected/controls/set-control-association-dialog'
import { Button } from '@theopenlane/ui/button'
import { ObjectAssociationNodeEnum, type Section, type TCenterNode, getCenterNodeObjectName } from '@/components/shared/object-association/types/object-association-types.ts'
import AssociatedObjectsAccordion from '@/components/shared/object-association/associated-objects-accordion.tsx'
import { SetPolicyAssociationDialog } from '@/components/pages/protected/policies/set-policy-association-dialog'
import { SetProcedureAssociationDialog } from '@/components/pages/protected/procedures/set-procedure-association-dialog'
import { SetRiskAssociationDialog } from '@/components/pages/protected/risks/set-risk-association-dialog'
import { SetVendorAssociationDialog } from '@/components/pages/protected/vendors/set-vendor-association-dialog'
import { SetVulnerabilityAssociationDialog } from '@/components/pages/protected/vulnerabilities/set-vulnerability-association-dialog'
import { SetFindingAssociationDialog } from '@/components/pages/protected/findings/set-finding-association-dialog'
import { SetAssetAssociationDialog } from '@/components/pages/protected/assets/set-asset-association-dialog'
import { SetControlImplementationAssociationDialog } from '@/components/pages/protected/control-implementations/set-control-implementation-association-dialog'
import { SetPersonnelAssociationDialog } from '@/components/pages/protected/personnel/set-personnel-association-dialog'

type TObjectAssociationSwitchProps = {
  controlId?: string
  sections: Section
  centerNode: TCenterNode
  canEdit: boolean
  onRemoveAssociation?: (objectId: string, kind: string) => void
}

const ObjectAssociationSwitch: React.FC<TObjectAssociationSwitchProps> = ({ sections, centerNode, canEdit, controlId, onRemoveAssociation }) => {
  const [isGraphView, setIsGraphView] = useState<boolean>(true)
  const [toggleAll, setToggleAll] = useState<boolean>(false)
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false)
  const [activeGroup, setActiveGroup] = useState<string | null>(null)
  const clearGroupRef = useRef<(() => void) | null>(null)

  const handleAssociationDialog = () => {
    if (!canEdit) {
      return
    }

    const nodeId = centerNode?.node?.id
    if (!nodeId) return null

    switch (centerNode.type) {
      case ObjectAssociationNodeEnum.CONTROL:
        return <SetControlAssociationDialog controlId={nodeId} />
      case ObjectAssociationNodeEnum.SUBCONTROL:
        return <SetControlAssociationDialog subcontrolId={nodeId} />
      case ObjectAssociationNodeEnum.POLICY:
        return <SetPolicyAssociationDialog policyId={nodeId} />
      case ObjectAssociationNodeEnum.PROCEDURE:
        return <SetProcedureAssociationDialog procedureId={nodeId} />
      case ObjectAssociationNodeEnum.RISKS:
        return <SetRiskAssociationDialog riskId={nodeId} />
      case ObjectAssociationNodeEnum.ENTITY:
        return <SetVendorAssociationDialog entityId={nodeId} />
      case ObjectAssociationNodeEnum.IDENTITY_HOLDER:
        return <SetPersonnelAssociationDialog identityHolderId={nodeId} />
      case ObjectAssociationNodeEnum.VULNERABILITY:
        return <SetVulnerabilityAssociationDialog vulnerabilityId={nodeId} />
      case ObjectAssociationNodeEnum.FINDING:
        return <SetFindingAssociationDialog findingId={nodeId} />
      case ObjectAssociationNodeEnum.ASSET:
        return <SetAssetAssociationDialog assetId={nodeId} />
      case ObjectAssociationNodeEnum.CONTROL_IMPLEMENTATION:
        return <SetControlImplementationAssociationDialog controlImplementationId={nodeId} />
      case ObjectAssociationNodeEnum.SCAN:
      case ObjectAssociationNodeEnum.REVIEW:
      case ObjectAssociationNodeEnum.REMEDIATION:
        return null
    }
  }

  return (
    <div className="rounded-lg border dark:bg-card light:bg-secondary shadow-xs p-4">
      <div className="flex items-center justify-between mb-4">
        {activeGroup ? (
          <button onClick={() => clearGroupRef.current?.()} className="flex items-center gap-1 text-sm text-foreground w-fit">
            <ArrowLeft size={16} />
            <span>Back</span>
          </button>
        ) : (
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <CardTitle as="h2" className="p-0">
                Associated Objects
              </CardTitle>
              <div className="flex gap-2">
                <div role="group" aria-label="Associations view" data-testid="assoc-view-toggle" className="flex items-center p-1 bg-background border rounded-lg overflow-hidden">
                  <Button
                    type="button"
                    variant={!isGraphView ? 'transparent' : 'secondary'}
                    size="sm"
                    className="mr-1 h-6"
                    style={{ boxShadow: 'none', outline: 'none', border: 'none' }}
                    descriptiveTooltipText="Graph view"
                    aria-pressed={isGraphView}
                    onClick={() => setIsGraphView(true)}
                  >
                    <Waypoints size={14} />
                  </Button>
                  <Button
                    type="button"
                    variant={isGraphView ? 'transparent' : 'secondary'}
                    size="sm"
                    className="h-6"
                    style={{ boxShadow: 'none', outline: 'none', border: 'none' }}
                    descriptiveTooltipText="List view"
                    aria-pressed={!isGraphView}
                    onClick={() => setIsGraphView(false)}
                  >
                    <LayoutList size={14} />
                  </Button>
                </div>
                {!isGraphView && (
                  <Button
                    type="button"
                    className="self-center"
                    variant="secondary"
                    descriptiveTooltipText={toggleAll ? 'Collapse associated objects' : 'Expand associated objects'}
                    onClick={() => setToggleAll((prevState) => !prevState)}
                  >
                    <List size={16} />
                    {!toggleAll ? <ChevronsDownUp size={16} /> : <ChevronsUpDown size={16} />}
                  </Button>
                )}
              </div>
            </div>
            <p className="text-sm text-muted-foreground pt-2">This shows objects directly associated with {getCenterNodeObjectName(centerNode)}. This does not include objects linked by inheritance</p>
          </div>
        )}
      </div>

      {!isGraphView ? (
        <AssociatedObjectsAccordion sections={sections} toggleAll={toggleAll} removable={canEdit && !!onRemoveAssociation} onRemove={onRemoveAssociation} />
      ) : (
        <ObjectAssociationGraph
          controlId={controlId}
          closeFullScreen={() => setIsFullscreen(false)}
          centerNode={centerNode}
          sections={sections}
          isFullscreen={isFullscreen}
          onGroupSelect={setActiveGroup}
          clearGroupRef={clearGroupRef}
          removable={canEdit && !!onRemoveAssociation}
          onRemove={onRemoveAssociation}
        />
      )}
      {isGraphView && !activeGroup && (
        <div className="flex items-center justify-between">
          <Button type="button" className="h-8 px-2!" variant="secondary" descriptiveTooltipText="Fullscreen graph view" onClick={() => setIsFullscreen((prevState) => !prevState)}>
            <div className="flex">
              <Expand size={16} />
            </div>
          </Button>
          {handleAssociationDialog()}
        </div>
      )}
    </div>
  )
}

export default ObjectAssociationSwitch
