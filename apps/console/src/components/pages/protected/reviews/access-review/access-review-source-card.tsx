'use client'

import React from 'react'
import { RefreshCw, Users } from 'lucide-react'
import { Button } from '@theopenlane/ui/button'
import { Card } from '@theopenlane/ui/cardpanel'
import { DisabledReasonTooltip } from '@/components/shared/disabled-reason-tooltip/disabled-reason-tooltip'
import ProviderIcon from '@/components/pages/protected/integrations/provider-icon'
import { useSourceIntegrationProvider } from '@/lib/query-hooks/integrations'
import { type TDirectorySync } from './use-directory-sync'

type TAccessReviewSourceCardProps = {
  directoryName: string
  sourceDefinitionID?: string | null
  description: string
  sync?: TDirectorySync
}

export const AccessReviewSourceCard: React.FC<TAccessReviewSourceCardProps> = ({ directoryName, sourceDefinitionID, description, sync }) => {
  const provider = useSourceIntegrationProvider(sourceDefinitionID)

  return (
    <Card className="flex flex-wrap items-center gap-4 p-4">
      <div className="flex size-10 shrink-0 items-center justify-center rounded-md border bg-secondary">
        {provider ? <ProviderIcon providerName={provider.displayName} logoUrl={provider.logoUrl} className="size-6 object-contain" /> : <Users size={20} aria-hidden />}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">{directoryName}</p>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      {sync?.showSync && (
        <DisabledReasonTooltip reason={sync.disabledReason}>
          <Button
            type="button"
            variant="secondary"
            icon={<RefreshCw size={16} className={sync.isSyncing ? 'animate-spin' : undefined} />}
            iconPosition="left"
            disabled={!!sync.disabledReason || sync.isSyncing}
            onClick={() => void sync.sync()}
          >
            {sync.isSyncing ? 'Syncing' : 'Sync Now'}
          </Button>
        </DisabledReasonTooltip>
      )}
    </Card>
  )
}
