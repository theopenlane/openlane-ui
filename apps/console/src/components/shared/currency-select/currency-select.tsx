'use client'

import React, { useState } from 'react'
import { Check, ChevronDown } from 'lucide-react'
import { Button } from '@theopenlane/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@theopenlane/ui/popover'
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@theopenlane/ui/command'
import { cn } from '@theopenlane/ui/lib/utils'
import { findCurrency, getCurrencyOptions, INVALID_CURRENCY_SYMBOL, invalidCurrencyMessage } from '@/utils/currency'

interface CurrencySelectProps {
  value: string | null | undefined
  onChange: (code: string) => void
  className?: string
}

export const CurrencySelect: React.FC<CurrencySelectProps> = ({ value, onChange, className }) => {
  const [open, setOpen] = useState(false)
  const currency = findCurrency(value)

  const symbol = currency?.symbol ?? INVALID_CURRENCY_SYMBOL
  const description = currency ? `${currency.name} (${currency.code})` : invalidCurrencyMessage(value)
  const symbolClassName = cn(!currency && 'text-warning-text')

  return (
    <Popover modal open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild onMouseDown={(event) => event.preventDefault()}>
        <Button type="button" variant="outline" className={cn('h-8 gap-1 px-2', className)} icon={<ChevronDown />} descriptiveTooltipText={currency ? `Currency: ${description}` : description}>
          <span className={symbolClassName}>{symbol}</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-72 border bg-input! p-0" side="bottom" align="start" sideOffset={4}>
        <Command>
          <CommandInput placeholder="Search currencies..." />
          <CommandList>
            <CommandEmpty>No currency found.</CommandEmpty>
            <CommandGroup>
              {getCurrencyOptions().map((option) => (
                <CommandItem
                  key={option.code}
                  value={`${option.code} ${option.name}`}
                  keywords={[option.symbol]}
                  onSelect={() => {
                    setOpen(false)
                    if (option.code !== value) {
                      onChange(option.code)
                    }
                  }}
                >
                  <span className="w-10 shrink-0 truncate text-muted-foreground">{option.symbol}</span>
                  <span className="min-w-0 flex-1 truncate">{option.name}</span>
                  {option.symbol !== option.code && <span className="shrink-0 text-xs text-muted-foreground">{option.code}</span>}
                  {option.code === currency?.code && <Check size={16} className="shrink-0" />}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
