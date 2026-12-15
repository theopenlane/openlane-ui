import { usePersistFormField, type TPersistOptions } from '@/components/shared/crud-base/persist-form-field'
import { activatable } from '@theopenlane/ui/lib/a11y'
import { HoverPencilWrapper } from '@/components/shared/hover-pencil-wrapper/hover-pencil-wrapper'
import useClickOutsideWithPortal from '@/hooks/useClickOutsideWithPortal'
import useEscapeKey from '@/hooks/useEscapeKey'
import { useGetControlCategories, useGetControlSubcategories } from '@/lib/graphql-hooks/control'
import { Popover, PopoverContent, PopoverTrigger } from '@radix-ui/react-popover'
import { type UpdateControlInput, type UpdateSubcontrolInput } from '@repo/codegen/src/schema'
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@theopenlane/ui/command'
import { cn } from '@theopenlane/ui/lib/utils'
import { ChevronDown, PlusIcon } from 'lucide-react'
import { useId, useMemo, useRef, useState } from 'react'
import { useFormContext, Controller } from 'react-hook-form'

export const EditableSelectFromQuery = ({
  label,
  name,
  isEditing,
  icon,
  handleUpdate,
  isEditAllowed,
  iconAndLabelVisible = true,
  hasGap = true,
  gridColWidth = '160',
  activeField,
  setActiveField,
  fieldId,
}: {
  label: string
  name: string
  isEditing: boolean
  icon: React.ReactNode
  handleUpdate?: (val: UpdateControlInput | UpdateSubcontrolInput, options?: TPersistOptions) => Promise<void>
  isEditAllowed: boolean
  iconAndLabelVisible?: boolean
  hasGap?: boolean
  gridColWidth?: string
  activeField?: string | null
  setActiveField?: (field: string | null) => void
  fieldId?: string
}) => {
  const { control } = useFormContext()
  const [internalEditing, setInternalEditing] = useState(false)
  const isCategory = name === 'category'
  const resolvedFieldId = fieldId ?? name
  const isControlled = activeField !== undefined && setActiveField !== undefined
  const isActive = isControlled ? activeField === resolvedFieldId : internalEditing
  const { data: categoriesData } = useGetControlCategories({ enabled: isEditing || isActive })
  const { data: subcategoriesData } = useGetControlSubcategories({ enabled: isEditing || isActive })
  const { getValues } = useFormContext()
  const persistField = usePersistFormField()
  const [input, setInput] = useState('')
  const [open, setOpen] = useState(false)

  const rawOptions = useMemo(() => {
    return isCategory ? (categoriesData?.controlCategories ?? []) : (subcategoriesData?.controlSubcategories ?? [])
  }, [isCategory, categoriesData, subcategoriesData])
  const initialOptions = useMemo(() => rawOptions.map((val) => ({ value: val, label: val })), [rawOptions])
  const triggerRef = useRef<HTMLButtonElement>(null)
  const fieldDomId = useId()
  const labelId = `${fieldDomId}-label`
  const triggerId = `${fieldDomId}-trigger`
  const popoverRef = useRef<HTMLDivElement>(null)

  useEscapeKey(() => {
    if (isActive) {
      if (isControlled) {
        setActiveField?.(null)
      } else {
        setInternalEditing(false)
      }
    }
  })

  useClickOutsideWithPortal<HTMLElement>(
    () => {
      if (isActive) {
        if (isControlled) {
          setActiveField?.(null)
        } else {
          setInternalEditing(false)
        }
      }
    },
    {
      refs: { triggerRef, popoverRef },
      enabled: isActive,
    },
  )

  return (
    <div className={cn('grid items-start border-b border-border pb-3 last:border-b-0 narrow-rail:rail-row-stacked', hasGap && 'gap-x-3')} style={{ gridTemplateColumns: `${gridColWidth}px 1fr` }}>
      {iconAndLabelVisible && (
        <div className="flex items-start gap-2">
          <div className="pt-0.5">{icon}</div>
          <div id={labelId} className="text-sm">
            {label}
          </div>
        </div>
      )}

      <div className="text-sm min-w-0">
        <Controller
          name={name}
          control={control}
          render={({ field }) => {
            const editing = isEditAllowed && (isEditing || isActive)

            const handleChange = (val: string) => {
              if (getValues(name) === val) {
                if (isControlled) {
                  setActiveField?.(null)
                } else {
                  setInternalEditing(false)
                }
                return
              }
              if (isControlled) {
                setActiveField?.(null)
              } else {
                setInternalEditing(false)
              }
              if (!isEditing && handleUpdate) {
                void persistField(name, val, (options) => handleUpdate({ [name]: val }, options))
                return
              }
              field.onChange(val)
            }
            if (!editing) {
              return (
                <HoverPencilWrapper
                  showPencil={isEditAllowed}
                  className={isEditAllowed ? 'cursor-pointer' : 'cursor-not-allowed'}
                  onPencilClick={() => {
                    if (isEditAllowed) {
                      if (isControlled) {
                        setActiveField?.(resolvedFieldId)
                      } else {
                        setInternalEditing(true)
                      }
                    }
                  }}
                >
                  <span
                    className="w-full block"
                    onDoubleClick={() => {
                      if (isEditAllowed) {
                        if (isControlled) {
                          setActiveField?.(resolvedFieldId)
                        } else {
                          setInternalEditing(true)
                        }
                      }
                    }}
                  >
                    {field.value || '-'}
                  </span>
                </HoverPencilWrapper>
              )
            }

            const exists = initialOptions.some((opt) => opt.value === field.value)
            const allOptions = exists ? initialOptions : field.value ? [{ value: field.value, label: field.value }, ...initialOptions] : initialOptions
            const filtered = allOptions.filter((opt) => opt.label.toLowerCase().includes(input.toLowerCase()))
            const allowCustomApply = input.trim().length > 0 && !allOptions.some((opt) => opt.label.toLowerCase() === input.toLowerCase())

            const handleCustomApply = () => {
              handleChange(input.trim())
              setInput('')
              setOpen(false)
            }

            return (
              <Popover open={open} onOpenChange={setOpen}>
                <PopoverTrigger asChild>
                  <button
                    ref={triggerRef}
                    id={triggerId}
                    type="button"
                    aria-labelledby={iconAndLabelVisible ? `${labelId} ${triggerId}` : undefined}
                    className="flex w-full text-left text-sm h-10 px-3 justify-between border bg-input rounded-md items-center cursor-pointer"
                  >
                    <span className="truncate">{field.value || `Select ${label.toLowerCase()}`}</span>
                    <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                  </button>
                </PopoverTrigger>
                <PopoverContent className="p-0 bg-input border z-50">
                  <Command ref={popoverRef}>
                    <CommandInput
                      placeholder="Search..."
                      value={input}
                      onValueChange={setInput}
                      onKeyDown={(e) => {
                        if ((e.key === 'Enter' || e.key === 'Tab') && allowCustomApply) {
                          e.preventDefault()
                          handleCustomApply()
                        }
                      }}
                    />
                    <CommandList>
                      <CommandEmpty className="p-2 text-center">No results found.</CommandEmpty>
                      <CommandGroup>
                        {filtered.map((option) => (
                          <CommandItem
                            key={option.value}
                            value={option.label}
                            onSelect={() => {
                              handleChange(option.value)
                              setInput('')
                              setOpen(false)
                            }}
                          >
                            {option.label}
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    </CommandList>
                    {allowCustomApply && (
                      <div className="border-t px-2 py-1" {...activatable(handleCustomApply)}>
                        <div className="w-full justify-start text-left text-sm flex items-center">
                          <PlusIcon className="mr-1 h-4 w-4" />
                          <span>Add&nbsp;</span>
                          <span className="truncate">“{input.trim()}”</span>
                        </div>
                      </div>
                    )}
                  </Command>
                </PopoverContent>
              </Popover>
            )
          }}
        />
      </div>
    </div>
  )
}
