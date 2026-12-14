'use client'

import { Link } from '@/components/shared/link/link'
import { CONNECTED_APPS_HREF } from '@/constants/oauth-routes'
import { useHasModule } from '@/lib/subscription-plan/hooks/use-module-access'
import { PlanEnum } from '@/lib/subscription-plan/plan-enum'

type ConnectedAppsLinkProps = {
  prefix: string
  suffix?: string
}

export const ConnectedAppsLink: React.FC<ConnectedAppsLinkProps> = ({ prefix, suffix }) => {
  const canManageApps = useHasModule(PlanEnum.MCP_ADDON)
  if (!canManageApps) return null

  return (
    <>
      {prefix}{' '}
      <Link href={CONNECTED_APPS_HREF} className="underline">
        Developers › Connected apps
      </Link>
      {suffix}
    </>
  )
}
