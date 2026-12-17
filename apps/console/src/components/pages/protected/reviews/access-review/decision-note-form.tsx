'use client'

import React, { useId } from 'react'
import { Button } from '@theopenlane/ui/button'
import { Textarea } from '@theopenlane/ui/textarea'
import { CancelButton } from '@/components/shared/cancel-button.tsx/cancel-button'
import { SaveButton } from '@/components/shared/save-button/save-button'
import { type TAccessDecision } from './access-review-decisions'

const CHANGE_SUGGESTIONS = ['Reduce to read-only', 'Remove admin role', 'Remove from a group', 'Require MFA']

type TDecisionNoteFormProps = {
  subject: string
  decision: TAccessDecision
  notes: string
  onNotesChange: (notes: string) => void
  onSave: () => void
  onCancel: () => void
}

export const DecisionNoteForm: React.FC<TDecisionNoteFormProps> = ({ subject, decision, notes, onNotesChange, onSave, onCancel }) => {
  const fieldId = useId()
  const isChange = decision === 'CHANGE'

  const addSuggestion = (suggestion: string) => {
    const trimmed = notes.trim()
    if (trimmed.toLowerCase().includes(suggestion.toLowerCase())) return
    onNotesChange(trimmed ? `${trimmed}, ${suggestion.charAt(0).toLowerCase()}${suggestion.slice(1)}` : suggestion)
  }

  return (
    <div className="flex max-w-2xl flex-col gap-3 p-4 whitespace-normal">
      <label htmlFor={fieldId} className="font-medium">
        {isChange ? `What should change for ${subject}?` : `Notes for ${subject}`}
      </label>
      {isChange && (
        <div className="flex flex-wrap gap-2">
          {CHANGE_SUGGESTIONS.map((suggestion) => (
            <Button key={suggestion} type="button" variant="outline" className="h-7 px-2.5 text-xs" onClick={() => addSuggestion(suggestion)}>
              {suggestion}
            </Button>
          ))}
        </div>
      )}
      <Textarea
        id={fieldId}
        value={notes}
        autoFocus
        onChange={(event) => onNotesChange(event.target.value)}
        placeholder={isChange ? 'e.g. Move from the admins team to platform' : 'e.g. Owned by the platform team'}
      />
      <div className="flex justify-end gap-2">
        <CancelButton onClick={onCancel} />
        <SaveButton type="button" disabled={isChange && !notes.trim()} onClick={onSave} />
      </div>
    </div>
  )
}
