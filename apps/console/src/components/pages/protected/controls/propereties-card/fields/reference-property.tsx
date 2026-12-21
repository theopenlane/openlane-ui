import { usePersistFormField, type TPersistOptions } from '@/components/shared/crud-base/persist-form-field'
import { EmptyValue } from '@/components/shared/empty-value/empty-value'
import { PropertyRow } from '@/components/shared/property-row/property-row'
import { HoverPencilWrapper } from '@/components/shared/hover-pencil-wrapper/hover-pencil-wrapper'
import { useNotification } from '@/hooks/useNotification'
import { type UpdateControlInput, type UpdateSubcontrolInput } from '@repo/codegen/src/schema'
import { Input } from '@theopenlane/ui/input'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@theopenlane/ui/tooltip'
import { CopyIcon, FolderIcon } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Controller, useFormContext } from 'react-hook-form'

const REFERENCE_CLEAR_KEYS = {
  referenceID: 'clearReferenceID',
  auditorReferenceID: 'clearAuditorReferenceID',
  externalUUID: 'clearExternalUUID',
} as const

export const ReferenceProperty = ({
  name,
  isEditAllowed,
  label,
  icon,
  tooltip,
  value,
  isEditing,
  handleUpdate,
  activeField,
  setActiveField,
  fieldId,
}: {
  name: keyof typeof REFERENCE_CLEAR_KEYS
  isEditAllowed: boolean
  label: string
  icon?: React.ReactNode
  tooltip: string
  value?: string | null
  isEditing: boolean
  handleUpdate?: (val: UpdateControlInput | UpdateSubcontrolInput, options?: TPersistOptions) => Promise<void>
  activeField?: string | null
  setActiveField?: (field: string | null) => void
  fieldId?: string
}) => {
  const { control } = useFormContext()
  const persistField = usePersistFormField()
  const { successNotification } = useNotification()
  const [internalEditing, setInternalEditing] = useState(false)
  const resolvedFieldId = fieldId ?? name
  const isControlled = activeField !== undefined && setActiveField !== undefined
  const isActive = isControlled ? activeField === resolvedFieldId : internalEditing

  const inputRef = useRef<HTMLInputElement>(null)

  const editing = isEditAllowed && (isEditing || isActive)

  const handleClick = () => {
    if (!isEditing && isEditAllowed) {
      if (isControlled) {
        setActiveField?.(resolvedFieldId)
      } else {
        setInternalEditing(true)
      }
    }
  }

  useEffect(() => {
    if (isActive && inputRef.current) {
      inputRef.current.focus()
    }
  }, [isActive])

  const handleCopy = () => {
    if (!value) return
    navigator.clipboard.writeText(value)
    successNotification({ description: `${label} copied to clipboard` })
  }

  return (
    <PropertyRow icon={icon || <FolderIcon size={16} />} label={label} tooltip={tooltip}>
      {editing ? (
        <Controller
          control={control}
          name={name}
          render={({ field }) => (
            <Input
              {...field}
              ref={inputRef}
              className="w-full"
              placeholder={label}
              onBlur={(e: React.FocusEvent<HTMLInputElement>) => {
                if (isEditing) return

                const trimmed = e.target.value.trim()
                field.onChange(trimmed)
                if (isControlled) {
                  setActiveField?.(null)
                } else {
                  setInternalEditing(false)
                }
                if ((value ?? '') !== trimmed && handleUpdate) {
                  const input = trimmed ? { [name]: trimmed } : { [REFERENCE_CLEAR_KEYS[name]]: true }
                  void persistField(name, trimmed, (options) => handleUpdate(input, options))
                }
              }}
              onKeyDown={(e: React.KeyboardEvent<HTMLInputElement>) => {
                if (e.key === 'Enter') {
                  ;(e.target as HTMLInputElement).blur()
                }
              }}
            />
          )}
        />
      ) : (
        <HoverPencilWrapper showPencil={isEditAllowed} onPencilClick={isEditAllowed ? handleClick : undefined}>
          {value ? (
            <div className="flex items-center gap-2 cursor-pointer" onDoubleClick={handleClick}>
              <span>{value}</span>
              <TooltipProvider disableHoverableContent>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        handleCopy()
                      }}
                    >
                      <CopyIcon className="w-4 h-4" />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent side="bottom">Copy</TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>
          ) : (
            <span className="cursor-pointer" onDoubleClick={handleClick}>
              <EmptyValue />
            </span>
          )}
        </HoverPencilWrapper>
      )}
    </PropertyRow>
  )
}
