'use client'

import { useGetControlById, useGetControlUploadedEvidence } from '@/lib/graphql-hooks/control'

export const useControlReviewContext = (controlId: string, enabled: boolean) => {
  const { data } = useGetControlById(enabled ? controlId : null)
  const { evidenceItems } = useGetControlUploadedEvidence(controlId, enabled)

  return { control: data?.control, evidenceItems }
}
