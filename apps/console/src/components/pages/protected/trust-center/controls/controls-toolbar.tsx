'use client'

import React from 'react'
import { Button } from '@theopenlane/ui/button'
import { Input } from '@theopenlane/ui/input'
import { Tabs, TabsList, TabsTrigger } from '@theopenlane/ui/tabs'
import { ChevronsDownUp, ChevronsUpDown, SearchIcon } from 'lucide-react'
import { isOneOf } from '@/utils/type-guards'
import { type TControlsFilter } from './trust-center-control-tabs'

type TControlsToolbarProps = {
  search: string
  onSearchChange: (search: string) => void
  filter: TControlsFilter
  filterOptions: { value: TControlsFilter; label: string; count: number }[]
  onFilterChange: (filter: TControlsFilter) => void
  areAllOpen: boolean
  onToggleAllSections: () => void
}

const ControlsToolbar: React.FC<TControlsToolbarProps> = ({ search, onSearchChange, filter, filterOptions, onFilterChange, areAllOpen, onToggleAllSections }) => {
  const isFilter = isOneOf(filterOptions.map(({ value }) => value))
  const ToggleIcon = areAllOpen ? ChevronsDownUp : ChevronsUpDown

  return (
    <div className="mb-4 flex flex-wrap items-center gap-4">
      <Input
        value={search}
        name="controlSearch"
        placeholder="Search controls..."
        aria-label="Search controls"
        onChange={(event) => onSearchChange(event.target.value)}
        icon={<SearchIcon size={16} />}
        iconPosition="left"
        variant="searchTable"
      />
      {filterOptions.length > 0 && (
        <Tabs panelless value={filter} onValueChange={(value) => isFilter(value) && onFilterChange(value)} className="max-w-full shrink-0 overflow-x-auto">
          <TabsList className="flex-nowrap">
            {filterOptions.map(({ value, label, count }) => (
              <TabsTrigger key={value} value={value}>
                {label} ({count})
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      )}
      <div className="ml-auto flex items-center gap-2.5">
        <span className="text-sm">Domains</span>
        <Button
          type="button"
          variant="secondary"
          size="icon-sm"
          icon={<ToggleIcon size={16} />}
          onClick={onToggleAllSections}
          aria-label={areAllOpen ? 'Collapse all domains' : 'Expand all domains'}
        />
      </div>
    </div>
  )
}

export default ControlsToolbar
