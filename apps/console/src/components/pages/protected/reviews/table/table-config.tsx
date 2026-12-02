import { defineFilterFields } from '@/types'
import { ObjectNames } from '@repo/codegen/src/type-names'
import React from 'react'
import NameField from '../create/form/fields/name-field'
import { type ReviewQuery, ReviewOrderField, type ReviewWhereInput } from '@repo/codegen/src/schema'
import DescriptionField from '../create/form/fields/description-field'
import { AdditionalFields } from '../create/form/fields/additional-fields'
import Properties from '../create/form/fields/properties'
import { FilterIcons } from '@/components/shared/enum-mapper/filter-icons'
import { type ReviewFieldProps, type EnumCreateHandlers, type EnumOptions } from './types'
import { enumToSortFields } from '@/components/shared/crud-base/utils'
import { ReviewAssociationSection } from '../create/form/fields/association-section'
import { ReviewDocumentsSection } from '../create/form/fields/documents-section'
import { ReviewCommentsSection } from '../create/form/fields/comments-section'
import { getEnvironmentFilterField, getScopeFilterField } from '@/components/shared/table-filter/scope-environment-filter-fields'
import { isStringArray } from '@/components/shared/table-filter/filter-storage'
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

const ReviewType = { CONTROL: 'CONTROL', VENDOR: 'VENDOR' } as const
type ReviewType = (typeof ReviewType)[keyof typeof ReviewType]

const REVIEW_TYPE_WHERE: Record<ReviewType, ReviewWhereInput[]> = {
  CONTROL: [{ hasControls: true }, { hasSubcontrols: true }],
  VENDOR: [HAS_VENDOR_WHERE],
}

const REVIEW_TYPE_OPTIONS = enumToOptions(ReviewType)

const isReviewType = (value: string): value is ReviewType => (Object.values(ReviewType) as string[]).includes(value)

export const mapReviewFilterKey = (key: string, value: unknown): ReviewWhereInput => {
  if (key === 'reviewType' && isStringArray(value)) return { or: value.filter(isReviewType).flatMap((type) => REVIEW_TYPE_WHERE[type]) }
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
  return (
    <div className="mr-6">
      <div className="flex flex-row items-center mb-6">
        <div className="min-w-[300px]">
          <NameField
            isEditing={props.isEditing}
            isEditAllowed={props.isEditAllowed}
            initialValue={props.isCreate ? '' : ((props.data as ReviewQuery['review'])?.title ?? '')}
            internalEditing={props.internalEditing}
            setInternalEditing={props.setInternalEditing}
            handleUpdateField={props.handleUpdateField}
          />
        </div>
        <div className="ml-20 mt-6">
          <Properties
            isEditing={props.isEditing}
            isEditAllowed={props.isEditAllowed ?? false}
            data={props.data as ReviewQuery['review'] | undefined}
            internalEditing={props.internalEditing}
            setInternalEditing={props.setInternalEditing}
            handleUpdateField={props.handleUpdateField}
          />
        </div>
      </div>
      <DescriptionField
        key={props.isCreate ? 'create-details' : `${(props.data as ReviewQuery['review'])?.id}-details`}
        isEditing={props.isEditing}
        isCreate={props.isCreate}
        initialValue={props.isCreate ? '' : ((props.data as ReviewQuery['review'])?.details ?? '')}
      />
      <AdditionalFields
        isEditing={props.isEditing}
        isEditAllowed={props.isEditAllowed}
        isCreate={props.isCreate}
        data={props.data}
        internalEditing={props.internalEditing}
        setInternalEditing={props.setInternalEditing}
        handleUpdateField={props.handleUpdateField}
        enumOptions={enumOptions}
        enumCreateHandlers={enumCreateHandlers}
      />
      <ReviewDocumentsSection
        reviewId={(props.data as ReviewQuery['review'])?.id}
        isEditAllowed={props.isEditAllowed ?? false}
        isCreate={props.isCreate ?? false}
        onStagedFilesChange={onStagedFilesChange}
        onExistingFileIdsChange={onExistingFileIdsChange}
      />
      <ReviewAssociationSection data={props.data} isEditing={props.isEditing} isCreate={props.isCreate} isEditAllowed={props.isEditAllowed} />
      <ReviewCommentsSection data={props.data as ReviewQuery['review'] | undefined} isCreate={props.isCreate} />
    </div>
  )
}
