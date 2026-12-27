import { Check, Pencil, X, type LucideIcon } from 'lucide-react'
import { cn } from '@theopenlane/ui/lib/utils'
import { type TAccessDecision } from './access-review-decisions'

type TDecisionMeta = { label: string; pastLabel: string; icon: LucideIcon; textClassName: string; selectedClassName: string }

export const DECISION_META: Record<TAccessDecision, TDecisionMeta> = {
  KEEP: { label: 'Keep', pastLabel: 'kept', icon: Check, textClassName: 'text-success', selectedClassName: 'border-success/40 bg-success/15 text-success' },
  REMOVE: { label: 'Remove', pastLabel: 'removed', icon: X, textClassName: 'text-destructive', selectedClassName: 'border-destructive/40 bg-destructive/15 text-destructive' },
  CHANGE: { label: 'Change', pastLabel: 'changed', icon: Pencil, textClassName: 'text-info', selectedClassName: 'border-info/40 bg-info/15 text-info' },
}

export const DecisionLabel = ({ decision, children, className }: { decision: TAccessDecision; children?: React.ReactNode; className?: string }) => {
  const { label, icon: Icon, textClassName } = DECISION_META[decision]
  return (
    <span className={cn('inline-flex items-center gap-1.5', className)}>
      <Icon size={14} className={textClassName} aria-hidden />
      {children ?? label}
    </span>
  )
}
