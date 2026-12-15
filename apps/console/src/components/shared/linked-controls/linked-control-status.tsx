import { Badge } from '@theopenlane/ui/badge'
import { getEnumLabel } from '@/components/shared/enum-mapper/common-enum'
import { getControlStatusStyle } from '@/components/shared/enum-mapper/control-enum'
import { type TLinkedControlRow } from './linked-control-groups'

type TLinkedControlStatusProps = {
  status: TLinkedControlRow['status']
}

export const LinkedControlStatus = ({ status }: TLinkedControlStatusProps) => {
  if (!status) return '-'

  const style = getControlStatusStyle(status)

  return (
    <Badge variant="outline" className="whitespace-nowrap" style={{ ...style, borderColor: style.backgroundColor }}>
      {getEnumLabel(status)}
    </Badge>
  )
}
