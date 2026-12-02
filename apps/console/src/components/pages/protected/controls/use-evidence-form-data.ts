import { useMemo } from 'react'
import { ControlObjectiveObjectiveStatus } from '@repo/codegen/src/schema'
import type { TFormEvidenceData } from '@/components/pages/protected/evidence/types/TFormEvidenceData.ts'
import { useGetControlAssociationsById } from '@/lib/graphql-hooks/control'
import { controlAssociationFilter } from '@/lib/graphql-hooks/control-association'
import { getNodes } from '@/lib/graphql-hooks/connection'
import { useGetControlObjectivesList } from '@/lib/graphql-hooks/control-objective'
import { buildControlEvidenceData, buildSubcontrolEvidenceData, type ControlLike, type SubcontrolLike } from './evidence-data'

type TEvidenceFormDataSource = { kind: 'control'; control: ControlLike } | { kind: 'subcontrol'; subcontrol: SubcontrolLike }

type TEvidenceFormData = { formData: TFormEvidenceData; isPrefillReady: boolean }

export const useEvidenceFormData = (source: TEvidenceFormDataSource): TEvidenceFormData => {
  const control = source.kind === 'control' ? source.control : null
  const subcontrol = source.kind === 'subcontrol' ? source.subcontrol : null
  const controlId = control?.id ?? undefined

  const { data: associationsData, isPending: isAssociationsPending } = useGetControlAssociationsById(controlId)
  const { data: objectivesData, isLoading: isObjectivesLoading } = useGetControlObjectivesList(
    { ...controlAssociationFilter(controlId ?? ''), statusNEQ: ControlObjectiveObjectiveStatus.ARCHIVED },
    { enabled: !!controlId },
  )

  const formData = useMemo(() => {
    if (source.kind === 'subcontrol') return buildSubcontrolEvidenceData(subcontrol)
    const controlObjectiveIDs = getNodes(objectivesData?.controlObjectives).map(({ id }) => id)
    return buildControlEvidenceData(control, controlObjectiveIDs, associationsData)
  }, [source.kind, control, subcontrol, objectivesData, associationsData])

  const isPrefillReady = source.kind === 'subcontrol' || (!!controlId && !isAssociationsPending && !isObjectivesLoading)

  return { formData, isPrefillReady }
}
