import { ControlHoverCard } from '@/components/shared/control-tooltip/control-tooltip'
import { Link } from '@/components/shared/link/link'
import { type TLinkedControlRow } from './linked-control-groups'

type TLinkedControlRefProps = {
  row: TLinkedControlRow
}

export const LinkedControlRef = ({ row }: TLinkedControlRefProps) =>
  row.href ? (
    <ControlHoverCard id={row.id} isSubcontrol={row.isSubcontrol}>
      <Link href={row.href} className="shrink-0 whitespace-nowrap">
        {row.refCode}
      </Link>
    </ControlHoverCard>
  ) : (
    <ControlHoverCard id={row.id} isSubcontrol={row.isSubcontrol} header={row.unlinkedReason}>
      <span className="shrink-0 cursor-default whitespace-nowrap text-muted-foreground">{row.refCode}</span>
    </ControlHoverCard>
  )
