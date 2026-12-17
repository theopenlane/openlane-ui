'use client'

import React, { useState } from 'react'
import { type Group, type InternalPolicyByIdFragment, type UpdateInternalPolicyInput } from '@repo/codegen/src/schema'
import { Stamp, CircleArrowRight, HelpCircle } from 'lucide-react'
import { Controller, type UseFormReturn } from 'react-hook-form'
import { Avatar } from '@/components/shared/avatar/avatar'
import { useGroupSelect } from '@/lib/graphql-hooks/group'
import { type EditPolicyMetadataFormData } from '@/components/pages/protected/policies/view/hooks/use-form-schema.ts'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@theopenlane/ui/tooltip'
import { SearchableSingleSelect } from '@/components/shared/searchableSingleSelect/searchable-single-select'
import { usePersistFormField, type TPersistOptions } from '@/components/shared/crud-base/persist-form-field'
import { Card } from '@theopenlane/ui/cardpanel'
import { HoverPencilWrapper } from '@/components/shared/hover-pencil-wrapper/hover-pencil-wrapper'

type TAuthorityCardProps = {
  form: UseFormReturn<EditPolicyMetadataFormData>
  approver?: InternalPolicyByIdFragment['approver']
  delegate?: InternalPolicyByIdFragment['delegate']
  isEditing: boolean
  editAllowed: boolean
  handleUpdate?: (val: UpdateInternalPolicyInput, options?: TPersistOptions) => Promise<void> | void
  inputClassName?: string
  isCreate?: boolean
  activeField?: string | null
  setActiveField?: (field: string | null) => void
}

const AuthorityCard: React.FC<TAuthorityCardProps> = ({ form, isEditing, isCreate, approver, delegate, editAllowed, handleUpdate, inputClassName, activeField, setActiveField }) => {
  const [internalEditingField, setInternalEditingField] = useState<'approver' | 'delegate' | null>(null)
  const persistField = usePersistFormField<EditPolicyMetadataFormData>()
  const isControlled = activeField !== undefined && setActiveField !== undefined
  const editingField = isControlled ? activeField : internalEditingField
  const setEditingField = isControlled ? setActiveField : setInternalEditingField

  const { groupOptions: options, isLoading: isLoadingOptions } = useGroupSelect({ enabled: isEditing || !!editingField })

  const toAuthorityInput = (field: 'approverID' | 'delegateID', value: string): UpdateInternalPolicyInput => {
    if (field === 'approverID') {
      return value ? { approverID: value } : { clearApprover: true }
    }
    return value ? { delegateID: value } : { clearDelegate: true }
  }

  const handleSelect = (field: 'approverID' | 'delegateID', value: string) => {
    setEditingField(null)
    if (!handleUpdate || (form.getValues(field) ?? '') === value) {
      return
    }
    void persistField(field, value, (options) => handleUpdate(toAuthorityInput(field, value), options))
  }

  const renderField = (fieldKey: 'approverID' | 'delegateID', label: string, icon: React.ReactNode, value: Group | null | undefined, editingKey: 'approver' | 'delegate') => {
    const displayName = value?.displayName || `No ${label}`
    const showEditable = editAllowed && (isEditing || editingField === editingKey)

    return (
      <div className="flex items-center border-b border-border pb-3 narrow-rail:rail-row-stacked">
        <div className={`flex gap-2 min-w-40 items-center ${inputClassName ?? ''} `}>
          {icon}
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <div className="flex items-center gap-1">
                  <span className="cursor-help text-sm">{label}</span>
                  <HelpCircle size={12} className="text-muted-foreground" />
                </div>
              </TooltipTrigger>
              <TooltipContent>
                <p>
                  {label === 'Approver'
                    ? 'The group or individual responsible for approving this policy before it can be published.'
                    : 'The group or individual who can act on behalf of the approver when they are unavailable.'}
                </p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>

        {showEditable ? (
          <Controller
            name={fieldKey}
            control={form.control}
            render={({ field }) => (
              <SearchableSingleSelect
                value={field.value}
                options={options}
                placeholder={`Select ${label.toLowerCase()}`}
                autoFocus
                inlineEdit={!isEditing}
                loading={isLoadingOptions}
                clearable
                onClose={() => setEditingField(null)}
                onChange={(val) => {
                  if (isEditing) {
                    field.onChange(val)
                    return
                  }
                  handleSelect(fieldKey, val)
                }}
              />
            )}
          />
        ) : (
          <TooltipProvider disableHoverableContent>
            <Tooltip>
              <HoverPencilWrapper
                showPencil={editAllowed}
                className={`min-w-40 w-full bg-unset }`}
                onPencilClick={() => {
                  if (!isEditing && editAllowed) {
                    setEditingField(editingKey)
                  }
                }}
              >
                <TooltipTrigger
                  type="button"
                  onClick={() => {
                    if (!isEditing && editAllowed) {
                      setEditingField(editingKey)
                    }
                  }}
                  className={`${editAllowed ? 'cursor-pointer' : 'cursor-not-allowed'} bg-unset w-full`}
                >
                  <div className="flex gap-2 items-center">
                    <Avatar entity={value as Group} variant="small" />
                    <span className="truncate text-sm">{displayName}</span>
                  </div>
                </TooltipTrigger>
              </HoverPencilWrapper>
              <TooltipContent side="bottom">{displayName}</TooltipContent>
            </Tooltip>
          </TooltipProvider>
        )}
      </div>
    )
  }

  if (!isCreate) {
    return (
      <div className="flex flex-col gap-4 pb-4">
        {renderField('approverID', 'Approver', <Stamp size={16} />, approver as Group, 'approver')}
        {renderField('delegateID', 'Delegate', <CircleArrowRight size={16} />, delegate as Group, 'delegate')}
      </div>
    )
  }

  return (
    <Card className="p-4">
      <div className="m-1">{renderField('approverID', 'Approver', <Stamp size={16} />, approver as Group, 'approver')}</div>
      <div className="m-1">{renderField('delegateID', 'Delegate', <CircleArrowRight size={16} />, delegate as Group, 'delegate')}</div>
    </Card>
  )
}

export default AuthorityCard
