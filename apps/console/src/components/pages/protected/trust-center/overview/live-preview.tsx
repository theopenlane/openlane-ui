import { activatable } from '@theopenlane/ui/lib/a11y'
import { formatDate } from '@/utils/date'
import { normalizeUrl } from '@/utils/normalizeUrl'
import { Button } from '@theopenlane/ui/button'
import { Card, CardContent, CardTitle } from '@theopenlane/ui/cardpanel'
import { ExternalLink, Shield } from 'lucide-react'
import { useState } from 'react'
import { useSnapshot } from '@/lib/query-hooks/snapshot'
import { useTrustCenterStatus } from '@/lib/query-hooks/trust-center-status'
import { TrustCenterStatusRow } from './trust-center-status-row'

export const OVERVIEW_URL_CARD_WIDTH = 'w-[550px] shrink-0'

interface LivePreviewProps {
  trustCenterId: string
  publicUrl: string
  isPublicUrlVerified: boolean
  updatedAt: string
}

export const LivePreview = ({ trustCenterId, publicUrl, isPublicUrlVerified, updatedAt }: LivePreviewProps) => {
  const normalizedUrl = normalizeUrl(publicUrl)
  const [showModal, setShowModal] = useState(false)

  const { data, isLoading: snapshotLoading } = useSnapshot({ url: isPublicUrlVerified ? normalizedUrl : '' })
  const snapshot = isPublicUrlVerified ? data : undefined
  const status = useTrustCenterStatus({ trustCenterId, publicUrl, isPublicUrlVerified })
  const canOpenSite = isPublicUrlVerified && (status === 'LIVE' || status === 'UNKNOWN')

  return (
    <Card className={OVERVIEW_URL_CARD_WIDTH}>
      <CardContent className="flex flex-col gap-2">
        <CardTitle className="p-0">Live Preview</CardTitle>
        <div className="flex flex-col rounded-md h-[185px] border border-border">
          <div className="flex items-center p-3 gap-3 h-[41px] border-b border-border">
            <div className="flex gap-2">
              <div className="w-2.5 h-2.5 rounded-full bg-trust-center-red-dot" />
              <div className="w-2.5 h-2.5 rounded-full bg-tasks" />
              <div className="w-2.5 h-2.5 rounded-full bg-trust-center-green-dot" />
            </div>
            <div className="flex-1 pl-2 rounded-md h-6 bg-background text-trust-center-text">{normalizedUrl || 'domain not available'}</div>
          </div>
          <div className="flex-1 gap-2 flex flex-col items-center justify-center h-full">
            {snapshotLoading ? (
              <div className="w-full h-[140px] flex flex-col items-center justify-center bg-muted border rounded-b-md animate-pulse">
                <Shield size={40} className="text-muted-foreground opacity-50" />
                <div className="text-sm text-muted-foreground mt-2">Loading...</div>
              </div>
            ) : snapshot?.data?.image ? (
              <>
                <div className="w-full h-[140px] overflow-hidden rounded-b-md border">
                  <button type="button" className="w-full cursor-zoom-in bg-transparent" onClick={() => setShowModal(true)}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={`data:image/png;base64,${snapshot.data.image}`} alt="Live site preview" className="w-full h-auto object-top object-cover" />
                  </button>
                </div>
                {showModal && (
                  <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-70" {...activatable(() => setShowModal(false))}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={`data:image/png;base64,${snapshot.data.image}`} alt="Zoomed live site preview" className="rounded-md max-h-[90vh] max-w-[90vw] border-2 border-white shadow-lg" />
                  </div>
                )}
              </>
            ) : (
              <div className="flex flex-col items-center justify-center text-center gap-2">
                <Shield size={48} className="text-muted-foreground" />
                <p className="text-sm text-muted-foreground">Snapshot not available</p>
              </div>
            )}
          </div>
        </div>
        <div className="flex justify-between">
          <p className="text-trust-center-text">Last published</p>
          <p>{formatDate(updatedAt)}</p>
        </div>
        <TrustCenterStatusRow status={status} />
        {canOpenSite ? (
          <Button asChild variant="secondary" iconPosition="left" icon={<ExternalLink />} className="w-full">
            <a href={normalizedUrl} rel="noopener noreferrer" target="_blank">
              View live site
            </a>
          </Button>
        ) : (
          <Button disabled variant="secondary" iconPosition="left" icon={<ExternalLink />} className="w-full">
            View live site
          </Button>
        )}
      </CardContent>
    </Card>
  )
}
