'use client'

import React, { useRef, useState } from 'react'
import { type InternalPolicyByIdFragment, type InternalPolicyDocumentStatus, InternalPolicyDocumentManagementMode, type UpdateInternalPolicyInput } from '@repo/codegen/src/schema'
import { Binoculars, Calendar, FileStack, FileText, ScrollText } from 'lucide-react'
import { Controller, type PathValue, type UseFormReturn } from 'react-hook-form'
import { isSameDay } from 'date-fns'
import { usePersistFormField, type TPersistOptions } from '@/components/shared/crud-base/persist-form-field'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@theopenlane/ui/select'
import { Input } from '@theopenlane/ui/input'
import { FormControl, FormField, FormItem, FormMessage } from '@theopenlane/ui/form'
import { type EditPolicyMetadataFormData } from '@/components/pages/protected/policies/view/hooks/use-form-schema.ts'
import { formatDate } from '@/utils/date'
import { DocumentIconMapper, InternalPolicyStatusOptions, ManagementModeLabel } from '@/components/shared/enum-mapper/policy-enum'
import { isExternalReferenceExt } from '@/components/pages/protected/policies/policy-management-utils'
import { EmptyValue } from '@/components/shared/empty-value/empty-value'
import { PropertyRow } from '@/components/shared/property-row/property-row'
import useEscapeKey from '@/hooks/useEscapeKey'
import useClickOutsideWithPortal from '@/hooks/useClickOutsideWithPortal'
import { CalendarPopover } from '@theopenlane/ui/calendar-popover'
import { HoverPencilWrapper } from '@/components/shared/hover-pencil-wrapper/hover-pencil-wrapper'
import { useCreatableEnumOptions } from '@/lib/graphql-hooks/custom-type-enum'
import { CustomTypeEnumValue } from '@/components/shared/custom-type-enum-chip/custom-type-enum-chip'
import { ObjectTypes } from '@repo/codegen/src/type-names'
import { objectToSnakeCase } from '@/utils/strings'
import { CreatableCustomTypeEnumSelect } from '@/components/shared/custom-type-enum-select/creatable-custom-type-enum-select'

type TPropertiesCardProps = {
  form: UseFormReturn<EditPolicyMetadataFormData>
  policy: InternalPolicyByIdFragment
  isEditing: boolean
  editAllowed: boolean
  handleUpdate?: (val: UpdateInternalPolicyInput, options?: TPersistOptions) => Promise<void> | void
  activeField?: string | null
  setActiveField?: (field: string | null) => void
}

const PropertiesCard: React.FC<TPropertiesCardProps> = ({ form, policy, isEditing, editAllowed, handleUpdate, activeField, setActiveField }) => {
  const [internalEditingField, setInternalEditingField] = useState<null | 'status' | 'internalPolicyKindName' | 'reviewDue' | 'revision'>(null)
  const currentMode = policy.managementMode ?? InternalPolicyDocumentManagementMode.OPENLANE_MANAGED
  const showManagementMode = isExternalReferenceExt(policy.file?.providedFileExtension) || currentMode === InternalPolicyDocumentManagementMode.EXTERNAL_REFERENCE

  const isControlled = activeField !== undefined && setActiveField !== undefined
  const editingField = isControlled ? activeField : internalEditingField
  const setEditingField = isControlled ? setActiveField : setInternalEditingField

  const { enumOptions, onCreateOption } = useCreatableEnumOptions({
    objectType: objectToSnakeCase(ObjectTypes.INTERNAL_POLICY),
    field: 'kind',
    isEditAllowed: editAllowed,
  })

  const persistField = usePersistFormField<EditPolicyMetadataFormData>()

  const persistInline = <TName extends 'status' | 'internalPolicyKindName' | 'revision' | 'reviewDue'>(
    name: TName,
    value: PathValue<EditPolicyMetadataFormData, TName>,
    input: UpdateInternalPolicyInput,
  ) => {
    setEditingField(null)
    if (handleUpdate) {
      void persistField(name, value, (options) => handleUpdate(input, options))
    }
  }

  const triggerRef = useRef<HTMLDivElement>(null)
  const popoverRef = useRef<HTMLDivElement>(null)

  const reviewTriggerRef = useRef<HTMLDivElement>(null)
  const reviewPopoverRef = useRef<HTMLDivElement>(null)

  const isStatus = editingField === 'status'
  const isReviewDue = editingField === 'reviewDue'

  useEscapeKey(() => {
    if (editingField && (editingField === 'status' || editingField === 'internalPolicyKindName' || editingField === 'reviewDue' || editingField === 'revision')) {
      form.resetField(editingField)
      if (isControlled) {
        setActiveField?.(null)
      } else {
        setInternalEditingField(null)
      }
    }
  })

  useClickOutsideWithPortal(
    () => {
      setEditingField(null)
    },
    {
      refs: { triggerRef, popoverRef },
      enabled: isStatus,
    },
  )

  useClickOutsideWithPortal(
    () => {
      setEditingField(null)
    },
    {
      refs: { reviewTriggerRef, reviewPopoverRef },
      enabled: isReviewDue,
    },
  )
  return (
    <>
      <PropertyRow icon={<Binoculars size={16} />} label="Status" tooltip="The current state of the policy in the approval and publication workflow." valueRef={triggerRef}>
        {isEditing || editingField === 'status' ? (
          <Controller
            name="status"
            control={form.control}
            render={({ field }) => (
              <div className="flex gap-2">
                <Select
                  value={field.value}
                  onValueChange={(value) => {
                    const status = value as InternalPolicyDocumentStatus
                    if (isEditing) {
                      field.onChange(status)
                      return
                    }
                    if (status === field.value) {
                      setEditingField(null)
                      return
                    }
                    persistInline('status', status, { status })
                  }}
                >
                  <SelectTrigger className="w-full">{InternalPolicyStatusOptions.find((item) => item.value === field.value)?.label}</SelectTrigger>
                  <SelectContent ref={popoverRef}>
                    {InternalPolicyStatusOptions.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          />
        ) : (
          <HoverPencilWrapper
            showPencil={editAllowed}
            className={`w-full  ${editAllowed ? 'cursor-pointer' : 'cursor-not-allowed'}`}
            onPencilClick={() => {
              if (!isEditing && editAllowed) {
                setEditingField('status')
              }
            }}
          >
            <div
              data-testid="policy-status-trigger"
              className="flex items-center space-x-2 w-full text-sm"
              onDoubleClick={() => {
                if (!isEditing && editAllowed) {
                  setEditingField('status')
                }
              }}
            >
              {DocumentIconMapper[policy.status as InternalPolicyDocumentStatus]}
              <p>{InternalPolicyStatusOptions.find((item) => item.value === policy.status)?.label}</p>
            </div>
          </HoverPencilWrapper>
        )}
      </PropertyRow>

      {showManagementMode && (
        <PropertyRow
          icon={<FileText size={16} />}
          label="Managed in"
          tooltip="Whether this policy is parsed and edited inside Openlane, or kept as the uploaded Word document or PDF with Openlane acting as a viewer."
        >
          <span className="block min-h-6">{ManagementModeLabel(currentMode)}</span>
        </PropertyRow>
      )}

      <PropertyRow icon={<FileStack size={16} />} label="Version" tooltip="The revision number of this policy document, this is used to track changes to the policy.">
        {isEditing || editingField === 'revision' ? (
          <Controller
            name="revision"
            control={form.control}
            render={({ field }) => (
              <FormItem>
                <FormControl>
                  <Input
                    {...field}
                    value={field.value ?? ''}
                    autoFocus
                    onBlur={() => {
                      if (isEditing || form.formState.errors.revision) {
                        return
                      }
                      const revision = field.value?.trim() ?? ''
                      if (!revision || revision === policy.revision) {
                        form.resetField('revision')
                        setEditingField(null)
                        return
                      }
                      persistInline('revision', revision, { revision })
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        ;(e.target as HTMLInputElement).blur()
                      }
                    }}
                    className="w-full"
                  />
                </FormControl>
                <FormMessage error={form.formState.errors.revision} />
              </FormItem>
            )}
          />
        ) : (
          <HoverPencilWrapper
            showPencil={editAllowed}
            className={`${editAllowed ? 'cursor-pointer' : 'cursor-not-allowed'} truncate text-sm`}
            onPencilClick={() => {
              if (!isEditing && editAllowed) setEditingField('revision')
            }}
          >
            <div
              onDoubleClick={() => {
                if (!isEditing && editAllowed) setEditingField('revision')
              }}
            >
              <span className="block min-h-6">{policy?.revision ?? '0.0.0'}</span>
            </div>
          </HoverPencilWrapper>
        )}
      </PropertyRow>

      <PropertyRow icon={<ScrollText size={16} />} label="Policy Type" tooltip="The category or classification of this policy (e.g., Security, Compliance, Operational).">
        {isEditing || editingField === 'internalPolicyKindName' ? (
          <FormField
            control={form.control}
            name="internalPolicyKindName"
            render={({ field }) => (
              <FormItem>
                <FormControl>
                  <CreatableCustomTypeEnumSelect
                    itemLabel="policy type"
                    value={field.value || ''}
                    options={enumOptions ?? []}
                    onCreateOption={onCreateOption}
                    contentRef={popoverRef}
                    onValueChange={(val) => {
                      if (isEditing) {
                        field.onChange(val)
                        return
                      }
                      if ((val || '') === (field.value || '')) {
                        setEditingField(null)
                        return
                      }
                      persistInline('internalPolicyKindName', val, val ? { internalPolicyKindName: val } : { clearInternalPolicyKindName: true })
                    }}
                    placeholder="Select type"
                  />
                </FormControl>

                <FormMessage error={form.formState.errors.internalPolicyKindName} />
              </FormItem>
            )}
          />
        ) : (
          <HoverPencilWrapper
            showPencil={editAllowed}
            className={`${editAllowed ? 'cursor-pointer' : 'cursor-not-allowed'} truncate text-sm`}
            onPencilClick={() => {
              if (!isEditing && editAllowed) setEditingField('internalPolicyKindName')
            }}
          >
            <div
              onDoubleClick={() => {
                if (!isEditing && editAllowed) setEditingField('internalPolicyKindName')
              }}
            >
              <div className="w-full block min-h-6">
                {policy.internalPolicyKindName ? <CustomTypeEnumValue value={policy.internalPolicyKindName} options={enumOptions ?? []} showUnmatchedValue /> : <EmptyValue />}
              </div>
            </div>
          </HoverPencilWrapper>
        )}
      </PropertyRow>

      <PropertyRow icon={<Calendar size={16} />} label="Review date" tooltip="The date when this policy should be reviewed for accuracy, relevance, and compliance." valueRef={reviewTriggerRef}>
        {isEditing || editingField === 'reviewDue' ? (
          <Controller
            name="reviewDue"
            control={form.control}
            render={({ field }) => (
              <>
                <CalendarPopover
                  field={isEditing ? field : { ...field, onChange: () => undefined }}
                  contentRef={reviewPopoverRef}
                  onChange={(date) => {
                    if (isEditing) {
                      return
                    }
                    const current = field.value
                    if (date && current ? isSameDay(date, current) : date === current) {
                      setEditingField(null)
                      return
                    }
                    persistInline('reviewDue', date, date ? { reviewDue: date } : { clearReviewDue: true })
                  }}
                  disabledFrom={new Date()}
                  required
                />
                <FormMessage error={form.formState.errors.reviewDue} />
              </>
            )}
          />
        ) : (
          <HoverPencilWrapper
            showPencil={editAllowed}
            className={`${editAllowed ? 'cursor-pointer' : 'cursor-not-allowed'} truncate text-sm`}
            onPencilClick={() => {
              if (!isEditing && editAllowed) setEditingField('reviewDue')
            }}
          >
            <div
              onDoubleClick={() => {
                if (!isEditing && editAllowed) setEditingField('reviewDue')
              }}
            >
              <span className="block min-h-6">{policy.reviewDue ? formatDate(policy.reviewDue) : <EmptyValue />}</span>
            </div>
          </HoverPencilWrapper>
        )}
      </PropertyRow>
    </>
  )
}

export default PropertiesCard
