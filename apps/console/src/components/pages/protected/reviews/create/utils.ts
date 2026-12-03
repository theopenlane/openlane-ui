import { type CreateReviewInput } from '@repo/codegen/src/schema'
import { isEmptyInputValue } from '@/hooks/useDirtyInput'
import { buildResponsibilityCreatePayload } from '@/components/shared/crud-base/form-fields/responsibility-field-utils'
import { plateToHtmlOrNull, type TPlateHtmlConverter } from '@/components/shared/plate/plate-utils'
import { splitAssociationFields } from '@/components/shared/object-association/utils'
import { REVIEW_ASSOCIATION_CONFIG } from '@/components/shared/object-association/association-configs'
import { REVIEW_DELEGATE, REVIEW_INTERNAL_OWNER, REVIEW_REVIEWER } from '../review-responsibility'
import { type ReviewFormData } from '../hooks/use-form-schema'

type TReviewAssociationKey = (typeof REVIEW_ASSOCIATION_CONFIG.associationKeys)[number]

type TReviewAssociationSeeds = Partial<Record<TReviewAssociationKey, string>>

const toISOString = (value: string | Date | null | undefined): string | undefined => {
  if (!value) return undefined
  if (value instanceof Date) return value.toISOString()
  return value
}

const nonBlank = (value: string | null | undefined) => (isEmptyInputValue(value) ? undefined : (value ?? undefined))

const withSeeds = (associations: Partial<Record<TReviewAssociationKey, string[]>>, seeds: TReviewAssociationSeeds) => {
  const merged = { ...associations }
  REVIEW_ASSOCIATION_CONFIG.associationKeys.forEach((key) => {
    const seed = seeds[key]
    if (seed) merged[key] = [...new Set([...(merged[key] ?? []), seed])]
  })
  return merged
}

export const buildReviewCreatePayload = async (formData: ReviewFormData, converter: TPlateHtmlConverter, seeds: TReviewAssociationSeeds = {}): Promise<CreateReviewInput> => {
  const { fields, associations } = splitAssociationFields(formData, REVIEW_ASSOCIATION_CONFIG.associationKeys)
  const {
    internalOwner,
    delegate,
    reviewedBy,
    details,
    summary,
    reviewKindName,
    reviewClassificationName,
    status,
    source,
    externalID,
    externalOwnerID,
    externalURI,
    environmentName,
    scopeName,
    approvedAt,
    reportedAt,
    reviewedAt,
    ...rest
  } = fields

  return {
    ...rest,
    summary: nonBlank(summary),
    reviewKindName: nonBlank(reviewKindName),
    reviewClassificationName: nonBlank(reviewClassificationName),
    status: status ?? undefined,
    source: nonBlank(source),
    externalID: nonBlank(externalID),
    externalOwnerID: nonBlank(externalOwnerID),
    externalURI: nonBlank(externalURI),
    environmentName: nonBlank(environmentName),
    scopeName: nonBlank(scopeName),
    details: (await plateToHtmlOrNull(details, converter)) ?? undefined,
    approvedAt: toISOString(approvedAt),
    reportedAt: toISOString(reportedAt),
    reviewedAt: toISOString(reviewedAt),
    ...buildResponsibilityCreatePayload(REVIEW_INTERNAL_OWNER, internalOwner),
    ...buildResponsibilityCreatePayload(REVIEW_DELEGATE, delegate),
    ...buildResponsibilityCreatePayload(REVIEW_REVIEWER, reviewedBy),
    ...withSeeds(associations, seeds),
  }
}
