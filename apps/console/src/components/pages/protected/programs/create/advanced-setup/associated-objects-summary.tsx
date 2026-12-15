import { X } from 'lucide-react'
import { Button } from '@theopenlane/ui/button'
import { TruncatedCell } from '@theopenlane/ui/truncated-cell'
import { getAssociationTypeLabel } from '@/components/shared/object-association/object-association-config'
import { type TAssociationChanges, toAssociationKey } from '@/components/shared/object-association/picker/use-association-changes'
import { useSelectableAssociationTypes } from '@/components/shared/object-association/picker/use-association-picker-state'
import { PROGRAM_ASSOCIATION_TYPES } from '../shared/program-association-types'

type TAssociatedObjectsSummaryProps = {
  associations: TAssociationChanges
}

export const AssociatedObjectsSummary = ({ associations }: TAssociatedObjectsSummaryProps) => {
  const objectTypes = useSelectableAssociationTypes(PROGRAM_ASSOCIATION_TYPES)

  if (objectTypes.length === 0) return null

  return (
    <section aria-label="Associated objects" className="rounded-md border border-border bg-card p-4">
      <p className="text-sm font-medium mb-3">Associated Objects</p>
      {associations.changes.length === 0 && <p className="mb-3 text-sm text-muted-foreground">Optional. Pick existing items to link them, or create the program and link them later.</p>}
      <div className="space-y-3 text-sm">
        {objectTypes.map((objectType) => {
          const selected = associations.getAdditions(objectType)
          return (
            <div key={objectType}>
              <div className="flex justify-between">
                <span className="text-muted-foreground">{getAssociationTypeLabel(objectType)}</span>
                <span className={selected.length > 0 ? 'font-medium' : 'text-inverted-muted-foreground'}>{selected.length > 0 ? `${selected.length} selected` : 'None selected'}</span>
              </div>
              {selected.length > 0 && (
                <ul className="mt-2 flex max-h-48 flex-wrap gap-2 overflow-y-auto">
                  {selected.map((item) => (
                    <li key={toAssociationKey(item)} className="flex h-7 min-w-0 max-w-full items-center gap-1 rounded-md border bg-secondary pl-2 pr-1 text-xs">
                      <TruncatedCell portal className="min-w-0">
                        {item.label}
                      </TruncatedCell>
                      <Button type="button" variant="icon" className="h-6 w-6 shrink-0 p-0" aria-label={`Remove ${item.label}`} icon={<X />} onClick={() => associations.undo(item)} />
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )
        })}
      </div>
    </section>
  )
}
