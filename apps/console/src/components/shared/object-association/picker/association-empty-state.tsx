import Link from 'next/link'
import { useSession } from 'next-auth/react'
import { ExternalLink } from 'lucide-react'
import { Button } from '@theopenlane/ui/button'
import { CREATE_MENU_ITEMS } from '@/components/shared/sidebar/create-menu/create-menu-items'
import { getAssociationTypeLabel, OBJECT_QUERY_CONFIG, type ObjectTypeObjects } from '@/components/shared/object-association/object-association-config'
import { hasPermission } from '@/lib/authz/utils'
import { useOrganizationRoles } from '@/lib/query-hooks/permissions'
import { toLowerLabel } from '@/utils/strings'

type TAssociationEmptyStateProps = {
  objectType: ObjectTypeObjects
  description: string
}

const AssociationEmptyState = ({ objectType, description }: TAssociationEmptyStateProps) => {
  const { data: session } = useSession()
  const { data: permission } = useOrganizationRoles()
  const createItem = CREATE_MENU_ITEMS.find((item) => item.objectType === OBJECT_QUERY_CONFIG[objectType].objectType)
  const createHref = createItem?.permission && hasPermission(permission?.roles, createItem.permission, session) ? createItem.href : undefined

  return (
    <div className="mx-auto flex max-w-sm flex-col items-center gap-2 whitespace-normal">
      <p className="text-sm font-medium text-foreground">{`No ${toLowerLabel(getAssociationTypeLabel(objectType))} yet`}</p>
      <p className="text-sm">{description}</p>
      {createHref && (
        <Button asChild variant="secondary" className="mt-2" icon={<ExternalLink />}>
          <Link href={createHref} target="_blank" rel="noopener noreferrer">
            {`Create ${objectType}`}
          </Link>
        </Button>
      )}
    </div>
  )
}

export default AssociationEmptyState
