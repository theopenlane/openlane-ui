import { type Query } from '@tanstack/react-query'

const EVIDENCE_ASSOCIATION_OWNERS = ['controls', 'subcontrols'] as const
const EVIDENCE_ASSOCIATIONS = 'evidence'

type TEvidenceAssociationOwner = (typeof EVIDENCE_ASSOCIATION_OWNERS)[number]

export const evidenceAssociationsQueryKey = (owner: TEvidenceAssociationOwner, id?: string | null) => [owner, id, 'associations', EVIDENCE_ASSOCIATIONS]

export const isEvidenceAssociationsQuery = ({ queryKey }: Pick<Query, 'queryKey'>) =>
  EVIDENCE_ASSOCIATION_OWNERS.some((owner) => owner === queryKey[0]) && queryKey[2] === 'associations' && queryKey[3] === EVIDENCE_ASSOCIATIONS
