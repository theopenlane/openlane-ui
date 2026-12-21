import { usePersistFormField, type TPersistOptions } from '@/components/shared/crud-base/persist-form-field'
import { AuthorityValue } from '@/components/shared/property-row/authority-value'
import { SearchableSingleSelect } from '@/components/shared/searchableSingleSelect/searchable-single-select'
import { buildClearableUpdate } from '@/components/shared/searchableSingleSelect/clearable-update'
import { type Entity, type Group, type UpdateControlInput, type UpdateSubcontrolInput } from '@repo/codegen/src/schema'
import { type Option } from '@theopenlane/ui/multiple-selector'
import { useFormContext, Controller } from 'react-hook-form'
import { PropertyRow } from '@/components/shared/property-row/property-row'

const CONTROL_AUTHORITY_CLEAR_KEYS: Record<'controlOwnerID' | 'delegateID' | 'responsiblePartyID', 'clearControlOwner' | 'clearDelegate' | 'clearResponsibleParty'> = {
  controlOwnerID: 'clearControlOwner',
  delegateID: 'clearDelegate',
  responsiblePartyID: 'clearResponsibleParty',
}

export const AuthorityField = ({
  label,
  fieldKey,
  icon,
  tooltip,
  value,
  editingKey,
  isEditing,
  isEditAllowed,
  editingField,
  setEditingField,
  options,
  isLoadingOptions,
  handleUpdate,
  hideAvatar,
}: {
  label: string
  fieldKey: 'controlOwnerID' | 'delegateID' | 'responsiblePartyID'
  icon: React.ReactNode
  tooltip: string
  value: Group | Entity | undefined | null
  editingKey: string
  isEditing: boolean
  isEditAllowed: boolean
  editingField: string | null
  setEditingField: (field: string | null) => void
  options: Option[]
  isLoadingOptions: boolean
  handleUpdate?: (val: UpdateControlInput | UpdateSubcontrolInput, options?: TPersistOptions) => Promise<void>
  hideAvatar?: boolean
}) => {
  const { control } = useFormContext()
  const persistField = usePersistFormField()

  const editing = isEditAllowed && (isEditing || editingField === editingKey)

  const startEditing = () => {
    if (!isEditing && isEditAllowed) setEditingField(editingKey)
  }

  return (
    <PropertyRow icon={icon} label={label} tooltip={tooltip}>
      {editing ? (
        <Controller
          control={control}
          name={fieldKey}
          render={({ field }) => (
            <SearchableSingleSelect
              value={field.value ?? value?.id}
              options={options}
              placeholder={`Select ${label.toLowerCase()}`}
              clearable
              onChange={(val) => {
                setEditingField(null)
                if (!isEditing && handleUpdate) {
                  if (val === (field.value ?? value?.id ?? '')) return
                  const input = buildClearableUpdate(fieldKey, val, CONTROL_AUTHORITY_CLEAR_KEYS[fieldKey]) as UpdateControlInput | UpdateSubcontrolInput
                  void persistField(fieldKey, val, (options) => handleUpdate(input, options))
                  return
                }
                field.onChange(val)
              }}
              onClose={() => setEditingField(null)}
              autoFocus
              inlineEdit={!isEditing}
              loading={isLoadingOptions}
              className="w-full"
            />
          )}
        />
      ) : (
        <AuthorityValue label={label} value={value} canEdit={isEditAllowed} onEdit={startEditing} showPencil hideAvatar={hideAvatar} />
      )}
    </PropertyRow>
  )
}
