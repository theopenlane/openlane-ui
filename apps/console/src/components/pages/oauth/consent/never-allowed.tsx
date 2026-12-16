import { Lock } from 'lucide-react'

export const NeverAllowed: React.FC = () => (
  <div className="flex items-center gap-3 border-t border-border px-4 py-3 text-sm text-muted-foreground">
    <Lock size={16} className="shrink-0" aria-hidden />
    Can never change credentials, members, or organization settings
  </div>
)
