import { type UpdateReviewInput } from '@repo/codegen/src/schema'
import { associationsInput, dateOrClear, orClear, richTextOrClear, type TFieldMappers, passthrough } from '@/hooks/useDirtyInput'
import { responsibilityInput } from '@/components/shared/crud-base/form-fields/responsibility-field-utils'
import { REVIEW_DELEGATE, REVIEW_INTERNAL_OWNER, REVIEW_REVIEWER } from '../review-responsibility'
import { type ReviewFormData } from './use-form-schema'

export const REVIEW_UPDATE_FIELDS = {
  details: richTextOrClear('clearDetails'),
  tags: orClear('clearTags'),
  summary: orClear('clearSummary'),
  reviewKindName: orClear('clearReviewKindName'),
  reviewClassificationName: orClear('clearReviewClassificationName'),
  internalOwner: responsibilityInput(REVIEW_INTERNAL_OWNER),
  delegate: responsibilityInput(REVIEW_DELEGATE),
  reviewedBy: responsibilityInput(REVIEW_REVIEWER),
  status: orClear('clearStatus'),
  source: orClear('clearSource'),
  approved: orClear('clearApproved'),
  approvedAt: dateOrClear('clearApprovedAt'),
  reportedAt: dateOrClear('clearReportedAt'),
  reviewedAt: dateOrClear('clearReviewedAt'),
  externalID: orClear('clearExternalID'),
  externalOwnerID: orClear('clearExternalOwnerID'),
  externalURI: orClear('clearExternalURI'),
  environmentName: orClear('clearEnvironmentName'),
  scopeName: orClear('clearScopeName'),
  controlIDs: associationsInput('controlIDs'),
  subcontrolIDs: associationsInput('subcontrolIDs'),
  remediationIDs: associationsInput('remediationIDs'),
  entityIDs: associationsInput('entityIDs'),
  taskIDs: associationsInput('taskIDs'),
  assetIDs: associationsInput('assetIDs'),
  programIDs: associationsInput('programIDs'),
  riskIDs: associationsInput('riskIDs'),
  platformIDs: associationsInput('platformIDs'),
  systemDetailIDs: associationsInput('systemDetailIDs'),
  title: passthrough,
} satisfies TFieldMappers<ReviewFormData, UpdateReviewInput>
