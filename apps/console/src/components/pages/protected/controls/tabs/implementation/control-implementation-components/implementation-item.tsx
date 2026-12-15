'use client'

import React from 'react'
import { CheckCircle2, Link2Off, MoreHorizontal, Pencil, Trash2 } from 'lucide-react'
import { type ControlImplementationListFieldsFragment } from '@repo/codegen/src/schema'
import { ControlImplementationCard } from './control-implementation-card'
import Menu from '@/components/shared/menu/menu'
import { Button } from '@theopenlane/ui/button'
import ObjectSheetLink from '@/components/shared/object-sheet-link/object-sheet-link'
import { ObjectAssociationNodeEnum } from '@/components/shared/object-association/types/object-association-types'
import { useOpenObjectSheet } from '@/providers/sheet-navigation-provider'
import { getControlImplementationTitle } from '@/utils/control-implementation'
import { LinkControlsModal } from './link-controls-modal'
import { hasOtherParentLinks } from '@/lib/graphql-hooks/control-association'
import { ControlImplementationOwner } from './control-implementation-owner'

type Props = {
  node: ControlImplementationListFieldsFragment
  canEdit: boolean
  onEdit: (node: ControlImplementationListFieldsFragment) => void
  onMarkVerified: (id: string, verified: boolean) => void
  onDelete: (node: ControlImplementationListFieldsFragment) => void
  isUpdating?: boolean
}

export const ImplementationItem: React.FC<Props> = ({ node, canEdit, onEdit, onMarkVerified, onDelete, isUpdating }) => {
  const [associationsOpen, setAssociationsOpen] = React.useState(false)
  const openObjectSheet = useOpenObjectSheet()
  const willUnlink = hasOtherParentLinks(node)

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 space-y-1">
          <h3 className="break-words text-base font-semibold">
            <ObjectSheetLink id={node.id} kind={ObjectAssociationNodeEnum.CONTROL_IMPLEMENTATION} label={getControlImplementationTitle(node)} onOpenSheet={openObjectSheet} />
          </h3>
          <ControlImplementationOwner implementation={node} />
        </div>
        {canEdit && (
          <Menu
            closeOnSelect
            trigger={
              <Button type="button" variant="secondary" className="h-8 px-2" aria-label="Implementation actions">
                <span className="sr-only">Implementation actions</span>
                <MoreHorizontal size={16} />
              </Button>
            }
            content={(close) => (
              <>
                <button
                  type="button"
                  className="flex items-center gap-2"
                  onClick={() => {
                    onMarkVerified(node.id, !node.verified)
                    close()
                  }}
                  disabled={isUpdating}
                >
                  <CheckCircle2 size={16} />
                  {node.verified ? 'Mark Not Verified' : 'Mark Verified'}
                </button>
                <button
                  type="button"
                  className="flex items-center gap-2"
                  onClick={() => {
                    onEdit(node)
                    close()
                  }}
                  disabled={isUpdating}
                >
                  <Pencil size={16} />
                  Edit
                </button>
                <button
                  type="button"
                  className="flex items-center gap-2 text-destructive"
                  onClick={() => {
                    onDelete(node)
                    close()
                  }}
                  disabled={isUpdating}
                >
                  {willUnlink ? <Link2Off size={16} /> : <Trash2 size={16} />}
                  {willUnlink ? 'Unlink' : 'Delete'}
                </button>
              </>
            )}
          />
        )}
      </div>
      <ControlImplementationCard
        obj={node}
        actions={
          canEdit ? (
            <Button type="button" className="h-8" onClick={() => setAssociationsOpen(true)} disabled={isUpdating} aria-label="Link controls">
              Link Controls
            </Button>
          ) : undefined
        }
      />
      <LinkControlsModal controlImplementationId={node.id} open={associationsOpen} onOpenChange={setAssociationsOpen} />
    </div>
  )
}
