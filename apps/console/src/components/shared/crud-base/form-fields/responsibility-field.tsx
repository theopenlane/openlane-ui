'use client'

import { activatable } from '@repo/ui/lib/a11y'
import { FormField, FormItem, FormLabel, FormControl } from '@repo/ui/form'
import { useFormContext } from 'react-hook-form'
import { type InternalEditingType } from '../generic-sheet'
import { SystemTooltip } from '@repo/ui/system-tooltip'
import { InfoIcon, User, Users, Type, Check, X, ChevronDown, Sparkles } from 'lucide-react'
import { Popover, PopoverContent, PopoverTrigger } from '@repo/ui/popover'
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList, CommandSeparator } from '@repo/ui/command'
import { useMemo, useRef, useState } from 'react'
import useClickOutsideWithPortal from '@/hooks/useClickOutsideWithPortal'
import useEscapeKey from '@/hooks/useEscapeKey'
import { useUserSelect } from '@/lib/graphql-hooks/member'
import { usePersonnelSelect } from '@/lib/graphql-hooks/identity-holder'
import { useGroupSelect } from '@/lib/graphql-hooks/group'
import { useNotification } from '@/hooks/useNotification'
import { useAsyncCommandSearch } from '@/hooks/useAsyncCommandSearch'
import {
  type ResponsibilitySelection,
  type TResponsibilityCustomValue,
  type TResponsibilitySuggestionOption,
  buildResponsibilityInlineUpdate,
  getCustomValueError,
  getCustomValueLabel,
  getResponsibilitySearchPlaceholder,
} from './responsibility-field-utils'
import { PersonnelOptionItem } from './personnel-option-item'
import { ResponsibilitySelectionLabel, ResponsibilityTypeIcon } from './responsibility-type-icon'
import { cn } from '@repo/ui/lib/utils'
import { fieldItemLayoutClassName, type TFieldLayout, fieldLabelLayoutClassName, fieldDisplayLayoutClassName } from './field-layout'
import { InlineEditDisplay } from './inline-edit-display'

interface ResponsibilityFieldProps {
  name: string
  label: string
  fieldBaseName: string
  isEditing: boolean
  isEditAllowed: boolean
  isCreate?: boolean
  internalEditing: string | null
  setInternalEditing: InternalEditingType
  handleUpdate?: (input: Record<string, string | boolean | undefined>) => Promise<void>
  tooltipContent?: string
  icon?: React.ReactNode
  layout?: TFieldLayout
  labelClassName?: string
  userOnly?: boolean
  groupOnly?: boolean
  allowPersonnel?: boolean
  stringFieldName?: string
  customValue?: TResponsibilityCustomValue
  suggestions?: TResponsibilitySuggestionOption[]
  suggestionsHeading?: string
}

const SUGGESTION_SECTIONS = [
  { heading: 'Users', type: 'user' },
  { heading: 'Groups', type: 'group' },
  { heading: 'Personnel', type: 'personnel' },
] as const

const SuggestionOptionItem = ({ option, isSelected, onSelect }: { option: TResponsibilitySuggestionOption; isSelected: boolean; onSelect: () => void }) => (
  <CommandItem value={`suggested-${option.selection.type}-${option.selection.value}`} onSelect={onSelect}>
    <ResponsibilityTypeIcon type={option.selection.type} className="mr-2 h-4 w-4 text-current" />
    <span className="truncate" title={option.selection.displayName ?? option.selection.value}>
      {option.selection.displayName ?? option.selection.value}
    </span>
    <span className="ml-auto shrink-0 pl-2 text-xs text-muted-foreground">{option.hint}</span>
    {isSelected && <Check className="h-4 w-4 shrink-0" />}
  </CommandItem>
)

export const ResponsibilityField: React.FC<ResponsibilityFieldProps> = ({
  name,
  label,
  fieldBaseName,
  isEditing,
  isEditAllowed,
  isCreate = false,
  internalEditing,
  setInternalEditing,
  handleUpdate,
  tooltipContent,
  icon,
  layout = 'vertical',
  labelClassName,
  userOnly = false,
  groupOnly = false,
  allowPersonnel = true,
  stringFieldName,
  customValue = 'email',
  suggestions,
  suggestionsHeading = 'Suggested',
}) => {
  const { control } = useFormContext()
  const [open, setOpen] = useState(false)
  const { searchText, setSearchText, term, debouncedTerm, getIsSearching } = useAsyncCommandSearch()
  const triggerRef = useRef<HTMLDivElement>(null)
  const popoverRef = useRef<HTMLDivElement>(null)

  const personnelEnabled = !userOnly && !groupOnly && allowPersonnel

  const { userOptions } = useUserSelect({ enabled: open })
  const { groupOptions } = useGroupSelect({ enabled: open })
  const { personnelOptions, isFetching: isFetchingPersonnel } = usePersonnelSelect({
    searchText: debouncedTerm,
    enabled: open && personnelEnabled,
  })
  const { errorNotification } = useNotification()

  const isFieldEditing = isCreate || isEditing || internalEditing === name

  useClickOutsideWithPortal(
    () => {
      if (open) {
        setOpen(false)
        if (!isEditing) {
          setInternalEditing(null)
        }
      }
    },
    { refs: { triggerRef, popoverRef } },
  )

  useEscapeKey(() => {
    if (open) {
      setOpen(false)
      if (!isEditing) {
        setInternalEditing(null)
      }
    }
  })

  const handleClick = () => {
    if (!isEditing && isEditAllowed) {
      setInternalEditing(name)
      setOpen(true)
    }
  }

  const handleSelect = async (selection: ResponsibilitySelection, field: { onChange: (value: ResponsibilitySelection) => void }) => {
    const customValueError = getCustomValueError(customValue, selection)
    if (customValueError) {
      errorNotification(customValueError)
      return
    }

    let selectionToUse = selection
    if (groupOnly && selection?.type === 'group') {
      selectionToUse = { ...selection, noClearOtherFields: true }
    }

    field.onChange(selectionToUse)
    setOpen(false)
    setSearchText('')

    if (!isEditing) {
      setInternalEditing(null)
    }

    if (!isEditing && !isCreate && handleUpdate) {
      const payload = buildResponsibilityInlineUpdate(fieldBaseName, selectionToUse, { allowPersonnel, stringFieldName })
      await handleUpdate(payload)
    }
  }

  const placeholderText = label ? `Select ${label.toLowerCase()}...` : 'Select owner...'

  const isSearching = personnelEnabled && getIsSearching(isFetchingPersonnel)
  const visiblePersonnel = isSearching ? [] : personnelOptions
  const normalizedSearchText = term.toLowerCase()

  const filteredUsers = useMemo(() => userOptions.filter((u) => u.label.toLowerCase().includes(normalizedSearchText)), [userOptions, normalizedSearchText])

  const filteredGroups = useMemo(() => groupOptions.filter((g) => g.label.toLowerCase().includes(normalizedSearchText)), [groupOptions, normalizedSearchText])

  const suggestionSections = useMemo(() => {
    const visible = (suggestions ?? []).filter(
      ({ selection }) => (selection.type !== 'user' || !groupOnly) && (selection.type !== 'group' || !userOnly) && (selection.displayName ?? '').toLowerCase().includes(normalizedSearchText),
    )
    return SUGGESTION_SECTIONS.map(({ heading, type }) => ({ heading, options: visible.filter(({ selection }) => selection.type === type) })).filter(({ options }) => options.length > 0)
  }, [suggestions, normalizedSearchText, groupOnly, userOnly])

  const hasExactMatch = useMemo(
    () => filteredUsers.some((u) => u.label.toLowerCase() === normalizedSearchText) || filteredGroups.some((g) => g.label.toLowerCase() === normalizedSearchText),
    [filteredUsers, filteredGroups, normalizedSearchText],
  )

  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => {
        const currentValue = field.value as ResponsibilitySelection
        const customValueLabel = getCustomValueLabel(customValue, term)

        return (
          <FormItem className={fieldItemLayoutClassName(layout)}>
            {(label || icon || tooltipContent) && (
              <div className="flex items-center gap-2 shrink-0">
                {icon}
                {label && <FormLabel className={cn(fieldLabelLayoutClassName(layout), labelClassName)}>{label}</FormLabel>}
                {tooltipContent && <SystemTooltip icon={<InfoIcon size={14} className="mx-1 mt-1" />} content={tooltipContent} />}
              </div>
            )}
            {isFieldEditing ? (
              <FormControl>
                <div ref={triggerRef} className="w-full">
                  <Popover open={open} onOpenChange={setOpen}>
                    <PopoverTrigger asChild>
                      <div className="flex w-full items-center gap-2 rounded-md border bg-input px-3 py-2 text-sm cursor-pointer h-10" {...activatable(() => setOpen(true))}>
                        {currentValue ? <ResponsibilitySelectionLabel selection={currentValue} /> : <span className="text-muted-foreground">{placeholderText}</span>}
                        <ChevronDown className="ml-auto h-4 w-4 shrink-0 opacity-50" />
                      </div>
                    </PopoverTrigger>
                    <PopoverContent
                      ref={popoverRef}
                      className={cn(
                        'p-0 bg-input! border w-(--radix-popover-trigger-width) min-w-(--radix-popover-trigger-width) max-h-(--radix-popover-content-available-height)',
                        !!suggestions?.length && 'min-w-[max(var(--radix-popover-trigger-width),18rem)]',
                      )}
                      side="bottom"
                      align="start"
                      sideOffset={4}
                    >
                      <Command shouldFilter={false}>
                        {groupOnly && <CommandInput placeholder="Search groups..." value={searchText} onValueChange={setSearchText} searching={isSearching} />}
                        {userOnly && <CommandInput placeholder="Search users..." value={searchText} onValueChange={setSearchText} searching={isSearching} />}
                        {!groupOnly && !userOnly && (
                          <CommandInput placeholder={getResponsibilitySearchPlaceholder(customValue, personnelEnabled)} value={searchText} onValueChange={setSearchText} searching={isSearching} />
                        )}
                        <CommandList className="max-h-[min(300px,var(--radix-popover-content-available-height,300px))]">
                          <CommandEmpty>{isSearching ? 'Searching...' : 'No results found.'}</CommandEmpty>
                          {currentValue && !groupOnly && !userOnly && (
                            <CommandGroup heading="Actions">
                              <CommandItem value="clear-selection" onSelect={() => handleSelect(null, field)}>
                                <X className="mr-2 h-4 w-4" />
                                <span>Clear selection</span>
                              </CommandItem>
                            </CommandGroup>
                          )}
                          {currentValue && (groupOnly || userOnly) && (
                            <CommandGroup heading="Actions">
                              <CommandItem value="clear-selection" onSelect={() => handleSelect({ type: groupOnly ? 'group' : 'user', value: '', displayName: '' }, field)}>
                                <X className="mr-2 h-4 w-4" />
                                <span>Clear selection</span>
                              </CommandItem>
                            </CommandGroup>
                          )}
                          {suggestionSections.map(({ heading, options }, index) => (
                            <CommandGroup
                              key={heading}
                              heading={
                                <>
                                  {index === 0 && (
                                    <span className="mb-1 flex items-center gap-1 text-primary">
                                      <Sparkles className="h-3 w-3" />
                                      {suggestionsHeading}
                                    </span>
                                  )}
                                  <span>{heading}</span>
                                </>
                              }
                            >
                              {options.map((option) => (
                                <SuggestionOptionItem
                                  key={`suggested-${option.selection.type}-${option.selection.value}`}
                                  option={option}
                                  isSelected={currentValue?.type === option.selection.type && currentValue.value === option.selection.value}
                                  onSelect={() => handleSelect(option.selection, field)}
                                />
                              ))}
                            </CommandGroup>
                          ))}
                          {suggestionSections.length > 0 && <CommandSeparator />}
                          {!groupOnly && filteredUsers.length > 0 && (
                            <CommandGroup heading="Users">
                              {filteredUsers.map((option) => (
                                <CommandItem
                                  key={`user-${option.value}`}
                                  value={`user-${option.label}`}
                                  onSelect={() => handleSelect({ type: 'user', value: option.value, displayName: option.label }, field)}
                                >
                                  <User className="mr-2 h-4 w-4" />
                                  <span className="truncate" title={option.label}>
                                    {option.label}
                                  </span>
                                  {currentValue?.type === 'user' && currentValue?.value === option.value && <Check className="ml-auto h-4 w-4" />}
                                </CommandItem>
                              ))}
                            </CommandGroup>
                          )}
                          {!userOnly && filteredGroups.length > 0 && (
                            <CommandGroup heading="Groups">
                              {filteredGroups.map((option) => (
                                <CommandItem
                                  key={`group-${option.value}`}
                                  value={`group-${option.label}`}
                                  onSelect={() => handleSelect({ type: 'group', value: option.value, displayName: option.label }, field)}
                                >
                                  <Users className="mr-2 h-4 w-4" />
                                  <span className="truncate" title={option.label}>
                                    {option.label}
                                  </span>
                                  {currentValue?.type === 'group' && currentValue?.value === option.value && <Check className="ml-auto h-4 w-4" />}
                                </CommandItem>
                              ))}
                            </CommandGroup>
                          )}
                          {personnelEnabled && visiblePersonnel.length > 0 && (
                            <CommandGroup heading="Personnel">
                              {visiblePersonnel.map((option) => (
                                <PersonnelOptionItem
                                  key={`personnel-${option.value}`}
                                  option={option}
                                  isSelected={currentValue?.type === 'personnel' && currentValue.value === option.value}
                                  onSelect={() => handleSelect({ type: 'personnel', value: option.value, displayName: option.label }, field)}
                                />
                              ))}
                            </CommandGroup>
                          )}
                          {!userOnly &&
                            !groupOnly &&
                            term &&
                            !isSearching &&
                            !hasExactMatch &&
                            !visiblePersonnel.some((person) => person.label.toLowerCase() === normalizedSearchText || person.email?.toLowerCase() === normalizedSearchText) && (
                              <CommandGroup heading="Custom">
                                <CommandItem value={`custom-${term}`} onSelect={() => handleSelect({ type: 'string', value: term, displayName: term }, field)}>
                                  <Type className="mr-2 h-4 w-4" />
                                  <span className="truncate" title={customValueLabel}>
                                    {customValueLabel}
                                  </span>
                                </CommandItem>
                              </CommandGroup>
                            )}
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>
                </div>
              </FormControl>
            ) : (
              <InlineEditDisplay
                className={cn(
                  'flex min-w-0 items-center gap-2 rounded-md px-1 py-2 text-sm cursor-pointer hover:bg-accent w-full',
                  layout === 'horizontal' && 'justify-end narrow-rail:justify-start',
                  fieldDisplayLayoutClassName(layout),
                )}
                onActivate={isEditAllowed ? handleClick : undefined}
              >
                {currentValue ? <ResponsibilitySelectionLabel selection={currentValue} /> : <span className="text-muted-foreground italic">Not set</span>}
              </InlineEditDisplay>
            )}
          </FormItem>
        )
      }}
    />
  )
}
