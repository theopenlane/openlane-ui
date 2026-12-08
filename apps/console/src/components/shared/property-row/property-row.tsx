import React from 'react'

type TPropertyRowProps = {
  icon?: React.ReactNode
  label: string
  children: React.ReactNode
}

const PROPERTY_ROW_FRAME_CLASS_NAME = 'items-start gap-x-3 narrow-rail:rail-row-stacked border-b border-border pb-3'

export const PROPERTY_ROW_CLASS_NAME = `grid grid-cols-[160px_1fr] ${PROPERTY_ROW_FRAME_CLASS_NAME}`

export const PropertyRow: React.FC<TPropertyRowProps> = ({ icon, label, children }) => (
  <div className={`flex flex-wrap gap-y-1 ${PROPERTY_ROW_FRAME_CLASS_NAME}`}>
    <div className="flex w-40 shrink-0 items-start gap-2">
      {icon && <div className="pt-0.5">{icon}</div>}
      <div className="text-sm">{label}</div>
    </div>
    <div className="group relative min-w-[min(100%,8rem)] flex-1 text-sm break-words">{children}</div>
  </div>
)
