import { REVIEW_KIND_NAMES } from './review-kinds'

export type TReviewSheetTarget = { kind: 'vendor' | 'risk' | 'control'; id: string }

type TReviewSheetTargets = {
  reviewKindName?: string | null
  vendorId?: string
  riskId?: string
  controlId?: string
}

const isKind = (reviewKindName: string | null | undefined, kind: string) => reviewKindName?.trim().toLowerCase() === kind.toLowerCase()

export const resolveReviewSheetTarget = ({ reviewKindName, vendorId, riskId, controlId }: TReviewSheetTargets): TReviewSheetTarget | null => {
  if (isKind(reviewKindName, REVIEW_KIND_NAMES.vendor) && vendorId) return { kind: 'vendor', id: vendorId }
  if (isKind(reviewKindName, REVIEW_KIND_NAMES.controlTest) && controlId) return { kind: 'control', id: controlId }
  if (vendorId) return { kind: 'vendor', id: vendorId }
  if (riskId) return { kind: 'risk', id: riskId }
  if (controlId) return { kind: 'control', id: controlId }
  return null
}
