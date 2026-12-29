import React from 'react'
import { ShieldCheck } from 'lucide-react'

type TControlsEmptyStateProps = {
  title: string
  description: string
  children?: React.ReactNode
}

const ControlsEmptyState: React.FC<TControlsEmptyStateProps> = ({ title, description, children }) => (
  <div className="flex flex-col items-center justify-center py-24 text-center">
    <ShieldCheck size={48} className="mb-4" aria-hidden="true" />
    <h3 className="mb-2 text-xl font-semibold">{title}</h3>
    <p className="mb-6 max-w-md text-muted-foreground">{description}</p>
    {children && <div className="flex flex-wrap justify-center gap-3">{children}</div>}
  </div>
)

export default ControlsEmptyState
