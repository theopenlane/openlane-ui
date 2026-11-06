'use client'

import { activatable } from '@theopenlane/ui/lib/a11y'
import { useMemo, useState } from 'react'
import { User, Users, Type, Check, X } from 'lucide-react'
import { Popover, PopoverContent, PopoverTrigger } from '@theopenlane/ui/popover'
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@theopenlane/ui/command'
import { useUserSelect } from '@/lib/graphql-hooks/member'
import { usePersonnelSelect } from '@/lib/graphql-hooks/identity-holder'
import { useGroupSelect } from '@/lib/graphql-hooks/group'
import { useNotification } from '@/hooks/useNotification'
import { useAsyncCommandSearch } from '@theopenlane/ui/use-async-command-search'
import { type ResponsibilitySelection, type TResponsibilitySuggestionOption, getCustomValueError, getCustomValueLabel, getResponsibilitySearchPlaceholder } from './responsibility-field-utils'
import { PersonnelOptionItem } from './personnel-option-item'
import { ResponsibilitySelectionLabel } from './responsibility-type-icon'
import { ResponsibilitySuggestionOptionItem, suggestionLabel } from './responsibility-suggestion-option-item'
import { cn } from '@theopenlane/ui/lib/utils'

interface ResponsibilityPickerProps {
  allowPersonnel?: boolean
  value: ResponsibilitySelection
  onChange: (selection: ResponsibilitySelection) => void
  placeholder?: string
  triggerClassName?: string
  disabled?: boolean
  suggestions?: TResponsibilitySuggestionOption[]
  suggestionsHeading?: string
}

const EMPTY_SUGGESTIONS: TResponsibilitySuggestionOption[] = []

export const ResponsibilityPicker: React.FC<ResponsibilityPickerProps> = ({
  allowPersonnel = true,
  value,
  onChange,
  placeholder = 'Select owner...',
  triggerClassName,
  disabled = false,
  suggestions = EMPTY_SUGGESTIONS,
  suggestionsHeading = 'Suggested',
}) => {
  const [open, setOpen] = useState(false)
  const { searchText, setSearchText, term, debouncedTerm, getIsSearching } = useAsyncCommandSearch()

  const { userOptions } = useUserSelect({ enabled: open })
  const { groupOptions } = useGroupSelect({ enabled: open })
  const { personnelOptions, isFetching: isFetchingPersonnel } = usePersonnelSelect({
    searchText: debouncedTerm,
    enabled: open && allowPersonnel,
  })
  const { errorNotification } = useNotification()

  const isSearching = allowPersonnel && getIsSearching(isFetchingPersonnel)
  const visiblePersonnel = isSearching ? [] : personnelOptions
  const normalizedSearchText = term.toLowerCase()

  const filteredSuggestions = useMemo(() => suggestions.filter((option) => suggestionLabel(option).toLowerCase().includes(normalizedSearchText)), [suggestions, normalizedSearchText])

  const filteredUsers = useMemo(() => userOptions.filter((u) => u.label.toLowerCase().includes(normalizedSearchText)), [userOptions, normalizedSearchText])

  const filteredGroups = useMemo(() => groupOptions.filter((g) => g.label.toLowerCase().includes(normalizedSearchText)), [groupOptions, normalizedSearchText])

  const hasExactMatch = useMemo(
    () =>
      filteredSuggestions.some((option) => suggestionLabel(option).toLowerCase() === normalizedSearchText) ||
      filteredUsers.some((u) => u.label.toLowerCase() === normalizedSearchText) ||
      filteredGroups.some((g) => g.label.toLowerCase() === normalizedSearchText),
    [filteredSuggestions, filteredUsers, filteredGroups, normalizedSearchText],
  )

  const customValueLabel = getCustomValueLabel('email', term)

  const handleSelect = (selection: ResponsibilitySelection) => {
    const customValueError = getCustomValueError('email', selection)
    if (customValueError) {
      errorNotification(customValueError)
      return
    }

    onChange(selection)
    setOpen(false)
    setSearchText('')
  }

  return (
    <Popover open={open && !disabled} onOpenChange={(next) => !disabled && setOpen(next)}>
      <PopoverTrigger asChild>
        <div
          aria-disabled={disabled || undefined}
          className={cn('flex w-60 items-center gap-2 rounded-md border bg-input px-3 py-2 text-sm h-10', disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer', triggerClassName)}
          {...activatable(disabled ? undefined : () => setOpen(true))}
        >
          {value ? <ResponsibilitySelectionLabel selection={value} /> : <span className="text-muted-foreground truncate">{placeholder}</span>}
        </div>
      </PopoverTrigger>
      <PopoverContent
        className="p-0 bg-input! border w-(--radix-popover-trigger-width) min-w-(--radix-popover-trigger-width) max-h-(--radix-popover-content-available-height)"
        side="bottom"
        align="start"
        sideOffset={4}
      >
        <Command shouldFilter={false}>
          <CommandInput placeholder={getResponsibilitySearchPlaceholder('email', allowPersonnel)} value={searchText} onValueChange={setSearchText} searching={isSearching} />
          <CommandList className="max-h-[min(300px,var(--radix-popover-content-available-height,300px))]">
            <CommandEmpty>{isSearching ? 'Searching...' : 'No results found.'}</CommandEmpty>
            {value && (
              <CommandGroup heading="Actions">
                <CommandItem value="clear-selection" onSelect={() => handleSelect(null)}>
                  <X className="mr-2 h-4 w-4" />
                  <span>Clear selection</span>
                </CommandItem>
              </CommandGroup>
            )}
            {filteredSuggestions.length > 0 && (
              <CommandGroup heading={suggestionsHeading}>
                {filteredSuggestions.map((option) => (
                  <ResponsibilitySuggestionOptionItem
                    key={`suggested-${option.selection.type}-${option.selection.value}`}
                    option={option}
                    isSelected={value?.type === option.selection.type && value.value === option.selection.value}
                    onSelect={() => handleSelect(option.selection)}
                  />
                ))}
              </CommandGroup>
            )}
            {filteredUsers.length > 0 && (
              <CommandGroup heading="Users">
                {filteredUsers.map((option) => (
                  <CommandItem key={`user-${option.value}`} value={`user-${option.label}`} onSelect={() => handleSelect({ type: 'user', value: option.value, displayName: option.label })}>
                    <User className="mr-2 h-4 w-4" />
                    <span className="truncate" title={option.label}>
                      {option.label}
                    </span>
                    {value?.type === 'user' && value?.value === option.value && <Check className="ml-auto h-4 w-4" />}
                  </CommandItem>
                ))}
              </CommandGroup>
            )}
            {filteredGroups.length > 0 && (
              <CommandGroup heading="Groups">
                {filteredGroups.map((option) => (
                  <CommandItem key={`group-${option.value}`} value={`group-${option.label}`} onSelect={() => handleSelect({ type: 'group', value: option.value, displayName: option.label })}>
                    <Users className="mr-2 h-4 w-4" />
                    <span className="truncate" title={option.label}>
                      {option.label}
                    </span>
                    {value?.type === 'group' && value?.value === option.value && <Check className="ml-auto h-4 w-4" />}
                  </CommandItem>
                ))}
              </CommandGroup>
            )}
            {allowPersonnel && visiblePersonnel.length > 0 && (
              <CommandGroup heading="Personnel">
                {visiblePersonnel.map((option) => (
                  <PersonnelOptionItem
                    key={`personnel-${option.value}`}
                    option={option}
                    isSelected={value?.type === 'personnel' && value.value === option.value}
                    onSelect={() => handleSelect({ type: 'personnel', value: option.value, displayName: option.label })}
                  />
                ))}
              </CommandGroup>
            )}
            {term &&
              !isSearching &&
              !hasExactMatch &&
              !visiblePersonnel.some((person) => person.label.toLowerCase() === normalizedSearchText || person.email?.toLowerCase() === normalizedSearchText) && (
                <CommandGroup heading="Custom">
                  <CommandItem value={`custom-${term}`} onSelect={() => handleSelect({ type: 'string', value: term, displayName: term })}>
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
  )
}
