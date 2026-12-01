'use client'

import React from 'react'
import { useSession } from 'next-auth/react'
import { ObjectTypes } from '@repo/codegen/src/type-names'
import { LinkedControlImplementationsCard } from '@/components/pages/protected/control-implementations/linked-control-implementations-card'
import { useSystemDetailControlImplementations } from '@/lib/graphql-hooks/control-implementation'
import { useUpdateSystemDetail } from '@/lib/graphql-hooks/system-detail'
import { useAccountRoles } from '@/lib/query-hooks/permissions'
import { canEdit } from '@/lib/authz/utils'
import { useQueryErrorNotification } from '@/hooks/useQueryErrorNotification'
import { useHasObjectType } from '@/lib/subscription-plan/hooks/use-module-access'

type TSystemDetailControlImplementationsProps = {
  systemDetailId: string
}

const SystemDetailControlImplementations: React.FC<TSystemDetailControlImplementationsProps> = ({ systemDetailId }) => {
  const { data: session } = useSession()
  const hasAccess = useHasObjectType(ObjectTypes.CONTROL_IMPLEMENTATION)
  const { data, isPending, error } = useSystemDetailControlImplementations(systemDetailId)
  const { data: permission } = useAccountRoles(ObjectTypes.SYSTEM_DETAIL, systemDetailId)
  const { mutateAsync: updateSystemDetail } = useUpdateSystemDetail()

  useQueryErrorNotification({ error, description: 'Failed to load the control implementations linked to this system detail' })

  if (!hasAccess) return null

  return (
    <div className="mt-6 mr-6 border-t pt-6">
      <LinkedControlImplementationsCard
        parentLabel="System Detail"
        invalidateQueryKey="systemDetails"
        connection={data}
        isPending={isPending}
        error={error}
        canEdit={canEdit(permission?.roles, session)}
        onUpdate={(input) => updateSystemDetail({ updateSystemDetailId: systemDetailId, input })}
      />
    </div>
  )
}

export default SystemDetailControlImplementations
