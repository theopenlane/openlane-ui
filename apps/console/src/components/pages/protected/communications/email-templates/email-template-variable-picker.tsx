'use client'

import React, { useMemo, useState } from 'react'
import { Braces } from 'lucide-react'
import { Button } from '@theopenlane/ui/button'
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@theopenlane/ui/command'
import { Popover, PopoverContent, PopoverTrigger } from '@theopenlane/ui/popover'
import { cn } from '@theopenlane/ui/lib/utils'
import { matchesSubstring } from '@/utils/strings'
import { groupVariables, variableLabel, variableToken, type TEmailTemplateVariable } from './email-template-variables'

interface EmailTemplateVariablePickerProps {
  id: string
  fieldLabelId: string
  variables: TEmailTemplateVariable[]
  onSelect: (token: string) => void
  onCloseAutoFocus: (event: Event) => void
  className?: string
}

export const EmailTemplateVariablePicker: React.FC<EmailTemplateVariablePickerProps> = ({ id, fieldLabelId, variables, onSelect, onCloseAutoFocus, className }) => {
  const [open, setOpen] = useState(false)
  const groups = useMemo(() => groupVariables(variables), [variables])

  const handleSelect = (name: string) => {
    onSelect(variableToken(name))
    setOpen(false)
  }

  return (
    <Popover modal open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          id={id}
          variant="icon"
          size="icon-xs"
          icon={<Braces />}
          aria-label="Insert variable"
          aria-labelledby={`${id} ${fieldLabelId}`}
          className={cn('absolute right-1.5 z-10 text-muted-foreground hover:text-foreground data-[state=open]:text-foreground', className)}
        />
      </PopoverTrigger>
      <PopoverContent align="end" className="w-96 max-w-[calc(100vw-2rem)] p-0" onCloseAutoFocus={onCloseAutoFocus}>
        <Command filter={matchesSubstring}>
          <CommandInput placeholder="Search variables" />
          <CommandList>
            <CommandEmpty>No variables found.</CommandEmpty>
            {groups.map((group) => (
              <CommandGroup key={group.label} heading={group.label}>
                {group.variables.map(({ name, description }) => (
                  <CommandItem key={name} value={name} keywords={[variableLabel(name), variableToken(name), description ?? '']} onSelect={() => handleSelect(name)} className="justify-between gap-3">
                    <span className="flex min-w-0 flex-col">
                      <span>{variableLabel(name)}</span>
                      {description && <span className="text-xs text-muted-foreground">{description}</span>}
                    </span>
                    <code className="shrink-0 font-mono text-xs text-muted-foreground">{variableToken(name)}</code>
                  </CommandItem>
                ))}
              </CommandGroup>
            ))}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
