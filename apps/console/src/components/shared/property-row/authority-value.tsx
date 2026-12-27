import React from 'react'
import { type Entity, type Group } from '@repo/codegen/src/schema'
import { SystemTooltip } from '@theopenlane/ui/system-tooltip'
import { cn } from '@theopenlane/ui/lib/utils'
import { Avatar } from '@/components/shared/avatar/avatar'
import { EmptyValue } from '@/components/shared/empty-value/empty-value'
import { HoverPencilWrapper } from '@/components/shared/hover-pencil-wrapper/hover-pencil-wrapper'

type TAuthorityValueProps = {
  label: string
  value?: Group | Entity | null
  canEdit: boolean
  onEdit: () => void
  showPencil?: boolean
  hideAvatar?: boolean
}

export const AuthorityValue: React.FC<TAuthorityValueProps> = ({ label, value, canEdit, onEdit, showPencil = canEdit, hideAvatar = false }) => {
  const triggerClassName = cn('flex w-full min-w-0 items-center gap-2 bg-unset text-left text-sm', canEdit ? 'cursor-pointer' : 'cursor-not-allowed')

  return (
    <HoverPencilWrapper showPencil={showPencil} className="w-full" onPencilClick={onEdit}>
      {value?.displayName ? (
        <SystemTooltip
          icon={
            <button type="button" className={triggerClassName} onClick={onEdit}>
              {!hideAvatar && <Avatar entity={value} variant="small" />}
              <span className="truncate">{value.displayName}</span>
            </button>
          }
          content={value.displayName}
          portal
        />
      ) : (
        <button type="button" aria-label={`No ${label.toLowerCase()}`} className={triggerClassName} onClick={onEdit}>
          <EmptyValue />
        </button>
      )}
    </HoverPencilWrapper>
  )
}
