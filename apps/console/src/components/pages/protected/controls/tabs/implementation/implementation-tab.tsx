'use client'

import React, { useMemo } from 'react'
import { useParams } from 'next/navigation'
import { useGetControlImplementationsList } from '@/lib/graphql-hooks/control-implementation'
import { useGetControlObjectivesList } from '@/lib/graphql-hooks/control-objective'
import { controlAssociationFilter } from '@/lib/graphql-hooks/control-association'
import { type ControlImplementationListFieldsFragment, type ControlObjectiveListFieldsFragment, ControlObjectiveObjectiveStatus } from '@repo/codegen/src/schema'
import ControlImplementations from '@/components/pages/protected/controls/tabs/implementation/control-implementations'
import ControlObjectives from '@/components/pages/protected/controls/tabs/implementation/control-objectives'
import { TableSkeleton } from '@/components/shared/skeleton/table-skeleton'
import PublicRepresentationField from '@/components/pages/protected/controls/form-fields/public-representation-field.tsx'
import type { ControlByIdNode } from '@/lib/graphql-hooks/control'
import type { SubcontrolByIdNode } from '@/lib/graphql-hooks/subcontrol'
import type { TDocsEvidenceControl } from '@/components/pages/protected/controls/example-evidence-requests'
import { isPlateValueEmpty } from '@/components/shared/plate/plate-utils'

type ImplementationTabProps = {
  isEditing: boolean
  data?: SubcontrolByIdNode | ControlByIdNode
  canEdit: boolean
  hasPublicRepresentation: boolean
  docsControl?: TDocsEvidenceControl
}

const ImplementationTab: React.FC<ImplementationTabProps> = ({ isEditing, data, canEdit, hasPublicRepresentation }) => {
  const { id, subcontrolId } = useParams<{ id: string; subcontrolId?: string }>()

  const { data: implementationsData, isLoading: isImplementationsLoading } = useGetControlImplementationsList({
    ...controlAssociationFilter(id, subcontrolId),
  })

  const { data: objectivesData, isLoading: isObjectivesLoading } = useGetControlObjectivesList({
    ...controlAssociationFilter(id, subcontrolId),
    statusNEQ: ControlObjectiveObjectiveStatus.ARCHIVED,
  })

  const implementationEdges = implementationsData?.controlImplementations?.edges?.filter((edge): edge is { node: ControlImplementationListFieldsFragment } => !!edge?.node)

  const objectiveEdges = objectivesData?.controlObjectives?.edges?.filter((edge): edge is { node: ControlObjectiveListFieldsFragment } => !!edge?.node)

  const hasObjectives = (objectiveEdges?.length ?? 0) > 0

  const isLoading = isImplementationsLoading || isObjectivesLoading

  if (isLoading) {
    return <TableSkeleton />
  }

  return (
    <div className="space-y-6">
      {(isEditing || hasPublicRepresentation) && <PublicRepresentationField isEditing={isEditing} initialValue={data?.publicRepresentation || ''} isEditAllowed={canEdit} />}
      {(implementationEdges?.length ?? 0) > 0 && <ControlImplementations edges={implementationEdges} />}
      {hasObjectives && <ControlObjectives edges={objectiveEdges} />}
    </div>
  )
}

export default ImplementationTab

// Whether the tab has anything to show, so the parent can hide it entirely
export const useHasImplementationData = ({ publicRepresentation }: { publicRepresentation?: string | null }) => {
  const { id, subcontrolId } = useParams<{ id: string; subcontrolId?: string }>()
  const association = controlAssociationFilter(id, subcontrolId)

  const { data: implementationsData, isLoading: isImplementationsLoading } = useGetControlImplementationsList(association)
  const { data: objectivesData, isLoading: isObjectivesLoading } = useGetControlObjectivesList({ ...association, statusNEQ: ControlObjectiveObjectiveStatus.ARCHIVED })
  const hasPublicRepresentation = useMemo(() => !isPlateValueEmpty(publicRepresentation), [publicRepresentation])

  return {
    hasPublicRepresentation,
    hasData: Boolean(hasPublicRepresentation || implementationsData?.controlImplementations.edges?.length || objectivesData?.controlObjectives.edges?.length),
    isLoading: isImplementationsLoading || isObjectivesLoading,
  }
}
