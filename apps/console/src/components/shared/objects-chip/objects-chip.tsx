import { activatable } from '@theopenlane/ui/lib/a11y'
import { XIcon } from 'lucide-react'
import { ObjectAssociationMap, type ObjectAssociationType } from '@/components/shared/enum-mapper/object-association-enum'

type TObjectsChipProps = {
  name: string
  objectType?: ObjectAssociationType
  removable?: boolean
  onRemove?: () => void
  onClick?: () => void
}

const ObjectsChip = ({ name, objectType, removable, onRemove, onClick }: TObjectsChipProps) => {
  const borderColor = objectType && `var(${ObjectAssociationMap[objectType].color})`

  return (
    <div
      {...activatable(onClick)}
      style={{ borderColor }}
      className={`inline-flex gap-1 bg-secondary items-center rounded-full px-2.5 py-0.5 border text-xs font-semibold transition-colors focus:outline-hidden h-fit shrink-0 ${onClick ? 'cursor-pointer' : ''}`}
    >
      {name}
      {removable && onRemove && (
        <button
          type="button"
          data-testid="objects-chip-remove"
          aria-label={`Remove ${name}`}
          className="cursor-pointer ml-1 bg-transparent"
          onClick={(e) => {
            e.stopPropagation()
            e.preventDefault()
            onRemove()
          }}
        >
          <XIcon size={12} />
        </button>
      )}
    </div>
  )
}

export default ObjectsChip
