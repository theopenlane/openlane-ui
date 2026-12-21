'use client'

import React, { useEffect, useMemo, useState } from 'react'
import { z, type ZodObject, type ZodRawShape } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { useWatch } from 'react-hook-form'
import { useForm, FormProvider, Controller, useFieldArray } from 'react-hook-form'
import { Dialog, DialogContent, DialogTrigger, DialogHeader, DialogFooter, DialogTitle } from '@theopenlane/ui/dialog'
import { Button } from '@theopenlane/ui/button'
import { Pencil, PlusIcon as Plus, Trash2 } from 'lucide-react'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@theopenlane/ui/select'
import { parseErrorMessage, UserFacingError } from '@/utils/graphQlErrorMatcher'
import { useNotification } from '@/hooks/useNotification'
import { ClientError } from 'graphql-request'
import { Input } from '@theopenlane/ui/input'
import MultipleSelector, { type Option } from '@theopenlane/ui/multiple-selector'
import { CalendarPopover } from '@theopenlane/ui/calendar-popover'
import { SaveButton } from '@/components/shared/save-button/save-button'
import { CancelButton } from '@/components/shared/cancel-button.tsx/cancel-button'
import { type ObjectTypes } from '@repo/codegen/src/type-names'
import { type EnumOptionsGeneric } from '../page'
import { toHumanLabel } from '@/utils/strings'
import { buildResponsibilityPayload, type ResponsibilitySelection } from '../form-fields/responsibility-field-utils'
import { ResponsibilityPicker } from '../form-fields/responsibility-picker'
import { useBulkUpdateFeedback } from '../use-bulk-update-feedback'
import { type BulkUpdatePayload } from '../types'
import { tableActionAnchor } from '@/components/shared/element-anchor/element-anchor'
import { OBJECT_QUERY_CONFIG, type ObjectTypeObjects } from '@/components/shared/object-association/object-association-config'
import { getAssociationActionLabel } from '@/components/shared/bulk-edit-shared-objects/association-action-labels'
import { buildMutationKey } from '@/components/shared/object-association/utils'
import { useModuleAccess } from '@/lib/subscription-plan/hooks/use-module-access'
import { BulkEditAssociationCollapsible } from '@/components/shared/bulk-edit-shared-objects/bulk-edit-association-collapsible'
import { BulkEditSingleObjectAssociation } from '@/components/shared/bulk-edit-shared-objects/bulk-edit-single-object-association'

type TAssociationAddKey<TUpdateInput> = { [K in keyof TUpdateInput]-?: K extends `add${string}IDs` ? K : never }[keyof TUpdateInput]

export type TBulkEditAssociations<TUpdateInput> = Partial<Record<TAssociationAddKey<TUpdateInput>, ObjectTypeObjects>>

export type TBulkResponsibilityPickerProps = {
  selectedIds: string[]
  allowPersonnel?: boolean
  value: ResponsibilitySelection
  onChange: (selection: ResponsibilitySelection) => void
}

export type ResponsibilityFieldsMap = Record<
  string,
  { fieldBaseName: string; allowPersonnel?: boolean; stringFieldName?: string; renderPicker?: (props: TBulkResponsibilityPickerProps) => React.ReactElement }
>

export interface BulkEditFieldOption {
  label: string
  value: string
}

interface GenericBulkEditDialogProps<T extends { id: string }, TUpdateInput> {
  selectedItems: T[]
  setSelectedItems: React.Dispatch<React.SetStateAction<T[]>>
  schema: ZodObject<ZodRawShape>
  bulkEditMutation: {
    mutateAsync: (params: { ids: string[]; input: TUpdateInput }) => Promise<BulkUpdatePayload>
  }
  entityType?: ObjectTypes
  displayName?: string
  displayNamePlural?: string
  open?: boolean
  onOpenChange?: (open: boolean) => void
  enumOpts?: EnumOptionsGeneric
  responsibilityFields?: ResponsibilityFieldsMap
  fieldLabels?: Record<string, string>
  associations?: TBulkEditAssociations<TUpdateInput>
}

const fieldItemSchema = z.object({
  fieldKey: z.string().optional(),
  selectedValue: z.union([z.string(), z.boolean(), z.array(z.string())]).optional(),
  selectedDate: z.date().nullable().optional(),
  selectedResponsibility: z.custom<ResponsibilitySelection>().optional(),
})

const bulkEditSchema = z.object({
  fieldsArray: z.array(fieldItemSchema),
})

interface BulkEditFormValues {
  fieldsArray: Array<{
    fieldKey?: string
    selectedValue?: string | boolean | string[]
    selectedDate?: Date | null
    selectedResponsibility?: ResponsibilitySelection
  }>
}

const getEnumKey = (fieldKey: string) => `${fieldKey.replace(/Name$/, '')}Options`

export function GenericBulkEditDialog<T extends { id: string }, TUpdateInput>({
  selectedItems,
  setSelectedItems,
  schema,
  bulkEditMutation,
  entityType,
  displayName,
  displayNamePlural,
  open: openProp,
  onOpenChange,
  enumOpts,
  responsibilityFields,
  fieldLabels,
  associations,
}: GenericBulkEditDialogProps<T, TUpdateInput>) {
  const { hasObjectType } = useModuleAccess()
  const associationTypes = useMemo(
    () =>
      new Map(
        (Object.entries(associations ?? {}) as [string, ObjectTypeObjects][]).filter(
          ([key, objectType]) => key === buildMutationKey('add', OBJECT_QUERY_CONFIG[objectType].inputName) && hasObjectType(OBJECT_QUERY_CONFIG[objectType].objectType),
        ),
      ),
    [associations, hasObjectType],
  )
  const getFieldLabel = (key: string) => {
    const associationType = associationTypes.get(key)
    return fieldLabels?.[key] ?? (associationType ? getAssociationActionLabel(associationType) : toHumanLabel(key))
  }
  const [collapsedAssociations, setCollapsedAssociations] = useState<Record<string, boolean>>({})
  const [open, setOpen] = useState(openProp ?? false)
  const { errorNotification } = useNotification()
  const { notifyBulkUpdate } = useBulkUpdateFeedback()
  const entityLabel = displayName ?? toHumanLabel(entityType as string)

  const handleOpenChange = (nextOpen: boolean) => {
    setOpen(nextOpen)
    onOpenChange?.(nextOpen)
  }

  const form = useForm<BulkEditFormValues>({
    resolver: zodResolver(bulkEditSchema),
    defaultValues: {
      fieldsArray: [],
    },
  })

  const fieldShape = schema.shape
  const selectedIds = useMemo(() => selectedItems.map((item) => item.id), [selectedItems])
  const fieldKeys = [...Object.keys(fieldShape), ...associationTypes.keys()]

  const { control, handleSubmit } = form

  const watchedFields = useWatch({ control, name: 'fieldsArray' }) || []
  const hasFieldsToUpdate = watchedFields.some(
    (field) =>
      field.fieldKey &&
      ((field.selectedValue !== undefined && field.selectedValue !== '' && (!Array.isArray(field.selectedValue) || field.selectedValue.length > 0)) ||
        (field.selectedDate !== undefined && field.selectedDate !== null) ||
        field.selectedResponsibility !== undefined),
  )

  const { fields, append, update, replace, remove } = useFieldArray({
    control,
    name: 'fieldsArray',
    rules: { maxLength: fieldKeys.length },
  })

  useEffect(() => {
    if (open) {
      replace([])
      append({
        fieldKey: undefined,
        selectedValue: undefined,
        selectedDate: undefined,
        selectedResponsibility: undefined,
      })
      setCollapsedAssociations({})
    }
  }, [open, append, replace])

  const onSubmit = async () => {
    const input: TUpdateInput = {} as TUpdateInput

    if (watchedFields.length === 0 || selectedIds.length === 0) return

    watchedFields.forEach((field) => {
      const key = field.fieldKey
      if (!key) return

      const respConfig = responsibilityFields?.[key]
      if (respConfig && field.selectedResponsibility !== undefined) {
        const selection = field.selectedResponsibility
        const baseName = respConfig.fieldBaseName
        Object.assign(input as object, buildResponsibilityPayload(baseName, selection, { mode: 'update', allowPersonnel: respConfig.allowPersonnel, stringFieldName: respConfig.stringFieldName }))
        return
      }

      if (field.selectedValue !== undefined && field.selectedValue !== '') {
        if (Array.isArray(field.selectedValue) && field.selectedValue.length === 0) return
        input[key as keyof TUpdateInput] = field.selectedValue as TUpdateInput[keyof TUpdateInput]
      }
      if (field.selectedDate) {
        input[key as keyof TUpdateInput] = field.selectedDate as TUpdateInput[keyof TUpdateInput]
      }
    })

    try {
      const result = await bulkEditMutation.mutateAsync({ ids: selectedIds, input })
      if (
        !notifyBulkUpdate({
          requestedCount: selectedIds.length,
          updatedIDs: result.updatedIDs,
          notUpdatedIDs: result.notUpdatedIDs,
          error: result.error,
          singular: entityLabel.toLowerCase() || 'record',
          plural: displayNamePlural?.toLowerCase(),
          setSelected: setSelectedItems,
        })
      )
        return

      handleOpenChange(false)
    } catch (error: unknown) {
      let errorMessage: string | undefined
      if (error instanceof ClientError) {
        errorMessage = parseErrorMessage(error.response.errors)
      } else if (error instanceof UserFacingError) {
        errorMessage = error.message
      }
      errorNotification({
        title: errorMessage ?? `Failed to bulk edit ${entityLabel?.toLowerCase()}. Please try again.`,
      })
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <FormProvider {...form}>
        <DialogTrigger asChild {...(entityType ? tableActionAnchor(entityType, 'bulk-edit') : {})}>
          <Button disabled={selectedItems.length === 0} icon={<Pencil />} iconPosition="left" variant="secondary">
            {selectedItems.length > 0 ? `Bulk Edit (${selectedItems.length})` : 'Bulk Edit'}
          </Button>
        </DialogTrigger>
        <form onSubmit={handleSubmit(onSubmit)}>
          <DialogContent onOpenAutoFocus={(e) => e.preventDefault()} className="max-w-145 overflow-visible">
            <DialogHeader>
              <DialogTitle>Bulk edit {entityLabel?.toLowerCase()}</DialogTitle>
            </DialogHeader>
            <div className="flex flex-col gap-4 mt-4">
              {fields.map((item, index) => {
                const fieldKey = watchedFields[index]?.fieldKey
                const zodType = fieldKey ? fieldShape[fieldKey] : undefined

                const enumKey = fieldKey ? getEnumKey(fieldKey) : undefined
                const selectOptions = enumOpts && enumKey ? enumOpts[enumKey] : undefined

                const getInnerZodType = (zodType: z.core.$ZodType): z.core.$ZodType => {
                  if (zodType instanceof z.ZodOptional || zodType instanceof z.ZodNullable) {
                    return getInnerZodType(zodType.unwrap())
                  }
                  return zodType
                }
                const innerZodType = zodType ? getInnerZodType(zodType) : undefined
                const association = fieldKey ? associationTypes.get(fieldKey) : undefined

                return (
                  <div key={item.id} className="flex flex-col gap-2 w-full">
                    <div className="flex items-start gap-2 w-full">
                      <div className="flex flex-col items-start gap-2">
                        <Select
                          value={fieldKey || undefined}
                          onValueChange={(value) => {
                            update(index, {
                              fieldKey: value,
                              selectedValue: undefined,
                              selectedDate: undefined,
                              selectedResponsibility: undefined,
                            })
                          }}
                        >
                          <SelectTrigger className="w-48">
                            <SelectValue placeholder="Select field..." />
                          </SelectTrigger>
                          <SelectContent>
                            {fieldKeys.map((key) => (
                              <SelectItem key={key} value={key} disabled={fields.some((f, i) => watchedFields[i]?.fieldKey === key && i !== index)}>
                                {getFieldLabel(key)}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      {association ? null : fieldKey && responsibilityFields?.[fieldKey] ? (
                        <Controller
                          control={control}
                          name={`fieldsArray.${index}.selectedResponsibility`}
                          render={({ field }) => {
                            const { allowPersonnel, renderPicker } = responsibilityFields[fieldKey]
                            const pickerProps: TBulkResponsibilityPickerProps = { selectedIds, allowPersonnel, value: field.value, onChange: field.onChange }
                            return renderPicker ? renderPicker(pickerProps) : <ResponsibilityPicker allowPersonnel={allowPersonnel} value={field.value} onChange={field.onChange} />
                          }}
                        />
                      ) : fieldKey && innerZodType instanceof z.ZodArray && selectOptions ? (
                        <Controller
                          control={control}
                          name={`fieldsArray.${index}.selectedValue`}
                          render={({ field }) => {
                            const selectedOptionIds = Array.isArray(field.value) ? (field.value as string[]) : []
                            const value: Option[] = selectedOptionIds.map((id) => selectOptions.find((o) => o.value === id) ?? { value: id, label: id })
                            return (
                              <MultipleSelector
                                commandProps={{ className: 'w-60' }}
                                options={selectOptions}
                                value={value}
                                placeholder={`Select ${getFieldLabel(fieldKey).toLowerCase()}...`}
                                onChange={(opts) => field.onChange(opts.map((o) => o.value))}
                              />
                            )
                          }}
                        />
                      ) : fieldKey && selectOptions ? (
                        <Controller
                          control={control}
                          name={`fieldsArray.${index}.selectedValue`}
                          render={({ field }) => (
                            <Select value={field.value === undefined ? undefined : String(field.value)} onValueChange={field.onChange}>
                              <SelectTrigger className="w-60">
                                <SelectValue placeholder={`Select ${getFieldLabel(fieldKey).toLowerCase()}...`} />
                              </SelectTrigger>
                              <SelectContent>
                                {selectOptions.map((option) => (
                                  <SelectItem key={String(option.value)} value={String(option.value)}>
                                    {String(option.label)}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          )}
                        />
                      ) : fieldKey && innerZodType instanceof z.ZodDate ? (
                        // Render date picker
                        <Controller
                          control={control}
                          name={`fieldsArray.${index}.selectedDate`}
                          render={({ field }) => (
                            <CalendarPopover
                              required={false}
                              field={field}
                              showNowButton={true}
                              onChange={(date) => {
                                if (date) field.onChange(new Date(date))
                              }}
                            />
                          )}
                        />
                      ) : fieldKey && innerZodType instanceof z.ZodBoolean ? (
                        // Render boolean select
                        <Controller
                          control={control}
                          name={`fieldsArray.${index}.selectedValue`}
                          render={({ field }) => (
                            <Select value={field.value === undefined ? undefined : String(field.value)} onValueChange={(val) => field.onChange(val === 'true')}>
                              <SelectTrigger className="w-32">
                                <SelectValue placeholder="Select value..." />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="true">True</SelectItem>
                                <SelectItem value="false">False</SelectItem>
                              </SelectContent>
                            </Select>
                          )}
                        />
                      ) : fieldKey ? (
                        // Fallback to text input
                        <Controller
                          control={control}
                          name={`fieldsArray.${index}.selectedValue`}
                          render={({ field }) => (
                            <Input {...field} variant="medium" placeholder={getFieldLabel(fieldKey || '')} className="w-full" value={field.value === undefined ? '' : String(field.value)} />
                          )}
                        />
                      ) : null}
                      <Button icon={<Trash2 />} iconPosition="center" variant="secondary" className={association ? 'mt-1 ml-auto' : 'mt-1'} onClick={() => remove(index)}></Button>
                    </div>
                    {association && (
                      <BulkEditAssociationCollapsible
                        isCollapsed={!!collapsedAssociations[item.id]}
                        selectedCount={Array.isArray(watchedFields[index]?.selectedValue) ? watchedFields[index].selectedValue.length : 0}
                        displayLabel={getAssociationActionLabel(association)}
                        onToggle={() => setCollapsedAssociations((prev) => ({ ...prev, [item.id]: !prev[item.id] }))}
                      >
                        <div className="max-h-[40vh] overflow-y-auto">
                          <BulkEditSingleObjectAssociation
                            key={association}
                            objectType={association}
                            onChange={(map) => form.setValue(`fieldsArray.${index}.selectedValue`, map[OBJECT_QUERY_CONFIG[association].inputName] ?? [])}
                          />
                        </div>
                      </BulkEditAssociationCollapsible>
                    )}
                  </div>
                )
              })}
              {fields.length < fieldKeys.length && (
                <Button
                  icon={<Plus />}
                  onClick={() => {
                    setCollapsedAssociations(Object.fromEntries(fields.flatMap((f, i) => (associationTypes.has(watchedFields[i]?.fieldKey ?? '') ? [[f.id, true]] : []))))
                    append({
                      fieldKey: undefined,
                      selectedValue: undefined,
                      selectedDate: undefined,
                      selectedResponsibility: undefined,
                    })
                  }}
                  iconPosition="left"
                  variant="secondary"
                >
                  Add field
                </Button>
              )}
            </div>
            <DialogFooter className="mt-6 flex gap-2">
              <SaveButton disabled={!hasFieldsToUpdate} onClick={form.handleSubmit(onSubmit)} />
              <CancelButton
                onClick={() => {
                  handleOpenChange(false)
                  replace([])
                }}
              ></CancelButton>
            </DialogFooter>
          </DialogContent>
        </form>
      </FormProvider>
    </Dialog>
  )
}
