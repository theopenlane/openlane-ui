'use client'

import React, { useMemo } from 'react'
import { TabsContent } from '@theopenlane/ui/tabs'
import ImplementationTab, { useHasImplementationData } from '@/components/pages/protected/controls/tabs/implementation/implementation-tab'
import EvidenceTab from '@/components/pages/protected/controls/tabs/evidence/evidence-tab'
import LinkedControlsTab from '@/components/pages/protected/controls/tabs/linked-controls/linked-controls-tab'
import GuidanceTab from '@/components/pages/protected/controls/tabs/guidance/guidance-tab'
import DocumentationTab from '@/components/pages/protected/controls/tabs/documentation/documentation-tab'
import ActivityTab from '@/components/pages/protected/controls/tabs/activity/activity-tab'
import AssetsScansTab from '@/components/pages/protected/controls/tabs/assets-scans/assets-scans-tab'
import FindingsRisksTab from '@/components/pages/protected/controls/tabs/findings-risks/findings-risks-tab'
import ReviewsTab from '@/components/pages/protected/controls/tabs/reviews/reviews-tab'
import ChecksTab from '@/components/pages/protected/controls/tabs/checks/checks-tab'
import { useCheckFilters } from '@/components/pages/protected/controls/tabs/checks/use-check-filters'
import { useCheckResultsCount } from '@/lib/graphql-hooks/check-result'
import DetailTabs from '@/components/shared/detail-tabs/detail-tabs'
import { SkeletonRows } from '@/components/shared/skeleton/skeleton-rows'
import { useDetailTabs, type TDetailTab } from '@/components/shared/detail-tabs/use-detail-tabs'
import { useGetControlAssociationsById, useGetControlSubcontrols, type ControlByIdNode } from '@/lib/graphql-hooks/control'
import { getNodes } from '@/lib/graphql-hooks/connection'
import { type SubcontrolByIdNode } from '@/lib/graphql-hooks/subcontrol'
import { useMappedEntityRefs } from '@/lib/graphql-hooks/use-mapped-entity-refs'
import { useEvidenceFormData } from '@/components/pages/protected/controls/use-evidence-form-data'
import { type UpdateSubcontrolInput, type UpdateControlInput } from '@repo/codegen/src/schema.ts'
import { useSuggestedPolicies } from '@/components/pages/protected/controls/suggested-policies'

type ControlTabsProps = {
  kind: 'control'
  control: ControlByIdNode
  isEditing: boolean
  data?: ControlByIdNode
  handleUpdate?: (val: UpdateControlInput) => void
  canEdit: boolean
}

type SubcontrolTabsProps = {
  kind: 'subcontrol'
  subcontrol: SubcontrolByIdNode
  isEditing: boolean
  data?: SubcontrolByIdNode
  handleUpdate?: (val: UpdateSubcontrolInput) => void
  canEdit: boolean
}

type TabsProps = ControlTabsProps | SubcontrolTabsProps
type ControlTabValue = 'implementation' | 'evidence' | 'linked-controls' | 'guidance' | 'documentation' | 'assets-scans' | 'findings-risks' | 'checks' | 'reviews' | 'activity'

const CONTROL_TABS: TDetailTab<ControlTabValue>[] = [
  { value: 'implementation', label: 'Implementations' },
  { value: 'linked-controls', label: 'Linked Controls' },
  { value: 'evidence', label: 'Evidence' },
  { value: 'guidance', label: 'Guidance' },
  { value: 'documentation', label: 'Documentation' },
  { value: 'assets-scans', label: 'Assets + Scans' },
  { value: 'findings-risks', label: 'Findings + Risks' },
  { value: 'checks', label: 'Checks' },
  { value: 'reviews', label: 'Reviews' },
  { value: 'activity', label: 'Activity' },
]

const ControlDetailsTabs: React.FC<TabsProps> = (props) => {
  const isSubcontrol = props.kind === 'subcontrol'
  const control = props.kind === 'control' ? props.control : undefined
  const subcontrol = props.kind === 'subcontrol' ? props.subcontrol : undefined
  const { data: controlAssociationsData, isLoading: isAssociationsLoading } = useGetControlAssociationsById(isSubcontrol ? undefined : control?.id)

  const { data: subcontrolsData, isLoading: isSubcontrolsLoading } = useGetControlSubcontrols(isSubcontrol ? undefined : control?.id)
  const isSubcontrolIdsLoading = !isSubcontrol && isSubcontrolsLoading

  const subcontrolIds = useMemo(() => {
    if (isSubcontrol) return subcontrol ? [subcontrol.id] : []
    return getNodes(subcontrolsData?.control.subcontrols).map(({ id }) => id)
  }, [isSubcontrol, subcontrol, subcontrolsData])

  const { mappedControlRefs, mappedSubcontrolRefs } = useMappedEntityRefs(isSubcontrol ? undefined : control?.id)

  const evidenceRequests = isSubcontrol ? (subcontrol as { evidenceRequests?: unknown } | undefined)?.evidenceRequests : (control as { evidenceRequests?: unknown } | undefined)?.evidenceRequests
  const refCode = (isSubcontrol ? subcontrol?.refCode : control?.refCode) ?? ''

  const docsControl = !isSubcontrol && control ? { controlId: control.id, refCode: control.refCode, referenceFramework: control.referenceFramework, source: control.source } : undefined

  const { data: suggestedPolicies } = useSuggestedPolicies(docsControl)
  const documentationAlertCount = suggestedPolicies && !suggestedPolicies.dismissed ? suggestedPolicies.suggestions.length : 0

  const testingProcedures = useMemo(() => {
    const raw = (isSubcontrol ? subcontrol?.testingProcedures : control?.testingProcedures) as
      { referenceId: string; procedures: string[] } | { referenceId: string; procedures: string[] }[] | null | undefined
    if (!raw) return null
    if (Array.isArray(raw)) return raw
    return [raw]
  }, [isSubcontrol, subcontrol?.testingProcedures, control?.testingProcedures])

  const references = (isSubcontrol ? subcontrol?.references : control?.references) as { name: string; url?: string }[] | null | undefined
  const implementationGuidance = (isSubcontrol ? subcontrol?.implementationGuidance : control?.implementationGuidance) as { referenceId: string; guidance: string[] }[] | null
  const controlQuestions = (isSubcontrol ? subcontrol?.controlQuestions : control?.controlQuestions) as string[] | null
  const assessmentMethods = (isSubcontrol ? subcontrol?.assessmentMethods : control?.assessmentMethods) as { id: string; type: 'EXAMINE' | 'INTERVIEW' | 'TEST'; method: string }[] | null
  const assessmentObjectives = (isSubcontrol ? subcontrol?.assessmentObjectives : control?.assessmentObjectives) as { class: string; id: string; objective: string }[] | null

  const hasGuidanceData = useMemo(
    () =>
      Boolean(
        implementationGuidance?.length ||
        controlQuestions?.some((question) => question.trim().length > 0) ||
        assessmentMethods?.length ||
        assessmentObjectives?.length ||
        testingProcedures?.length ||
        references?.some((reference) => reference.name.trim().length > 0),
      ),
    [implementationGuidance, controlQuestions, assessmentMethods, assessmentObjectives, testingProcedures, references],
  )

  // tabs that only list associated records are hidden when there are none.
  // Subcontrol associations carry a subset of the collections, hence the shape
  const associations = controlAssociationsData?.control as Record<string, { totalCount?: number | null } | undefined> | undefined
  const associationCount = (...names: string[]) => names.reduce((total, name) => total + (associations?.[name]?.totalCount ?? 0), 0)

  const hasAssetsScans = associationCount('assets', 'scans') > 0
  const hasFindingsRisks = associationCount('findings', 'risks', 'vulnerabilities') > 0
  const hasReviews = associationCount('reviews') > 0
  const checkFilters = useCheckFilters()
  const checksCountWhere = useMemo(() => ({ hasControlsWith: [{ id: control?.id ?? '' }] }), [control?.id])
  const checksCount = useCheckResultsCount(checksCountWhere, !isSubcontrol && Boolean(control?.id))
  const isChecksCountResolving = !isSubcontrol && (checksCount.isPending || checksCount.isPlaceholderData)
  const hasChecks = !isSubcontrol && !checksCount.isPlaceholderData && (checksCount.data?.checkResults.totalCount ?? 0) > 0

  const { hasData: hasImplementationData, hasPublicRepresentation, isLoading: isImplementationDataLoading } = useHasImplementationData({ publicRepresentation: props.data?.publicRepresentation })

  const emptyTabs = useMemo(() => {
    const empty = new Set<ControlTabValue>()
    if (!hasGuidanceData) empty.add('guidance')
    if (!hasAssetsScans) empty.add('assets-scans')
    if (!hasFindingsRisks) empty.add('findings-risks')
    if (!hasReviews) empty.add('reviews')
    if (!hasChecks) empty.add('checks')
    // hiding it while the queries are still in flight would flash the tab away and move the default tab
    if (!hasImplementationData && !isImplementationDataLoading) empty.add('implementation')
    return empty
  }, [hasGuidanceData, hasAssetsScans, hasFindingsRisks, hasReviews, hasChecks, hasImplementationData, isImplementationDataLoading])

  const tabs = useDetailTabs({
    page: 'control',
    tabs: CONTROL_TABS,
    defaultTab: 'implementation',
    unavailableTabs: emptyTabs,
    isResolving: isAssociationsLoading || isImplementationDataLoading || isChecksCountResolving,
  })

  const { formData: evidenceFormData } = useEvidenceFormData(isSubcontrol ? { kind: 'subcontrol', subcontrol: subcontrol ?? null } : { kind: 'control', control: control ?? null })

  const renderSubcontrolScoped = (content: React.ReactNode) => (isSubcontrolIdsLoading ? <SkeletonRows count={3} height={80} /> : content)

  return (
    <DetailTabs state={tabs} badges={{ documentation: documentationAlertCount }}>
      {(hasImplementationData || isImplementationDataLoading) && (
        <TabsContent value="implementation" className="space-y-6">
          {hasImplementationData ? (
            <ImplementationTab isEditing={props.isEditing} data={props.data} canEdit={props.canEdit} hasPublicRepresentation={hasPublicRepresentation} />
          ) : (
            <SkeletonRows count={3} height={80} />
          )}
        </TabsContent>
      )}

      <TabsContent value="evidence" className="space-y-6">
        {renderSubcontrolScoped(
          <EvidenceTab
            docsControl={docsControl}
            evidenceFormData={evidenceFormData}
            subcontrolIds={subcontrolIds}
            evidenceRequests={evidenceRequests as { documentationType?: string; description?: string }[] | null}
            mappedControlRefs={mappedControlRefs}
            mappedSubcontrolRefs={mappedSubcontrolRefs}
          />,
        )}
      </TabsContent>

      <TabsContent value="linked-controls" className="space-y-6">
        <LinkedControlsTab
          controlId={isSubcontrol ? undefined : control?.id}
          subcontrolId={isSubcontrol ? subcontrol?.id : undefined}
          parentControlId={isSubcontrol ? (subcontrol?.control?.id ?? undefined) : undefined}
          refCode={refCode}
          canEdit={props.canEdit}
          frameworkControl={
            !isSubcontrol && control && control.referenceFramework && control.referenceFramework !== 'CUSTOM'
              ? { id: control.id, refCode: control.refCode, referenceFramework: control.referenceFramework }
              : undefined
          }
        />
      </TabsContent>

      {hasGuidanceData && (
        <TabsContent value="guidance" className="space-y-6">
          <GuidanceTab
            implementationGuidance={implementationGuidance}
            controlQuestions={controlQuestions}
            assessmentMethods={assessmentMethods}
            assessmentObjectives={assessmentObjectives}
            testingProcedures={testingProcedures}
            references={references}
            refCode={refCode}
            controlId={control?.id}
            subcontrolId={subcontrol?.id}
            isSubcontrol={isSubcontrol}
          />
        </TabsContent>
      )}

      <TabsContent value="documentation" className="space-y-6">
        {renderSubcontrolScoped(
          <DocumentationTab
            suggestedPolicies={suggestedPolicies}
            controlId={isSubcontrol ? (subcontrol?.control?.id ?? '') : (control?.id ?? '')}
            subcontrolIds={subcontrolIds}
            canEdit={props.canEdit}
            isSubcontrol={isSubcontrol}
            mappedControlRefs={mappedControlRefs}
            mappedSubcontrolRefs={mappedSubcontrolRefs}
          />,
        )}
      </TabsContent>

      {hasAssetsScans && (
        <TabsContent value="assets-scans" className="space-y-6">
          {renderSubcontrolScoped(<AssetsScansTab controlId={isSubcontrol ? (subcontrol?.control?.id ?? '') : (control?.id ?? '')} subcontrolIds={subcontrolIds} />)}
        </TabsContent>
      )}

      {hasFindingsRisks && (
        <TabsContent value="findings-risks" className="space-y-6">
          {renderSubcontrolScoped(<FindingsRisksTab controlId={isSubcontrol ? (subcontrol?.control?.id ?? '') : (control?.id ?? '')} subcontrolIds={subcontrolIds} />)}
        </TabsContent>
      )}

      {hasChecks && control && (
        <TabsContent value="checks" className="space-y-6">
          <ChecksTab controlId={control.id} filtersState={checkFilters} />
        </TabsContent>
      )}

      {hasReviews && (
        <TabsContent value="reviews" className="space-y-6">
          {renderSubcontrolScoped(<ReviewsTab controlId={isSubcontrol ? (subcontrol?.control?.id ?? '') : (control?.id ?? '')} subcontrolIds={subcontrolIds} />)}
        </TabsContent>
      )}

      <TabsContent value="activity" className="space-y-6">
        {renderSubcontrolScoped(<ActivityTab controlId={isSubcontrol ? undefined : control?.id} subcontrolIds={subcontrolIds} />)}
      </TabsContent>
    </DetailTabs>
  )
}

export default ControlDetailsTabs
