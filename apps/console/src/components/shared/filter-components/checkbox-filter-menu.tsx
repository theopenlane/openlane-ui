'use client'

import React from 'react'
import { ListFilter } from 'lucide-react'
import { Badge } from '@theopenlane/ui/badge'
import { Button } from '@theopenlane/ui/button'
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuLabel, DropdownMenuTrigger } from '@theopenlane/ui/dropdown-menu'

export type TFilterGroup<TValue extends string> = { label: string; options: readonly { value: TValue; label: string }[] }

type TFilterToggle = { label: string; optionLabel: string; checked: boolean; disabled?: boolean; onCheckedChange: (checked: boolean) => void }

type TCheckboxFilterMenuProps<TValue extends string> = {
  groups: readonly TFilterGroup<TValue>[]
  selected: readonly TValue[]
  onChange: (selected: TValue[]) => void
  toggle?: TFilterToggle
}

export const CheckboxFilterMenu = <TValue extends string>({ groups, selected, onChange, toggle }: TCheckboxFilterMenuProps<TValue>) => {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button type="button" variant="secondary" icon={<ListFilter size={16} />} iconPosition="left">
          Filter
          {selected.length > 0 && <Badge variant="secondary">{selected.length}</Badge>}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52 max-h-(--radix-dropdown-menu-content-available-height) overflow-y-auto">
        {groups.map((group) => (
          <React.Fragment key={group.label}>
            <DropdownMenuLabel>{group.label}</DropdownMenuLabel>
            {group.options.map((option) => (
              <DropdownMenuCheckboxItem
                key={option.value}
                checked={selected.includes(option.value)}
                onSelect={(event) => event.preventDefault()}
                onCheckedChange={(checked) => onChange(checked ? [...selected, option.value] : selected.filter((value) => value !== option.value))}
              >
                {option.label}
              </DropdownMenuCheckboxItem>
            ))}
          </React.Fragment>
        ))}
        {toggle && (
          <>
            <DropdownMenuLabel>{toggle.label}</DropdownMenuLabel>
            <DropdownMenuCheckboxItem checked={toggle.checked} disabled={toggle.disabled} onSelect={(event) => event.preventDefault()} onCheckedChange={toggle.onCheckedChange}>
              {toggle.optionLabel}
            </DropdownMenuCheckboxItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
