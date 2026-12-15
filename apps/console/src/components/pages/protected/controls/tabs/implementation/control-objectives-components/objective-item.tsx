'use client'

import React from 'react'
import { Button } from '@theopenlane/ui/button'
import { Archive, Link2Off, MoreHorizontal, Pencil, Trash2 } from 'lucide-react'
import { type ControlObjectiveListFieldsFragment, ControlObjectiveObjectiveStatus } from '@repo/codegen/src/schema'
import { ControlObjectiveCard } from './control-objective-card'
import Menu from '@/components/shared/menu/menu'
import { LinkControlsModal } from './link-controls-modal'
import { hasOtherParentLinks } from '@/lib/graphql-hooks/control-association'

type Props = {
  node: ControlObjectiveListFieldsFragment
  canEdit: boolean
  onEdit: (node: ControlObjectiveListFieldsFragment) => void
  onUnarchive: (node: ControlObjectiveListFieldsFragment) => void
  onDelete: (node: ControlObjectiveListFieldsFragment) => void
}

export const ObjectiveItem: React.FC<Props> = ({ node, canEdit, onEdit, onUnarchive, onDelete }) => {
  const willUnlink = hasOtherParentLinks(node)
  return (
    <div className="space-y-4">
      {canEdit && (
        <div className="flex items-center justify-end">
          <Menu
            closeOnSelect
            trigger={
              <Button type="button" variant="secondary" className="h-8 px-2" aria-label="Objective actions">
                <span className="sr-only">Objective actions</span>
                <MoreHorizontal size={16} />
              </Button>
            }
            content={(close) => (
              <>
                {node.status === ControlObjectiveObjectiveStatus.ARCHIVED ? (
                  <button
                    type="button"
                    className="flex items-center gap-2"
                    onClick={() => {
                      onUnarchive(node)
                      close()
                    }}
                  >
                    <Archive size={16} />
                    Unarchive
                  </button>
                ) : (
                  <button
                    type="button"
                    className="flex items-center gap-2"
                    onClick={() => {
                      onEdit(node)
                      close()
                    }}
                  >
                    <Pencil size={16} />
                    Edit
                  </button>
                )}
                <button
                  type="button"
                  className="flex items-center gap-2 text-destructive"
                  onClick={() => {
                    onDelete(node)
                    close()
                  }}
                >
                  {willUnlink ? <Link2Off size={16} /> : <Trash2 size={16} />}
                  {willUnlink ? 'Unlink' : 'Delete'}
                </button>
              </>
            )}
          />
        </div>
      )}
      <ControlObjectiveCard obj={node} actions={canEdit ? <LinkControlsModal controlObjectiveData={node} aria-label="Set associations" /> : undefined} />
    </div>
  )
}
