import { type TTrustCenterStatus } from '@/types/trust-center-status'
import { cn } from '@theopenlane/ui/lib/utils'

type TStatusDisplay = {
  label: string
  dotClassName: string
  textClassName: string
  description?: string
}

const CHECKING_DISPLAY: TStatusDisplay = { label: 'Checking...', dotClassName: 'bg-muted-foreground', textClassName: 'text-muted-foreground' }

const STATUS_DISPLAY: Record<TTrustCenterStatus, TStatusDisplay> = {
  LIVE: { label: 'Live', dotClassName: 'bg-trust-center-green-dot', textClassName: 'text-trust-center-green-dot' },
  NOT_LIVE: {
    label: 'Not live',
    dotClassName: 'bg-trust-center-red-dot',
    textClassName: 'text-trust-center-red-dot',
    description: "This address doesn't open your trust center.",
  },
  PENDING: {
    label: 'Pending',
    dotClassName: 'bg-warning',
    textClassName: 'text-warning',
    description: "Your domain isn't verified yet. Finish the DNS setup in Domain settings.",
  },
  UNKNOWN: {
    label: "Couldn't check",
    dotClassName: 'bg-muted-foreground',
    textClassName: 'text-muted-foreground',
    description: "We couldn't reach this address. It may still work.",
  },
}

export const TrustCenterStatusRow = ({ status }: { status: TTrustCenterStatus | undefined }) => {
  const { label, dotClassName, textClassName, description } = status ? STATUS_DISPLAY[status] : CHECKING_DISPLAY

  return (
    <div role="status" className="flex flex-col gap-1">
      <div className="flex justify-between">
        <p className="text-trust-center-text">Status</p>
        <div className="flex flex-row items-center gap-2">
          <div className={cn('w-2.5 h-2.5 rounded-full', dotClassName)} />
          <div className={textClassName}>{label}</div>
        </div>
      </div>
      {description && <p className="text-sm text-muted-foreground">{description}</p>}
    </div>
  )
}
