'use client'

import { Button } from '@theopenlane/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@theopenlane/ui/tabs'
import CountBadge from '@/components/shared/count-badge/count-badge'
import { getAssociationTypeLabel, type ObjectTypeObjects } from '@/components/shared/object-association/object-association-config'
import { pluralizeWithCount, toLowerLabel } from '@/utils/strings'
import AssociationEmptyState from './association-empty-state'
import AssociationResults from './association-results'
import { NOTHING_LINKED, type TAssociationChanges } from './use-association-changes'
import { useAssociationPickerState, useSelectableAssociationTypes } from './use-association-picker-state'

const INLINE_PAGE_SIZE = 10

type TAssociateObjectsInlineProps = {
  objectTypes: readonly ObjectTypeObjects[]
  changes: TAssociationChanges
  emptyDescription: (typeLabel: string) => string
}

const AssociateObjectsInline = ({ objectTypes, changes, emptyDescription }: TAssociateObjectsInlineProps) => {
  const selectableTypes = useSelectableAssociationTypes(objectTypes)
  const { selectedType, setPickedType, view, setView } = useAssociationPickerState(selectableTypes)

  if (!selectedType) return <p className="rounded-lg border p-6 text-center text-sm text-muted-foreground">No object types available in your plan</p>

  const typeLabel = toLowerLabel(getAssociationTypeLabel(selectedType))
  const selectedIds = changes.getAddedIds(selectedType)

  if (view.onlySelected && selectedIds.length === 0) setView({ ...view, onlySelected: false })

  return (
    <div className="overflow-hidden rounded-lg border bg-card">
      <Tabs variant="underline" value={selectedType} onValueChange={(value) => setPickedType(selectableTypes.find((type) => type === value))}>
        {selectableTypes.length > 1 && (
          <TabsList aria-label="Object types" className="h-auto justify-start overflow-x-auto rounded-none border-b p-0 px-2">
            {selectableTypes.map((type) => {
              const count = changes.getChangeCount(type)
              return (
                <TabsTrigger key={type} value={type} className="flex h-11 flex-none items-center gap-2 text-sm shadow-none data-[state=active]:border-b-2">
                  {getAssociationTypeLabel(type)}
                  {count > 0 && (
                    <>
                      <span aria-hidden>
                        <CountBadge count={count} />
                      </span>
                      <span className="sr-only">{`${count} selected`}</span>
                    </>
                  )}
                </TabsTrigger>
              )
            })}
          </TabsList>
        )}
        <TabsContent value={selectedType} className="mt-0">
          <AssociationResults
            key={selectedType}
            objectType={selectedType}
            initialData={NOTHING_LINKED}
            changes={changes}
            view={view}
            onViewChange={setView}
            toggle={{
              label: 'Show selected only',
              checked: !!view.onlySelected,
              disabled: selectedIds.length === 0,
              onChange: (checked) => setView({ ...view, onlySelected: checked }),
            }}
            pageSize={INLINE_PAGE_SIZE}
            emptyState={<AssociationEmptyState objectType={selectedType} description={emptyDescription(typeLabel)} />}
          />
        </TabsContent>
      </Tabs>
      <div aria-live="polite">
        {selectedIds.length > 0 && (
          <div className="flex items-center gap-4 border-t bg-secondary px-4 py-3 text-sm">
            <p className="font-medium">{`${pluralizeWithCount(selectedIds.length, toLowerLabel(selectedType))} selected`}</p>
            <Button type="button" variant="link" onClick={() => changes.setSelected(changes.getAdditions(selectedType), false)}>
              {`Clear ${typeLabel}`}
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}

export default AssociateObjectsInline
