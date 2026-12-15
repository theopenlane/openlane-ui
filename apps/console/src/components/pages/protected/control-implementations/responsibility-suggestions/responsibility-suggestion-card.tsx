'use client'

import React from 'react'
import { Check, ChevronDown } from 'lucide-react'
import { Button } from '@theopenlane/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from '@theopenlane/ui/dropdown-menu'
import { SystemTooltip } from '@theopenlane/ui/system-tooltip'
import { Callout } from '@/components/shared/callout/callout'
import { DismissButton } from '@/components/shared/docs-help/suggestion-card'
import { type ResponsibilityChoice } from '@/components/shared/crud-base/form-fields/responsibility-field-utils'
import { ResponsibilitySelectionLabel } from '@/components/shared/crud-base/form-fields/responsibility-type-icon'
import { type TResponsibilitySuggestion } from './rank-responsibility-suggestions'

type TResponsibilitySuggestionCardProps = {
  label: string
  suggestions: TResponsibilitySuggestion[]
  disabled: boolean
  onAccept: (selection: ResponsibilityChoice) => void
  onDismiss: () => void
}

export const ResponsibilitySuggestionCard: React.FC<TResponsibilitySuggestionCardProps> = ({ label, suggestions, disabled, onAccept, onDismiss }) => {
  const [primary, ...alternatives] = suggestions
  if (!primary) return null

  const fieldName = label.toLowerCase()
  const name = primary.selection.displayName ?? primary.selection.value

  return (
    <Callout
      variant="recommendation"
      compact
      title={<span className="text-xs uppercase tracking-wide text-muted-foreground">Suggested {fieldName}</span>}
      contentClassName="min-w-0"
      action={
        <>
          <div className="flex items-center">
            <Button
              type="button"
              size="xs"
              className={alternatives.length > 0 ? 'rounded-r-none' : undefined}
              icon={<Check />}
              iconPosition="left"
              disabled={disabled}
              onClick={() => onAccept(primary.selection)}
              aria-label={`Set ${name} as ${fieldName}`}
            >
              Set
            </Button>
            {alternatives.length > 0 && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    type="button"
                    size="xs"
                    className="rounded-l-none border-l border-l-primary-foreground/30 px-1"
                    icon={<ChevronDown />}
                    disabled={disabled}
                    aria-label={`Other suggested ${fieldName}s`}
                  />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="max-w-72">
                  <DropdownMenuLabel className="text-xs text-muted-foreground">Other suggestions</DropdownMenuLabel>
                  {alternatives.map((suggestion) => (
                    <DropdownMenuItem key={`${suggestion.selection.type}-${suggestion.selection.value}`} className="gap-2" onSelect={() => onAccept(suggestion.selection)}>
                      <ResponsibilitySelectionLabel selection={suggestion.selection} />
                      <span className="ml-auto shrink-0 pl-2 text-xs text-muted-foreground">{suggestion.hint}</span>
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>
          <DismissButton onClick={onDismiss} label={`Dismiss suggested ${fieldName}`} tooltip={`Dismiss suggested ${fieldName}`} />
        </>
      }
    >
      <div className="flex min-w-0 items-center gap-2">
        <ResponsibilitySelectionLabel selection={primary.selection} />
      </div>
      <SystemTooltip
        portal
        content={primary.reason}
        icon={<span className="w-fit cursor-help text-xs text-muted-foreground underline decoration-dotted underline-offset-2">From {primary.summary}</span>}
      />
    </Callout>
  )
}
