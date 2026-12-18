import React from 'react'
import { InfoIcon } from 'lucide-react'
import { SystemTooltip } from '@theopenlane/ui/system-tooltip'
import { EmptyValue } from '@/components/shared/empty-value/empty-value'

type TPropertyRowProps = {
  icon?: React.ReactNode
  label: string
  labelId?: string
  tooltip?: string
  valueRef?: React.Ref<HTMLDivElement>
  children?: React.ReactNode
}

const PROPERTY_ROW_FRAME_CLASS_NAME = 'items-start gap-x-3 narrow-rail:rail-row-stacked border-b border-border pb-3'

export const PROPERTY_ROW_CLASS_NAME = `grid grid-cols-[160px_1fr] ${PROPERTY_ROW_FRAME_CLASS_NAME}`

const isEmptyChild = (children: React.ReactNode) => children === null || children === undefined || children === ''

export const PropertyRow: React.FC<TPropertyRowProps> = ({ icon, label, labelId, tooltip, valueRef, children }) => (
  <div className={`flex flex-wrap gap-y-1 narrow-rail:flex-nowrap ${PROPERTY_ROW_FRAME_CLASS_NAME}`}>
    <div className="flex w-40 shrink-0 items-start gap-2">
      {icon && <div className="pt-0.5">{icon}</div>}
      <div id={labelId} className="text-sm">
        {label}
      </div>
      {tooltip && <SystemTooltip icon={<InfoIcon size={14} className="mx-1 mt-1 shrink-0 cursor-help" />} content={tooltip} portal />}
    </div>
    <div ref={valueRef} className="group relative min-w-[min(100%,8rem)] flex-1 text-sm break-words">
      {isEmptyChild(children) ? <EmptyValue /> : children}
    </div>
  </div>
)
