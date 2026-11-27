'use client'

import React, { use, useEffect, useMemo, useState } from 'react'
import { useParams, useSearchParams } from 'next/navigation'
import { useDeleteControlImplementation, useGetAllControlImplementations, useUpdateControlImplementation } from '@/lib/graphql-hooks/control-implementation'
import { type ControlImplementationFieldsFragment } from '@repo/codegen/src/schema'
import { ArrowRight, CirclePlus, Settings2 } from 'lucide-react'
import { PageHeading } from '@theopenlane/ui/page-heading'
import { Button } from '@theopenlane/ui/button'
import { Loading } from '@/components/shared/loading/loading'
import CreateControlImplementationSheet from './create-control-implementation-sheet'
import { useControlImplementationVerification } from '@/components/pages/protected/control-implementations/use-control-implementation-verification'
import { toParentControlIDs } from '@/utils/control-implementation'
import { useNotification } from '@/hooks/useNotification'
import { BreadcrumbContext } from '@/providers/BreadcrumbContext'
import { useGetControlById } from '@/lib/graphql-hooks/control'
import { useGetSubcontrolById } from '@/lib/graphql-hooks/subcontrol'
import { hasPermission } from '@/lib/authz/utils'
import { AccessEnum } from '@/lib/authz/enums/access-enum'
import { ImplementationItem } from './implementation-item'
import { useCanEditObjects } from '@/lib/authz/use-can-edit-objects'
import { ObjectTypes } from '@repo/codegen/src/type-names'
import { parseErrorMessage } from '@/utils/graphQlErrorMatcher'
import { useOrganizationRoles } from '@/lib/query-hooks/permissions'
import { controlAssociationFilter } from '@/lib/graphql-hooks/control-association'
import { useSession } from 'next-auth/react'

const ControlImplementationPage = () => {
  const searchParams = useSearchParams()

  const params = useParams()
  const id = params?.id as string
  const subcontrolId = params?.subcontrolId as string | undefined
  const [showCreateSheet, setShowCreateSheet] = useState(false)
  const [editData, setEditData] = useState<ControlImplementationFieldsFragment | null>(null)

  const { successNotification, errorNotification } = useNotification()
  const { data, isLoading } = useGetAllControlImplementations({
    ...controlAssociationFilter(id, subcontrolId),
  })

  const { setCrumbs } = use(BreadcrumbContext)
  const isControl = !subcontrolId && !!id
  const isSubControl = !!subcontrolId
  const { data: controlData, isLoading: isControlLoading } = useGetControlById(isControl ? (id as string) : null)
  const { data: subcontrolData, isLoading: isSubcontrolLoading } = useGetSubcontrolById(isSubControl ? (subcontrolId as string) : null)

  const { mutateAsync: updateImplementation, isPending } = useUpdateControlImplementation()
  const { setVerified, isPending: isVerifying } = useControlImplementationVerification()
  const { mutateAsync: deleteImplementation } = useDeleteControlImplementation()
  const edges = data?.controlImplementations?.edges?.filter((edge): edge is { node: ControlImplementationFieldsFragment } => !!edge?.node)
  const canEditImplementation = useCanEditObjects(ObjectTypes.CONTROL_IMPLEMENTATION, edges?.map(({ node }) => node.id) ?? [])

  const { data: orgPermission } = useOrganizationRoles()
  const { data: session } = useSession()
  const createAllowed = hasPermission(orgPermission?.roles, AccessEnum.CanCreateControlImplementation, session)

  const createDefaults = useMemo(() => toParentControlIDs(id, subcontrolId), [id, subcontrolId])

  const handleDelete = async (node: ControlImplementationFieldsFragment) => {
    const totalLinks = (node.controls?.edges?.length ?? 0) + (node.subcontrols?.edges?.length ?? 0)
    const shouldUnlink = totalLinks > 1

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

  useEffect(() => {
    const shouldOpen = createAllowed && searchParams.get('create') === 'true'
    if (shouldOpen) {
      setShowCreateSheet(true)
    }
  }, [createAllowed, searchParams])

  useEffect(() => {
    if (controlData) {
      setCrumbs([
        { label: 'Home', href: '/dashboard' },
        { label: 'Compliance', href: '/programs' },
        { label: 'Controls', href: '/controls' },
        { label: controlData?.control?.refCode, isLoading: isControlLoading, href: `/controls/${id}` },
        { label: 'Control Implementation' },
      ])
    }
    if (subcontrolData) {
      setCrumbs([
        { label: 'Home', href: '/dashboard' },
        { label: 'Compliance', href: '/programs' },
        { label: 'Controls', href: '/controls' },
        { label: subcontrolData?.subcontrol?.refCode, isLoading: isSubcontrolLoading, href: `/controls/${id}/${subcontrolId}` },
        { label: 'Control Implementation' },
      ])
    }
  }, [setCrumbs, controlData, subcontrolData, id, isControlLoading, isSubcontrolLoading, subcontrolId])

  if (isLoading) {
    return <Loading />
  }

  if (!edges?.length) {
    return (
      <>
        <CreateControlImplementationSheet open={showCreateSheet} onOpenChange={setShowCreateSheet} createDefaults={createDefaults} />
        <div className="flex flex-col items-center justify-center h-[60vh] text-center text-muted-foreground">
          <Settings2 className="w-20 h-20 mb-4 text-border" strokeWidth={1} />
          <p className="mb-2 text-sm">No Implementations found for this Control.</p>
          <Button type="button" variant="link" icon={<ArrowRight size={16} />} onClick={() => setShowCreateSheet(true)}>
            Create a new one
          </Button>
        </div>
      </>
    )
  }

  return (
    <div>
      <CreateControlImplementationSheet
        open={showCreateSheet}
        onOpenChange={(open) => {
          setShowCreateSheet(open)
          if (!open) setEditData(null)
        }}
        editData={editData}
        createDefaults={createDefaults}
      />
      <div className="flex justify-between items-center">
        <PageHeading heading="Control Implementations" />
        {createAllowed && (
          <Button variant="secondary" className="h-8 px-2!" icon={<CirclePlus />} iconPosition="left" onClick={() => setShowCreateSheet(true)}>
            Create
          </Button>
        )}
      </div>
      <div className="space-y-4 mt-6">
        {edges.map((edge) => (
          <ImplementationItem
            key={edge.node.id}
            node={edge.node}
            canEdit={canEditImplementation(edge.node.id)}
            onEdit={(n) => {
              setEditData(n)
              setShowCreateSheet(true)
            }}
            onMarkVerified={setVerified}
            onDelete={handleDelete}
            isUpdating={isPending || isVerifying}
          />
        ))}
      </div>
    </div>
  )
}

export default ControlImplementationPage
