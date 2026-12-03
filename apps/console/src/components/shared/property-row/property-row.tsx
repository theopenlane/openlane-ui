import React from 'react'

type TPropertyRowProps = {
  icon?: React.ReactNode
  label: string
  children: React.ReactNode
}

export const PROPERTY_ROW_CLASS_NAME = 'grid grid-cols-[160px_1fr] items-start gap-x-3 narrow-rail:rail-row-stacked border-b border-border pb-3'

export const PropertyRow: React.FC<TPropertyRowProps> = ({ icon, label, children }) => (
  <div className={PROPERTY_ROW_CLASS_NAME}>
    <div className="flex items-start gap-2">
      {icon && <div className="pt-0.5">{icon}</div>}
      <div className="text-sm">{label}</div>
    </div>
    <div className="group relative min-w-0 text-sm break-words">{children}</div>
  </div>
)
