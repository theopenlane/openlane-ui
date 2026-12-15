'use client'

import React, { useState } from 'react'
import { useFormContext, useWatch } from 'react-hook-form'
import { isEmptyInputValue } from '@/hooks/useDirtyInput'
import { Card } from '@theopenlane/ui/cardpanel'
import CollapsibleSection from '@/components/shared/collapsible-section/collapsible-section'
import { type UpdateReviewInput } from '@repo/codegen/src/schema'
import { CheckboxField } from '@/components/shared/crud-base/form-fields/checkbox-field'
import { CopyIconButton } from '@/components/shared/copy-icon-button/copy-icon-button'
import { TextField } from '@/components/shared/crud-base/form-fields/text-field'
import { SelectField } from '@/components/shared/crud-base/form-fields/select-field'
import { DateField } from '@/components/shared/crud-base/form-fields/date-field'
import { ResponsibilityField } from '@/components/shared/crud-base/form-fields/responsibility-field'
import { type InternalEditingType } from '@/components/shared/crud-base/generic-sheet'
import { type TPersistOptions } from '@/components/shared/crud-base/persist-form-field'
import { ReviewStatusOptions } from '@/components/shared/enum-mapper/review-enum'
import { type ReviewDetailNode } from '@/lib/graphql-hooks/review'
import { type ReviewFormData } from '../../../hooks/use-form-schema'
import { type EnumCreateHandlers, type EnumOptions } from '../../../table/types'
import { REVIEW_DELEGATE, REVIEW_INTERNAL_OWNER, REVIEW_REVIEWER } from '../../../review-responsibility'
import ReviewSectionCard from './review-section-card'
import NameField from './name-field'
import DescriptionField from './description-field'
import Properties from './properties'

type TReviewFieldCardProps = {
  isEditing: boolean
  isEditAllowed: boolean
  isCreate: boolean
  data?: ReviewDetailNode
  internalEditing: string | null
  setInternalEditing: InternalEditingType
  handleUpdateField?: (input: UpdateReviewInput, options?: TPersistOptions) => Promise<void>
}

const toSharedFieldProps = ({ isEditing, isEditAllowed, isCreate, data, internalEditing, setInternalEditing, handleUpdateField }: TReviewFieldCardProps) => ({
  isEditing,
  isEditAllowed,
  isCreate,
  data,
  internalEditing,
  setInternalEditing,
  handleUpdate: handleUpdateField,
})

type TReviewFieldsCardProps = TReviewFieldCardProps & {
  enumOptions: EnumOptions
  enumCreateHandlers: EnumCreateHandlers
}

export const ReviewFieldsCard: React.FC<TReviewFieldsCardProps> = ({ enumOptions, enumCreateHandlers, ...props }) => {
  const shared = toSharedFieldProps(props)
  const { isEditing, isEditAllowed, isCreate, data, internalEditing, setInternalEditing, handleUpdateField } = props
  const editingProps = { isEditing, isEditAllowed, internalEditing, setInternalEditing, handleUpdateField }

  return (
    <ReviewSectionCard title="Review">
      <NameField {...editingProps} initialValue={isCreate ? '' : (data?.title ?? '')} />
      <div className="grid grid-cols-1 gap-2 md:grid-cols-3">
        <SelectField name="status" label="Status" options={ReviewStatusOptions} {...shared} />
        <SelectField
          name="reviewClassificationName"
          label="Classification"
          options={enumOptions.reviewClassificationOptions}
          onCreateOption={enumCreateHandlers.reviewClassificationName}
          {...shared}
        />
        <SelectField name="reviewKindName" label="Category" options={enumOptions.reviewKindOptions} onCreateOption={enumCreateHandlers.reviewKindName} {...shared} />
      </div>
      <TextField name="summary" label="Summary" {...shared} />
      <DescriptionField key={isCreate ? 'create-details' : `${data?.id}-details`} isEditing={isEditing} isCreate={isCreate} initialValue={isCreate ? '' : (data?.details ?? '')} />
      <Properties {...editingProps} data={data} />
    </ReviewSectionCard>
  )
}

export const ReviewResponsibilityCard: React.FC<TReviewFieldCardProps> = (props) => {
  const shared = toSharedFieldProps(props)

  return (
    <ReviewSectionCard title="Responsibility">
      <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
        <ResponsibilityField name="internalOwner" {...REVIEW_INTERNAL_OWNER} label="Owner" tooltipContent="Who owns this review internally" {...shared} />
        <ResponsibilityField name="delegate" {...REVIEW_DELEGATE} label="Delegate" tooltipContent="Who this review is delegated to" {...shared} />
        <ResponsibilityField name="reviewedBy" {...REVIEW_REVIEWER} label="Reviewed By" tooltipContent="Who performed this review" {...shared} />
        <DateField name="reviewedAt" label="Reviewed At" disableFuture {...shared} />
      </div>
    </ReviewSectionCard>
  )
}

const MORE_DETAILS_FIELDS = [
  'environmentName',
  'scopeName',
  'source',
  'reportedAt',
  'approved',
  'approvedAt',
  'externalID',
  'externalOwnerID',
  'externalURI',
] as const satisfies readonly (keyof ReviewFormData)[]

const hasStoredMoreDetails = (data: ReviewDetailNode | undefined) => !!data && MORE_DETAILS_FIELDS.some((name) => (name === 'approved' ? data.approved === true : !isEmptyInputValue(data[name])))

type TReviewMoreDetailsCardProps = TReviewFieldCardProps & {
  enumOptions: EnumOptions
}

export const ReviewMoreDetailsCard: React.FC<TReviewMoreDetailsCardProps> = ({ enumOptions, ...props }) => {
  const shared = toSharedFieldProps(props)
  const { control, formState } = useFormContext<ReviewFormData>()
  const approved = useWatch({ control, name: 'approved' })
  const [isExpanded, setIsExpanded] = useState(() => hasStoredMoreDetails(props.data))
  const hasHiddenError = MORE_DETAILS_FIELDS.some((name) => !!formState.errors[name])

  return (
    <Card className="p-4">
      <CollapsibleSection
        label="More details"
        open={isExpanded || hasHiddenError}
        onOpenChange={setIsExpanded}
        summary={<p className="text-sm text-muted-foreground">Environment, scope, approval, source and external references</p>}
      >
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
            <SelectField name="environmentName" label="Environment" options={enumOptions.environmentOptions} {...shared} />
            <SelectField name="scopeName" label="Scope" options={enumOptions.scopeOptions} {...shared} />
            <TextField name="source" label="Source" {...shared} />
            <DateField name="reportedAt" label="Reported At" disableFuture {...shared} />
            <CheckboxField name="approved" label="Approved" {...shared} />
            {approved && <DateField name="approvedAt" label="Approved At" disableFuture {...shared} />}
          </div>
          <div className="flex flex-col gap-2">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">External reference</p>
            <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
              <TextField
                name="externalID"
                label="External ID"
                {...shared}
                displaySuffixAlign="start"
                displaySuffix={props.data?.externalID ? <CopyIconButton value={props.data.externalID} label="external ID" /> : undefined}
              />
              <TextField name="externalOwnerID" label="External Owner ID" {...shared} />
              <TextField name="externalURI" label="External URI" type="text" {...shared} />
            </div>
          </div>
        </div>
      </CollapsibleSection>
    </Card>
  )
}
