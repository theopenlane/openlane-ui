'use client'

import React, { useState } from 'react'
import { type Group, type InternalPolicyByIdFragment, type UpdateInternalPolicyInput } from '@repo/codegen/src/schema'
import { Stamp, CircleArrowRight } from 'lucide-react'
import { Controller, type UseFormReturn } from 'react-hook-form'
import { useGroupSelect } from '@/lib/graphql-hooks/group'
import { type EditPolicyMetadataFormData } from '@/components/pages/protected/policies/view/hooks/use-form-schema.ts'
import { SearchableSingleSelect } from '@/components/shared/searchableSingleSelect/searchable-single-select'
import { usePersistFormField, type TPersistOptions } from '@/components/shared/crud-base/persist-form-field'
import { Card } from '@theopenlane/ui/cardpanel'
import { PropertyRow } from '@/components/shared/property-row/property-row'
import { PropertyList } from '@/components/shared/property-row/property-card'
import { AuthorityValue } from '@/components/shared/property-row/authority-value'

type TAuthorityCardProps = {
  form: UseFormReturn<EditPolicyMetadataFormData>
  approver?: InternalPolicyByIdFragment['approver']
  delegate?: InternalPolicyByIdFragment['delegate']
  isEditing: boolean
  editAllowed: boolean
  handleUpdate?: (val: UpdateInternalPolicyInput, options?: TPersistOptions) => Promise<void> | void
  isCreate?: boolean
  activeField?: string | null
  setActiveField?: (field: string | null) => void
}

const AuthorityCard: React.FC<TAuthorityCardProps> = ({ form, isEditing, isCreate, approver, delegate, editAllowed, handleUpdate, activeField, setActiveField }) => {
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

  const startEditing = (editingKey: 'approver' | 'delegate') => {
    if (!isEditing && editAllowed) setEditingField(editingKey)
  }

  const renderField = (fieldKey: 'approverID' | 'delegateID', label: string, tooltip: string, icon: React.ReactNode, value: Group | null | undefined, editingKey: 'approver' | 'delegate') => {
    const showEditable = editAllowed && (isEditing || editingField === editingKey)

    return (
      <PropertyRow icon={icon} label={label} tooltip={tooltip}>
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
          <AuthorityValue label={label} value={value} canEdit={editAllowed} onEdit={() => startEditing(editingKey)} />
        )}
      </PropertyRow>
    )
  }

  const rows = (
    <>
      {renderField('approverID', 'Approver', 'The group or individual responsible for approving this policy before it can be published.', <Stamp size={16} />, approver as Group, 'approver')}
      {renderField('delegateID', 'Delegate', 'The group or individual who can act on behalf of the approver when they are unavailable.', <CircleArrowRight size={16} />, delegate as Group, 'delegate')}
    </>
  )

  if (!isCreate) return rows

  return (
    <Card className="p-4">
      <PropertyList>{rows}</PropertyList>
    </Card>
  )
}

export default AuthorityCard
