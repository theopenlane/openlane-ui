'use client'

import React from 'react'
import { Sparkles } from 'lucide-react'
import { Button } from '@theopenlane/ui/button'
import { ResponsibilityPicker } from '@/components/shared/crud-base/form-fields/responsibility-picker'
import { suggestionLabel } from '@/components/shared/crud-base/form-fields/responsibility-suggestion-option-item'
import { type TBulkResponsibilityPickerProps } from '@/components/shared/crud-base/dialog/bulk-edit'
import { useBulkResponsibilitySuggestions } from '../responsibility-suggestions/use-bulk-responsibility-suggestions'
import { type TResponsibilityRole } from '../responsibility-suggestions/rank-responsibility-suggestions'

type TControlImplementationBulkResponsibilityPickerProps = TBulkResponsibilityPickerProps & {
  responsibility: TResponsibilityRole
}

export const ControlImplementationBulkResponsibilityPicker: React.FC<TControlImplementationBulkResponsibilityPickerProps> = ({ responsibility, selectedIds, allowPersonnel, value, onChange }) => {
  const { suggestions, isLoading } = useBulkResponsibilitySuggestions({ controlImplementationIds: selectedIds, role: responsibility })
  const topSuggestion = isLoading ? undefined : suggestions[0]

  return (
    <div className="flex flex-col items-start gap-1">
      <ResponsibilityPicker
        allowPersonnel={allowPersonnel}
        value={value}
        onChange={onChange}
        suggestions={suggestions}
        suggestionsHeading="Suggested from linked controls"
        placeholder={`Select ${responsibility}...`}
      />
      {value === undefined && topSuggestion && (
        <Button type="button" variant="link" className="max-w-60 font-normal" icon={<Sparkles />} iconPosition="left" onClick={() => onChange(topSuggestion.selection)}>
          <span className="truncate">Use suggested: {suggestionLabel(topSuggestion)}</span>
        </Button>
      )}
    </div>
  )
}
