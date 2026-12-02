'use client'

import { CheckboxField } from '@/components/shared/crud-base/form-fields/checkbox-field'
import { CopyIconButton } from '@/components/shared/copy-icon-button/copy-icon-button'
import { TextField } from '@/components/shared/crud-base/form-fields/text-field'
import { SelectField } from '@/components/shared/crud-base/form-fields/select-field'
import { DateField } from '@/components/shared/crud-base/form-fields/date-field'
import { type UpdateReviewInput } from '@repo/codegen/src/schema'
import { type FieldValues, useFormContext } from 'react-hook-form'
import { type InternalEditingType } from '@/components/shared/crud-base/generic-sheet'
import { type EnumCreateHandlers, type EnumOptions } from '../../../table/types'
import { ReviewStatusOptions } from '@/components/shared/enum-mapper/review-enum'
import { ResponsibilityField } from '@/components/shared/crud-base/form-fields/responsibility-field'
import { REVIEW_DELEGATE, REVIEW_INTERNAL_OWNER, REVIEW_REVIEWER } from '../../../review-responsibility'

import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@repo/ui/cardpanel'

interface AdditionalFieldsProps {
  isEditing: boolean
  isEditAllowed: boolean
  isCreate?: boolean
  data?: FieldValues | undefined
  internalEditing: string | null
  setInternalEditing: InternalEditingType
  handleUpdateField?: (input: UpdateReviewInput) => Promise<void>
  enumOptions: EnumOptions
  enumCreateHandlers: EnumCreateHandlers
}

export const AdditionalFields: React.FC<AdditionalFieldsProps> = ({
  isEditing,
  isEditAllowed,
  isCreate = false,
  data,
  internalEditing,
  setInternalEditing,
  handleUpdateField,
  enumOptions,
  enumCreateHandlers,
}) => {
  const { watch } = useFormContext()
  const approved = watch('approved')

  const sharedFieldProps = {
    isEditing,
    isEditAllowed,
    isCreate,
    data,
    internalEditing,
    setInternalEditing,
    handleUpdate: handleUpdateField,
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-md p-0">Classification</CardTitle>
          <CardDescription className="p-0">Status, category, and classification for the review</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="mb-4 grid grid-cols-1 md:grid-cols-2 gap-2">
            <SelectField name="status" label="Status" options={ReviewStatusOptions} {...sharedFieldProps} />
            <SelectField name="reviewKindName" label="Category" options={enumOptions.reviewKindOptions} onCreateOption={enumCreateHandlers.reviewKindName} {...sharedFieldProps} />
          </div>
          <div className="mb-4 grid grid-cols-1 md:grid-cols-2 gap-2">
            <SelectField
              name="reviewClassificationName"
              label="Classification"
              options={enumOptions.reviewClassificationOptions}
              onCreateOption={enumCreateHandlers.reviewClassificationName}
              {...sharedFieldProps}
            />
            <TextField name="source" label="Source" {...sharedFieldProps} />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            <TextField name="summary" label="Summary" {...sharedFieldProps} />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-md p-0">Responsibility</CardTitle>
          <CardDescription className="p-0">Who owns, reviewed, and is delegated this review</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="mb-4 grid grid-cols-1 md:grid-cols-2 gap-2">
            <ResponsibilityField name="internalOwner" {...REVIEW_INTERNAL_OWNER} label="Owner" tooltipContent="Who owns this review internally" {...sharedFieldProps} />
            <ResponsibilityField name="reviewedBy" {...REVIEW_REVIEWER} label="Reviewed By" tooltipContent="Who performed this review" {...sharedFieldProps} />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            <ResponsibilityField name="delegate" {...REVIEW_DELEGATE} label="Delegate" tooltipContent="Who this review is delegated to" {...sharedFieldProps} />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-md p-0">Approval</CardTitle>
          <CardDescription className="p-0">Approval status and review timeline</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="mb-4 grid grid-cols-1 md:grid-cols-2 gap-2">
            <CheckboxField name="approved" label="Approved" {...sharedFieldProps} />
          </div>
          {approved && (
            <div className="mb-4 grid grid-cols-1 md:grid-cols-2 gap-2">
              <DateField name="approvedAt" label="Approved At" disableFuture {...sharedFieldProps} />
            </div>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            <DateField name="reportedAt" label="Reported At" disableFuture {...sharedFieldProps} />
            <DateField name="reviewedAt" label="Reviewed At" disableFuture {...sharedFieldProps} />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-md p-0">Scope</CardTitle>
          <CardDescription className="p-0">Environment and audit scope for this review</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            <SelectField name="environmentName" label="Environment" options={enumOptions.environmentOptions} {...sharedFieldProps} />
            <SelectField name="scopeName" label="Scope" options={enumOptions.scopeOptions} {...sharedFieldProps} />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-md p-0">External Reference</CardTitle>
          <CardDescription className="p-0">Links and identifiers from the source system</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="mb-4 grid grid-cols-1 md:grid-cols-2 gap-2">
            <TextField
              name="externalID"
              label="External ID"
              {...sharedFieldProps}
              displaySuffixAlign="start"
              displaySuffix={data?.externalID ? <CopyIconButton value={data.externalID} label="external ID" /> : undefined}
            />
            <TextField name="externalOwnerID" label="External Owner ID" {...sharedFieldProps} />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            <TextField name="externalURI" label="External URI" type="text" {...sharedFieldProps} />
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
