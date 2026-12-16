import { TriangleAlert } from 'lucide-react'
import { OauthGrantOAuthGrantKind } from '@repo/codegen/src/schema'
import { type ColumnDef } from '@theopenlane/ui/table-types'
import { Badge } from '@theopenlane/ui/badge'
import { Button } from '@theopenlane/ui/button'
import { SystemTooltip } from '@theopenlane/ui/system-tooltip'
import { DateCell } from '@/components/shared/crud-base/columns/date-cell'
import { Link } from '@/components/shared/link/link'
import { AuthorCell } from '@/components/shared/user-display/author-cell'
import { type AuthorMaps } from '@/lib/authors'
import { type OauthGrantsNodeNonNull } from '@/lib/graphql-hooks/oauth-grant'
import { USER_SCOPE } from '@/lib/oauth/consent-access'
import { formatDate } from '@/utils/date'
import { isValidUrl, toHostname } from '@/utils/normalizeUrl'
import { ScopesCell } from '../table/scopes-cell'
import { useSSOAuthorize } from '../hooks/sso'
import { ConnectedAppActions } from './connected-app-actions'
import { getAccessLevelLabel, getGrantKindLabel } from './connected-apps-config'
import { grantNeedsSSO, type TGrantSSOContext } from './grant-sso'

type ColumnParams = {
  authorMaps: AuthorMaps
  canManageOrganization: boolean
  ssoContext: TGrantSSOContext
}

const AppCell: React.FC<{ grant: OauthGrantsNodeNonNull }> = ({ grant }) => (
  <div className="flex min-w-0 flex-col">
    {isValidUrl(grant.clientURI) && grant.clientURI ? (
      <Link href={grant.clientURI} newTab>
        {grant.clientName}
      </Link>
    ) : (
      <span>{grant.clientName}</span>
    )}
    <span className="truncate text-xs text-muted-foreground">{toHostname(grant.clientID)}</span>
  </div>
)

const SSORequiredWarning: React.FC<{ grant: OauthGrantsNodeNonNull }> = ({ grant }) => {
  const { handleSSOAuthorize, isAuthorizingSSO } = useSSOAuthorize({ tokenType: 'oauth', tokenId: grant.id })

  return (
    <Button
      type="button"
      variant="transparent"
      size="icon-sm"
      icon={<TriangleAlert className="text-warning" />}
      disabled={isAuthorizingSSO}
      onClick={() => handleSSOAuthorize()}
      descriptiveTooltipText={`Your organization requires SSO, so ${grant.clientName} can't access it yet. Click to authorize this connection for SSO.`}
    />
  )
}

const StatusCell: React.FC<{ grant: OauthGrantsNodeNonNull; needsSSO: boolean }> = ({ grant, needsSSO }) => {
  if (grant.isActive) {
    return (
      <div className="flex items-center gap-2">
        <Badge variant="green">Active</Badge>
        {needsSSO && <SSORequiredWarning grant={grant} />}
      </div>
    )
  }

  const revoked = <Badge variant="red">Revoked</Badge>
  if (!grant.revokedAt) return revoked

  const reason = grant.revokedReason ? `: ${grant.revokedReason}` : ''
  return <SystemTooltip icon={<span>{revoked}</span>} content={`Revoked on ${formatDate(grant.revokedAt)}${reason}`} />
}

export const getConnectedAppsColumns = ({ authorMaps, canManageOrganization, ssoContext }: ColumnParams): ColumnDef<OauthGrantsNodeNonNull>[] => [
  {
    accessorKey: 'clientName',
    header: 'App',
    size: 164,
    cell: ({ row }) => <AppCell grant={row.original} />,
  },
  {
    accessorKey: 'kind',
    header: 'Type',
    size: 124,
    cell: ({ row }) => getGrantKindLabel(row.original.kind),
  },
  {
    accessorKey: 'accessLevel',
    header: 'Access',
    size: 128,
    cell: ({ row }) => (row.original.kind === OauthGrantOAuthGrantKind.USER && row.original.accessLevel ? getAccessLevelLabel(row.original.accessLevel) : '-'),
  },
  {
    accessorKey: 'scopes',
    header: 'Scopes',
    size: 174,
    cell: ({ row }) => {
      const scopes = (row.original.scopes ?? []).filter((scope) => scope !== USER_SCOPE)
      return scopes.length > 0 ? <ScopesCell scopes={scopes} visibleCount={1} /> : '-'
    },
  },
  {
    accessorKey: 'isActive',
    header: 'Status',
    size: 130,
    cell: ({ row }) => <StatusCell grant={row.original} needsSSO={grantNeedsSSO(row.original, ssoContext)} />,
  },
  {
    accessorKey: 'installedByUserID',
    header: 'Connected by',
    size: 156,
    cell: ({ row }) => <AuthorCell id={row.original.installedByUserID} {...authorMaps} />,
  },
  {
    accessorKey: 'createdAt',
    header: 'Connected',
    size: 156,
    cell: ({ row }) => <DateCell value={row.original.createdAt} />,
  },
  {
    accessorKey: 'lastUsedAt',
    header: 'Last used',
    size: 154,
    cell: ({ row }) => <DateCell value={row.original.lastUsedAt} variant="timesince" empty="Never used" />,
  },
  {
    id: 'actions',
    header: '',
    size: 72,
    cell: ({ row }) => <ConnectedAppActions grant={row.original} canManageOrganization={canManageOrganization} ssoContext={ssoContext} />,
  },
]
