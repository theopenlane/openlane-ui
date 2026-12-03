'use client'

import React, { useMemo, useState } from 'react'
import { useParams } from 'next/navigation'
import { useDeleteControlImplementation, useUpdateControlImplementation } from '@/lib/graphql-hooks/control-implementation'
import { type ControlImplementationListFieldsFragment } from '@repo/codegen/src/schema'
import CreateControlImplementationSheet from '@/components/pages/protected/controls/tabs/implementation/control-implementation-components/create-control-implementation-sheet'
import { useControlImplementationVerification } from '@/components/pages/protected/control-implementations/use-control-implementation-verification'
import { toParentControlIDs } from '@/utils/control-implementation'
import { useNotification } from '@/hooks/useNotification'
import { ImplementationItem } from '@/components/pages/protected/controls/tabs/implementation/control-implementation-components/implementation-item'
import { parseErrorMessage } from '@/utils/graphQlErrorMatcher'
import { useCanEditObjects } from '@/lib/authz/use-can-edit-objects'
import { ObjectTypes } from '@repo/codegen/src/type-names'
import { hasOtherParentLinks } from '@/lib/graphql-hooks/control-association'

type ControlImplementationsProps = {
  edges: { node: ControlImplementationListFieldsFragment }[] | undefined
}

const ControlImplementations: React.FC<ControlImplementationsProps> = ({ edges }) => {
  const { id, subcontrolId } = useParams<{ id: string; subcontrolId?: string }>()
  const [showCreateSheet, setShowCreateSheet] = useState(false)
  const [editData, setEditData] = useState<ControlImplementationListFieldsFragment | null>(null)

  const { successNotification, errorNotification } = useNotification()

  const { mutateAsync: updateImplementation, isPending } = useUpdateControlImplementation()
  const { setVerified, isPending: isVerifying } = useControlImplementationVerification()
  const { mutateAsync: deleteImplementation } = useDeleteControlImplementation()
  const canEditImplementation = useCanEditObjects(ObjectTypes.CONTROL_IMPLEMENTATION, edges?.map(({ node }) => node.id) ?? [])

  const createDefaults = useMemo(() => toParentControlIDs(id, subcontrolId), [id, subcontrolId])

  const handleDelete = async (node: ControlImplementationListFieldsFragment) => {
    const shouldUnlink = hasOtherParentLinks(node)

    try {
      if (shouldUnlink) {
        const input = subcontrolId ? { removeSubcontrolIDs: [subcontrolId] } : { removeControlIDs: [id] }
        await updateImplementation({ updateControlImplementationId: node.id, input })
        successNotification({ title: 'Control Implementation unlinked' })
      } else {
        await deleteImplementation({ deleteControlImplementationId: node.id })
        successNotification({ title: 'Control Implementation deleted' })
      }
    } catch (error) {
      const errorMessage = parseErrorMessage(error)
      errorNotification({
        title: 'Error',
        description: errorMessage,
      })
    }
  }

  return (
    <div className="space-y-6">
      <CreateControlImplementationSheet
        open={showCreateSheet}
        onOpenChange={(open) => {
          setShowCreateSheet(open)
          if (!open) setEditData(null)
        }}
        editData={editData}
        createDefaults={createDefaults}
      />
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <h2 className="text-lg font-semibold">Implementations</h2>
          </div>
        </div>
        {edges && edges?.length > 0 ? (
          edges?.map((edge) => (
            <ImplementationItem
              key={edge.node.id}
              node={edge.node}
              canEdit={canEditImplementation(edge.node.id)}
              onEdit={(node) => {
                setEditData(node)
                setShowCreateSheet(true)
              }}
              onMarkVerified={setVerified}
              onDelete={handleDelete}
              isUpdating={isPending || isVerifying}
            />
          ))
        ) : (
          <div className="text-base text-muted-foreground">No implementations found.</div>
        )}
      </div>
    </div>
  )
}

export default ControlImplementations
