import type { TFormEvidenceData } from '@/components/pages/protected/evidence/types/TFormEvidenceData.ts'
import { getEdgeIds, getLinkedPrograms } from '@/components/shared/object-association/utils'
import type { ControlByIdNode } from '@/lib/graphql-hooks/control'
import type { SubcontrolByIdNode } from '@/lib/graphql-hooks/subcontrol'

type ProgramEdge = { node?: { id: string; name: string; displayID?: string | null } | null } | null

export type ControlLike = Pick<NonNullable<ControlByIdNode>, 'id' | 'referenceFramework' | 'refCode'> | null

export type SubcontrolLike = Pick<NonNullable<SubcontrolByIdNode>, 'id' | 'referenceFramework' | 'refCode' | 'controlObjectives'> | null

export const buildEvidenceControlParam = (control?: ControlLike) => ({
  id: control?.id ?? '',
  referenceFramework: {
    [control?.id ?? 'default']: control?.referenceFramework ?? '',
  },
  controlRefCodes: control?.refCode ? [control.refCode] : [],
})

export const buildControlEvidenceData = (
  control: ControlLike,
  controlObjectiveIDs: string[],
  associationsData?: { control?: { programs?: { edges?: ProgramEdge[] | null } | null } | null },
): TFormEvidenceData => {
  const linkedPrograms = getLinkedPrograms(associationsData?.control?.programs?.edges)

  return {
    displayID: control?.refCode ?? undefined,
    controlID: control?.id ?? undefined,
    controlRefCodes: control?.refCode ? [control.refCode] : [],
    referenceFramework: {
      [control?.id ?? 'default']: control?.referenceFramework ?? '',
    },
    linkedPrograms,
    objectAssociations: {
      controlIDs: control?.id ? [control.id] : [],
      programIDs: linkedPrograms.map(({ id }) => id),
      controlObjectiveIDs,
    },
  }
}

export const buildSubcontrolEvidenceData = (subcontrol: SubcontrolLike): TFormEvidenceData => ({
  displayID: subcontrol?.refCode ?? undefined,
  subcontrolID: subcontrol?.id ?? undefined,
  subcontrolRefCodes: subcontrol?.refCode ? [subcontrol.refCode] : [],
  subcontrolReferenceFramework: {
    [subcontrol?.id ?? 'default']: subcontrol?.referenceFramework ?? '',
  },
  objectAssociations: {
    subcontrolIDs: subcontrol?.id ? [subcontrol.id] : [],
    controlObjectiveIDs: getEdgeIds(subcontrol?.controlObjectives?.edges),
  },
})
