import { useMemo } from 'react'
import { type GetEvidenceQuery } from '@repo/codegen/src/schema'
import { type CustomEvidenceControl } from '@/components/pages/protected/evidence/evidence-sheet-config'
import type { Section } from '@/components/shared/object-association/types/object-association-types'
import { getEdgeIds, getLinkedPrograms } from '@/components/shared/object-association/utils'
import { getControlImplementationTitle } from '@/utils/control-implementation'

type EvidenceNode = GetEvidenceQuery['evidence']

export const useEvidenceAssociations = (evidence?: EvidenceNode) => {
  const controlsAndPrograms = useMemo(() => {
    const controls: CustomEvidenceControl[] = evidence?.controls?.edges?.map((edge) => edge?.node).filter((n) => !!n) ?? []
    const subcontrols: CustomEvidenceControl[] = evidence?.subcontrols?.edges?.map((edge) => edge?.node).filter((n) => !!n) ?? []

    return {
      controls,
      subcontrols,
      programs: getLinkedPrograms(evidence?.programs?.edges),
    }
  }, [evidence])

  const initialAssociations = useMemo(
    () => ({
      programIDs: controlsAndPrograms.programs.map(({ id }) => id),
      controlObjectiveIDs: getEdgeIds(evidence?.controlObjectives?.edges),
      subcontrolIDs: getEdgeIds(evidence?.subcontrols?.edges),
      controlIDs: getEdgeIds(evidence?.controls?.edges),
      taskIDs: getEdgeIds(evidence?.tasks?.edges),
      controlImplementationIDs: getEdgeIds(evidence?.controlImplementations?.edges),
    }),
    [evidence, controlsAndPrograms],
  )

  const associatedObjectSections = useMemo<Section>(() => {
    if (!evidence) return {}
    const sections: Section = {}
    if (evidence.tasks?.edges?.length) sections.tasks = evidence.tasks
    if (evidence.controlObjectives?.edges?.length) sections.controlObjectives = evidence.controlObjectives
    if (evidence.controlImplementations?.edges?.length) {
      sections.controlImplementations = {
        totalCount: evidence.controlImplementations.totalCount,
        edges: evidence.controlImplementations.edges.map((edge) => {
          if (!edge?.node?.id) return edge
          return {
            node: {
              id: edge.node.id,
              details: edge.node.details,
              name: getControlImplementationTitle(edge.node),
            },
          }
        }),
      }
    }
    if (evidence.scans?.edges?.length) sections.scans = evidence.scans
    return sections
  }, [evidence])

  return { initialAssociations, controlsAndPrograms, associatedObjectSections }
}
