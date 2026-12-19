'use client'

import React, { useId, useState } from 'react'
import { Input } from '@theopenlane/ui/input'
import { RadioGroup, RadioGroupItem } from '@theopenlane/ui/radio-group'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@theopenlane/ui/select'
import { cn } from '@theopenlane/ui/lib/utils'
import { SearchIcon } from 'lucide-react'
import { Callout } from '@/components/shared/callout/callout'
import { SkeletonRows } from '@/components/shared/skeleton/skeleton-rows'
import { buildCustomStandardFilterWhere, CUSTOM_STANDARD_FILTER_OPTION } from '@/components/shared/table-filter/custom-standard-filter'
import { organizationStandardsWhere } from '@/constants/standards'
import { useAsyncCommandSearch } from '@theopenlane/ui/use-async-command-search'
import { useFetchNextPageOnVisible } from '@/hooks/useFetchNextPageOnVisible'
import { useOrganization } from '@/hooks/useOrganization'
import { getNodes } from '@/lib/graphql-hooks/connection'
import { useStandardsSelect } from '@/lib/graphql-hooks/standard'
import { useLinkableControls, type TPublicRepresentationControl } from '@/lib/graphql-hooks/trust-center-control'
import ControlMappings from './control-mappings'
import { getSourceMappings, hasPublicText, sourceLabel } from './trust-center-control-rows'

const ALL_FRAMEWORKS = 'all'

type TSourceControlPickerProps = {
  value: TPublicRepresentationControl | null
  onChange: (control: TPublicRepresentationControl) => void
  excludedIds: string[]
}

const SourceControlPicker: React.FC<TSourceControlPickerProps> = ({ value, onChange, excludedIds }) => {
  const baseId = useId()
  const [framework, setFramework] = useState(ALL_FRAMEWORKS)
  const { searchText, setSearchText, debouncedTerm } = useAsyncCommandSearch()
  const { currentOrgId } = useOrganization()
  const { standardOptions } = useStandardsSelect({ where: organizationStandardsWhere(currentOrgId), enabled: !!currentOrgId })

  const query = useLinkableControls({
    search: debouncedTerm,
    frameworkWhere: framework === ALL_FRAMEWORKS ? undefined : framework === CUSTOM_STANDARD_FILTER_OPTION.value ? buildCustomStandardFilterWhere([framework]) : { standardIDIn: [framework] },
    excludedIds,
  })
  const setSentinel = useFetchNextPageOnVisible(query)
  const controls = query.data?.pages.flatMap(getNodes) ?? []

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="flex-1">
          <Input
            value={searchText}
            onChange={(event) => setSearchText(event.target.value)}
            onKeyDown={(event) => event.key === 'Enter' && event.preventDefault()}
            placeholder="Search your controls..."
            aria-label="Search your controls"
            icon={<SearchIcon size={16} />}
            iconPosition="left"
          />
        </div>
        <Select value={framework} onValueChange={setFramework}>
          <SelectTrigger className="sm:w-48" aria-label="Framework">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {[{ value: ALL_FRAMEWORKS, label: 'All frameworks' }, CUSTOM_STANDARD_FILTER_OPTION, ...standardOptions].map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="max-h-72 overflow-y-auto">
        {query.isPending && (
          <div className="flex flex-col gap-2">
            <SkeletonRows count={4} height={64} />
          </div>
        )}
        {query.isError && <p className="py-8 text-center text-sm text-muted-foreground">Could not load your controls. Please try again.</p>}
        {query.isSuccess && controls.length === 0 && <p className="py-8 text-center text-sm text-muted-foreground">No controls found.</p>}
        <RadioGroup
          value={value?.id ?? ''}
          onValueChange={(id) => {
            const control = controls.find((candidate) => candidate.id === id)
            if (control) onChange(control)
          }}
          className="gap-2"
          aria-label="Control to link"
        >
          {controls.map((control) => (
            <label
              key={control.id}
              htmlFor={`${baseId}-${control.id}`}
              className={cn('flex cursor-pointer items-start gap-3 rounded-lg border border-border bg-card p-3', value?.id === control.id && 'border-primary')}
            >
              <RadioGroupItem id={`${baseId}-${control.id}`} value={control.id} className="mt-0.5" />
              <span className="min-w-0">
                <span className="block text-sm font-medium">{sourceLabel(control)}</span>
                <ControlMappings mappings={getSourceMappings(control)} canOpenControls={false} />
              </span>
            </label>
          ))}
        </RadioGroup>
        <div ref={setSentinel} />
      </div>

      {value && !controls.some(({ id }) => id === value.id) && <p className="text-sm text-muted-foreground">Selected: {sourceLabel(value)}</p>}

      {hasPublicText(value) && (
        <Callout variant="warning" compact>
          {value.refCode} already has a public representation. Linking replaces it with this text.
        </Callout>
      )}
    </div>
  )
}

export default SourceControlPicker
