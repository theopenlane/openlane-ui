import { defineFilterFields } from '@/types'
import { ObjectNames } from '@repo/codegen/src/type-names'
import React from 'react'
import { ReviewOrderField, type ReviewWhereInput } from '@repo/codegen/src/schema'
import { FilterIcons } from '@/components/shared/enum-mapper/filter-icons'
import { type ReviewFieldProps, type EnumCreateHandlers, type EnumOptions } from './types'
import { enumToSortFields } from '@/components/shared/crud-base/utils'
import { ReviewReviewingSection } from '../create/form/fields/reviewing-section'
import ReviewApprovalBanner from '../create/form/fields/review-approval-banner'
import { ReviewFieldsCard, ReviewMoreDetailsCard, ReviewResponsibilityCard } from '../create/form/fields/review-field-cards'
import { Card } from '@theopenlane/ui/cardpanel'
import { ReviewDocumentsSection } from '../create/form/fields/documents-section'
import { ReviewCommentsSection } from '../create/form/fields/comments-section'
import { getEnvironmentFilterField, getScopeFilterField } from '@/components/shared/table-filter/scope-environment-filter-fields'
import { isStringArray } from '@/components/shared/table-filter/filter-storage'
import { isOneOf } from '@/utils/type-guards'
import { ACCESS_REVIEW_KIND_WHERE, NOT_ACCESS_REVIEW_KIND_WHERE } from '../common/access-review-target'
import { HAS_VENDOR_WHERE } from '@/lib/graphql-hooks/entity'
import { enumToOptions } from '@/components/shared/enum-mapper/common-enum'
import { responsibilityFilterFor, type TResponsibilityFilterOption } from '@/components/shared/table-filter/responsibility-filter'

export const formId = 'edit' + ObjectNames.REVIEW

export const breadcrumbs = [
  { label: 'Home', href: '/dashboard' },
  { label: 'Exposure', href: '/exposure/overview' },
  { label: 'Reviews', href: '/exposure/reviews' },
]

export const bulkEditFieldLabels = { programIDs: 'Programs', reviewKindName: 'Category', reviewClassificationName: 'Classification', internalOwner: 'Owner' }

export const REVIEW_INTERNAL_OWNER_FILTER = responsibilityFilterFor<ReviewWhereInput>()('internalOwner')
export const REVIEW_REVIEWER_FILTER = responsibilityFilterFor<ReviewWhereInput>()('reviewedBy')

export const REVIEW_REMAPPED_FILTER_KEYS = ['reviewType', REVIEW_INTERNAL_OWNER_FILTER.key, REVIEW_REVIEWER_FILTER.key] as const

const ReviewType = { ASSET: 'ASSET', CONTROL: 'CONTROL', RISK: 'RISK', USER_ACCESS: 'USER_ACCESS', VENDOR: 'VENDOR' } as const
type ReviewType = (typeof ReviewType)[keyof typeof ReviewType]

const excludingAccessReviews = (predicate: ReviewWhereInput): ReviewWhereInput => ({ and: [NOT_ACCESS_REVIEW_KIND_WHERE, predicate] })

const REVIEW_TYPE_WHERE: Record<ReviewType, ReviewWhereInput> = {
  ASSET: excludingAccessReviews({ hasAssets: true }),
  CONTROL: excludingAccessReviews({ or: [{ hasControls: true }, { hasSubcontrols: true }] }),
  RISK: excludingAccessReviews({ hasRisks: true }),
  USER_ACCESS: ACCESS_REVIEW_KIND_WHERE,
  VENDOR: excludingAccessReviews(HAS_VENDOR_WHERE),
}

const REVIEW_TYPE_OPTIONS = enumToOptions(ReviewType)

const isReviewType = isOneOf(Object.values(ReviewType))

export const mapReviewFilterKey = (key: string, value: unknown): ReviewWhereInput => {
  if (key === 'reviewType' && isStringArray(value)) return { or: value.filter(isReviewType).map((type) => REVIEW_TYPE_WHERE[type]) }
  return REVIEW_INTERNAL_OWNER_FILTER.toWhere(key, value) ?? REVIEW_REVIEWER_FILTER.toWhere(key, value) ?? { [key]: value }
}

export const getFilterFields = (enumOptions: EnumOptions, responsibilityOptions: TResponsibilityFilterOption[]) =>
  defineFilterFields<ReviewWhereInput, (typeof REVIEW_REMAPPED_FILTER_KEYS)[number]>()([
    {
      key: 'statusIn',
      label: 'Status',
      type: 'multiselect',
      icon: FilterIcons.Status,
      options: enumOptions.statusOptions,
    },
    {
      key: 'reviewType',
      label: 'Type',
      type: 'multiselect',
      icon: FilterIcons.Type,
      options: REVIEW_TYPE_OPTIONS,
    },
    {
      key: 'reviewKindNameIn',
      label: 'Category',
      type: 'multiselect',
      icon: FilterIcons.Category,
      options: enumOptions.reviewKindOptions,
    },
    {
      key: 'reviewClassificationNameIn',
      label: 'Classification',
      type: 'multiselect',
      icon: FilterIcons.Type,
      options: enumOptions.reviewClassificationOptions,
    },
    REVIEW_INTERNAL_OWNER_FILTER.field('Owner', responsibilityOptions),
    REVIEW_REVIEWER_FILTER.field('Reviewed By', responsibilityOptions),
    {
      key: 'approved',
      label: 'Approved',
      type: 'radio',
      icon: FilterIcons.Access,
      radioOptions: [
        { value: true, label: 'Approved' },
        { value: false, label: 'Not Approved' },
      ],
    },
    {
      key: 'sourceContainsFold',
      label: 'Source',
      type: 'text',
      icon: FilterIcons.Source,
    },
    getEnvironmentFilterField(enumOptions.environmentOptions),
    getScopeFilterField(enumOptions.scopeOptions),
    {
      key: 'tagsHas',
      label: 'Tags',
      type: 'dropdownSearchSingleSelect',
      icon: FilterIcons.Status,
      options: enumOptions.tagOptions,
    },
  ])

export const REVIEWS_SORT_FIELDS = enumToSortFields(ReviewOrderField)

export const visibilityFields = {
  id: false,
  title: true,
  status: true,
  reviewKindName: true,
  reviewClassificationName: false,
  source: true,
  internalOwner: false,
  reviewedBy: true,
  approved: true,
  approvedAt: false,
  reportedAt: false,
  reviewedAt: false,
  summary: false,
  environmentName: false,
  scopeName: false,
  externalID: false,
  externalOwnerID: false,
  externalURI: false,
  systemOwned: false,
  createdAt: false,
  createdBy: false,
  relatedControls: false,
  updatedAt: true,
  updatedBy: false,
  tags: false,
}

type TReviewFieldsOptions = {
  enumOptions: EnumOptions
  enumCreateHandlers: EnumCreateHandlers
  onStagedFilesChange?: (files: File[]) => void
  onExistingFileIdsChange?: (fileIds: string[]) => void
}

export const getFieldsToRender = (props: ReviewFieldProps, { enumOptions, enumCreateHandlers, onStagedFilesChange, onExistingFileIdsChange }: TReviewFieldsOptions) => {
  const review = props.isCreate ? undefined : props.data
  const cardProps = { ...props, data: review }

  return (
    <div className="mr-6 flex flex-col gap-4">
      {review && !props.isEditing && props.isEditAllowed && <ReviewApprovalBanner review={review} handleUpdateField={props.handleUpdateField} />}
      <ReviewReviewingSection review={review} isCreate={props.isCreate} isEditing={props.isEditing} isEditAllowed={props.isEditAllowed} />
      <ReviewFieldsCard {...cardProps} enumOptions={enumOptions} enumCreateHandlers={enumCreateHandlers} />
      <ReviewResponsibilityCard {...cardProps} />
      <Card className="px-4 pb-4">
        <ReviewDocumentsSection
          reviewId={review?.id}
          isEditAllowed={props.isEditAllowed}
          isCreate={props.isCreate}
          onStagedFilesChange={onStagedFilesChange}
          onExistingFileIdsChange={onExistingFileIdsChange}
        />
      </Card>
      <ReviewMoreDetailsCard {...cardProps} enumOptions={enumOptions} />
      <ReviewCommentsSection data={review} isCreate={props.isCreate} />
    </div>
  )
}
