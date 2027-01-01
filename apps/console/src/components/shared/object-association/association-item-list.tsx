import React from 'react'
import { X } from 'lucide-react'
import { Button } from '@theopenlane/ui/button'
import Skeleton from '@/components/shared/skeleton/skeleton'
import AssociationItemLink from './association-item-link'
import { getAssociationItemKey, getAssociationItemTypeLabel, type TAssociationItem } from './association-items'
import { type TAssociationItemStatus } from './use-association-items'

type TAssociationListItem = TAssociationItem & { status?: TAssociationItemStatus }

type TAssociationItemListProps = {
  items: TAssociationListItem[]
  isLoading: boolean
  isError?: boolean
  interactive: boolean
  onRemove?: (item: TAssociationItem) => void
}

const AssociationItemName: React.FC<{ item: TAssociationListItem; interactive: boolean }> = ({ item, interactive }) => {
  if (item.status === 'loading') return <Skeleton height={14} className="w-full max-w-[220px] rounded-md" />
  if (item.status === 'unavailable') return <span className="text-muted-foreground italic">Unavailable</span>
  return <AssociationItemLink item={item} interactive={interactive} />
}

const AssociationItemList: React.FC<TAssociationItemListProps> = ({ items, isLoading, isError = false, interactive, onRemove }) => {
  if (isError) {
    return <p className="rounded-md border border-dashed px-4 py-3 text-center text-sm text-destructive">Linked objects could not be loaded. Refresh the page to try again.</p>
  }

  if (items.length === 0) {
    return <div className="rounded-md border border-dashed px-4 py-3 text-center text-sm text-muted-foreground">{isLoading ? 'Loading linked objects...' : 'No objects linked yet'}</div>
  }

  return (
    <ul className="divide-y rounded-md border text-sm">
      {items.map((item) => (
        <li key={getAssociationItemKey(item)} className="flex min-h-10 flex-wrap items-center gap-x-3 gap-y-1 px-3 py-1.5">
          <span className="w-28 shrink-0 text-muted-foreground">{getAssociationItemTypeLabel(item.kind)}</span>
          <span className="min-w-0 flex-1 basis-32 truncate">
            <AssociationItemName item={item} interactive={interactive} />
          </span>
          {onRemove && (
            <Button type="button" variant="icon" size="icon-sm" descriptiveTooltipText={`Remove ${item.name || 'object'}`} onClick={() => onRemove(item)}>
              <X />
            </Button>
          )}
        </li>
      ))}
    </ul>
  )
}

export default AssociationItemList
