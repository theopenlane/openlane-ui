'use client'

import React, { useId, useState } from 'react'
import { Input, type InputProps } from '@theopenlane/ui/input'
import { Popover, PopoverAnchor, PopoverContent } from '@theopenlane/ui/popover'
import { cn } from '@theopenlane/ui/lib/utils'
import { normalizeFieldName } from '@/utils/strings'

interface SuggestInputProps extends Omit<InputProps, 'value' | 'onChange' | 'role'> {
  value: string
  onValueChange: (value: string) => void
  suggestions: string[]
  suggestionsLabel: string
  ref?: React.Ref<HTMLInputElement>
}

const NO_ACTIVE_OPTION = -1

const scrollIntoNearestView = (node: HTMLElement | null) => node?.scrollIntoView({ block: 'nearest' })

const matchesTerm = (suggestion: string, term: string) => {
  const normalizedTerm = normalizeFieldName(term)
  return suggestion.toLowerCase().includes(term.toLowerCase()) || (!!normalizedTerm && normalizeFieldName(suggestion).includes(normalizedTerm))
}

export const SuggestInput: React.FC<SuggestInputProps> = ({ value, onValueChange, suggestions, suggestionsLabel, onFocus, onBlur, onClick, onKeyDown, ...inputProps }) => {
  const [open, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(NO_ACTIVE_OPTION)
  const listId = useId()

  const matches = suggestions.filter((suggestion) => matchesTerm(suggestion, value.trim()))
  const isListVisible = open && matches.length > 0
  const activeSuggestion = isListVisible ? matches[activeIndex] : undefined
  const optionId = (index: number) => `${listId}-${index}`

  const setListOpen = (next: boolean) => {
    setOpen(next)
    setActiveIndex(NO_ACTIVE_OPTION)
  }

  const pick = (suggestion: string) => {
    onValueChange(suggestion)
    setListOpen(false)
  }

  const moveActive = (key: 'ArrowDown' | 'ArrowUp') => {
    const last = matches.length - 1
    const current = activeSuggestion === undefined ? NO_ACTIVE_OPTION : activeIndex
    setOpen(true)
    if (key === 'ArrowDown') setActiveIndex(current >= last ? 0 : current + 1)
    else setActiveIndex(current <= 0 ? last : current - 1)
  }

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    onKeyDown?.(event)
    if (event.defaultPrevented || event.nativeEvent.isComposing) return

    if ((event.key === 'ArrowDown' || event.key === 'ArrowUp') && matches.length > 0) {
      event.preventDefault()
      moveActive(event.key)
      return
    }

    if (event.key === 'Enter' && isListVisible) {
      event.preventDefault()
      if (activeSuggestion === undefined) setListOpen(false)
      else pick(activeSuggestion)
    }
  }

  return (
    <Popover open={isListVisible} onOpenChange={setListOpen}>
      <PopoverAnchor>
        <Input
          {...inputProps}
          value={value}
          role="combobox"
          autoComplete="off"
          aria-autocomplete="list"
          aria-haspopup="listbox"
          aria-expanded={isListVisible}
          aria-controls={listId}
          aria-activedescendant={activeSuggestion === undefined ? undefined : optionId(activeIndex)}
          onChange={(event) => {
            onValueChange(event.target.value)
            setListOpen(true)
          }}
          onFocus={(event) => {
            onFocus?.(event)
            setListOpen(true)
          }}
          onClick={(event) => {
            onClick?.(event)
            setOpen(true)
          }}
          onBlur={(event) => {
            onBlur?.(event)
            setListOpen(false)
          }}
          onKeyDown={handleKeyDown}
        />
      </PopoverAnchor>
      <PopoverContent
        id={listId}
        role="listbox"
        aria-label={suggestionsLabel}
        align="start"
        className="max-h-[min(15rem,var(--radix-popover-content-available-height))] w-(--radix-popover-trigger-width) min-w-56 p-1 data-[state=closed]:animate-none"
        onOpenAutoFocus={(event) => event.preventDefault()}
        onCloseAutoFocus={(event) => event.preventDefault()}
        onInteractOutside={(event) => event.preventDefault()}
        onMouseDown={(event) => event.preventDefault()}
        onMouseLeave={() => setActiveIndex(NO_ACTIVE_OPTION)}
      >
        {matches.map((suggestion, index) => {
          const isActive = index === activeIndex
          return (
            <div
              key={suggestion}
              id={optionId(index)}
              ref={isActive ? scrollIntoNearestView : undefined}
              role="option"
              aria-selected={isActive}
              tabIndex={-1}
              className={cn('cursor-pointer rounded-xs px-2 py-1.5 text-sm wrap-anywhere', isActive && 'bg-popover-accent')}
              onMouseDown={(event) => {
                if (event.button === 0) pick(suggestion)
              }}
              onMouseMove={() => setActiveIndex(index)}
            >
              {suggestion}
            </div>
          )
        })}
      </PopoverContent>
    </Popover>
  )
}
