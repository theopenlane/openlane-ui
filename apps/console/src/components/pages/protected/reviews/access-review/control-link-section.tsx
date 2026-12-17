'use client'

import React, { useId, useState } from 'react'
import { SlidersHorizontal } from 'lucide-react'
import { Button } from '@theopenlane/ui/button'
import { Card } from '@theopenlane/ui/cardpanel'
import { Checkbox } from '@theopenlane/ui/checkbox'
import { ObjectTypes } from '@repo/codegen/src/type-names'
import ControlChip from '@/components/pages/protected/controls/map-controls/shared/control-chip'
import StandardChip from '@/components/pages/protected/standards/shared/standard-chip'
import { ControlHoverCard } from '@/components/shared/control-tooltip/control-tooltip'
import { Link } from '@/components/shared/link/link'
import { SearchableItemSelect } from '@/components/shared/searchable-item-select/searchable-item-select'
import Skeleton from '@/components/shared/skeleton/skeleton'
import { type TSuggestedControl } from '@/lib/query-hooks/use-suggest-controls'
import { controlOrSubcontrolHref } from '@/utils/getHrefForObjectType'
import { useAsyncCommandSearch } from '@/hooks/useAsyncCommandSearch'
import { type MapControl } from '@/types'
import { type TControlCandidate } from './access-review-control-ranking'
import { useControlSearch } from './use-access-review-control-suggestion'
import { type TControlLink } from './use-control-link'

const toMapControl = ({ id, refCode, referenceFramework, parentControlId }: TSuggestedControl): MapControl => ({
  __typename: parentControlId ? ObjectTypes.SUBCONTROL : ObjectTypes.CONTROL,
  id,
  refCode,
  referenceFramework,
  controlID: parentControlId,
})

const toPickerItem = (control: TControlCandidate) => ({ ...control, name: [control.refCode, control.title].filter(Boolean).join(' ') })

const ControlPicker: React.FC<{ link: TControlLink; onPicked: () => void }> = ({ link, onPicked }) => {
  const labelId = useId()
  const { debouncedTerm, setSearchText, getIsSearching } = useAsyncCommandSearch()
  const { controls, isFetching } = useControlSearch(debouncedTerm, true)

  return (
    <div className="flex flex-col gap-1.5">
      <span id={labelId} className="text-sm">
        Choose a control
      </span>
      <SearchableItemSelect
        aria-labelledby={labelId}
        multiple={false}
        selectedIds={link.control ? [link.control.id] : []}
        onSelectedIdsChange={([id]) => {
          const control = controls.find((candidate) => candidate.id === id)
          link.pick(control ?? null)
          if (control) onPicked()
        }}
        items={controls.map(toPickerItem)}
        knownItems={link.control ? [toPickerItem(link.control)] : []}
        isLoading={getIsSearching(isFetching)}
        icon={<SlidersHorizontal size={14} />}
        placeholder="Select a control"
        searchPlaceholder="Search by ref code or title"
        emptyMessage="No controls found."
        onSearchTextChange={setSearchText}
        renderItemEnd={({ referenceFramework }) => <StandardChip referenceFramework={referenceFramework ?? ''} />}
      />
    </div>
  )
}

export const ControlLinkSection: React.FC<{ link: TControlLink }> = ({ link }) => {
  const checkboxId = useId()
  const [isPicking, setIsPicking] = useState(false)
  const { control, isIncluded, setIsIncluded, mapped, mappedError, isMappedLoading, exclude, hasSuggestionError } = link

  if (!control && link.isLoading) return <Skeleton height={96} className="w-full rounded-md" />

  return (
    <div className="flex flex-col gap-3">
      {control ? (
        <Card className="flex flex-col gap-3 p-4">
          <div className="flex items-start gap-3">
            <Checkbox id={checkboxId} className="mt-0.5" checked={isIncluded} onCheckedChange={(checked) => setIsIncluded(checked === true)} aria-label={`Link ${control.refCode} to this review`} />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <ControlHoverCard id={control.id} isSubcontrol={false}>
                  <Link href={controlOrSubcontrolHref({ id: control.id })} target="_blank">
                    {control.refCode}
                  </Link>
                </ControlHoverCard>
                <label htmlFor={checkboxId} className="min-w-0">
                  {control.title}
                </label>
                <StandardChip referenceFramework={control.referenceFramework ?? ''} />
              </div>
            </div>
          </div>
          {isIncluded && isMappedLoading && <Skeleton height={24} className="w-full max-w-xs rounded-md" />}
          {isIncluded && !!mappedError && <p className="text-sm text-muted-foreground">Mapped framework controls could not be loaded. Only {control.refCode} will be linked.</p>}
          {isIncluded && mapped.length > 0 && (
            <div className="flex flex-col gap-2 border-t pt-3">
              <p className="text-sm text-muted-foreground">Mapped framework controls, also linked</p>
              <div className="flex flex-wrap gap-2">
                {mapped.map((mappedControl) => (
                  <ControlChip key={mappedControl.id} control={toMapControl(mappedControl)} clickable={false} removable onRemove={() => exclude(mappedControl.id)} />
                ))}
              </div>
            </div>
          )}
        </Card>
      ) : (
        !isPicking && <p className="text-sm text-muted-foreground">{hasSuggestionError ? 'A control suggestion could not be loaded.' : 'No matching control to suggest.'}</p>
      )}
      {isPicking ? (
        <ControlPicker link={link} onPicked={() => setIsPicking(false)} />
      ) : (
        <Button type="button" variant="link" className="self-start" onClick={() => setIsPicking(true)}>
          {control ? 'Link a different control' : 'Link a control'}
        </Button>
      )}
    </div>
  )
}
