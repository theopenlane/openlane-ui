'use client'

import { Check } from 'lucide-react'
import { CommandItem } from '@theopenlane/ui/command'
import { type TResponsibilitySuggestionOption } from './responsibility-field-utils'
import { ResponsibilityTypeIcon } from './responsibility-type-icon'

export const suggestionLabel = ({ selection }: TResponsibilitySuggestionOption) => selection.displayName || selection.value

export const ResponsibilitySuggestionOptionItem = ({ option, isSelected, onSelect }: { option: TResponsibilitySuggestionOption; isSelected: boolean; onSelect: () => void }) => (
  <CommandItem value={`suggested-${option.selection.type}-${option.selection.value}`} onSelect={onSelect}>
    <ResponsibilityTypeIcon type={option.selection.type} className="mr-2 h-4 w-4 text-current" />
    <span className="truncate" title={suggestionLabel(option)}>
      {suggestionLabel(option)}
    </span>
    <span className="ml-auto shrink-0 pl-2 text-xs text-muted-foreground">{option.hint}</span>
    {isSelected && <Check className="h-4 w-4 shrink-0" />}
  </CommandItem>
)
