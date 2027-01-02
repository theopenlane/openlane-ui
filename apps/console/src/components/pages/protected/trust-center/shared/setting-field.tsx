import { useId } from 'react'
import { FedrampInfo, FedrampIssues, fedrampAnchor, fedrampIssuesId } from './fedramp-guidance'

interface SettingFieldProps {
  label: string
  description?: React.ReactNode
  fedramp?: string
  children: React.ReactNode
}

export const SettingField = ({ label, description, fedramp, children }: SettingFieldProps) => {
  const labelId = useId()

  return (
    <div id={fedramp && fedrampAnchor(fedramp)} className="flex scroll-mt-40 flex-col gap-3">
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-1.5">
          <p id={labelId} className="text-base font-medium">
            {label}
          </p>
          {fedramp && <FedrampInfo field={fedramp} label={label} />}
        </div>
        {description && <p className="text-sm text-inverted-muted-foreground">{description}</p>}
      </div>
      {fedramp ? (
        <div role="group" aria-labelledby={labelId} aria-describedby={fedrampIssuesId(fedramp)} className="flex flex-col gap-3">
          {children}
          <FedrampIssues field={fedramp} />
        </div>
      ) : (
        children
      )}
    </div>
  )
}

export const SettingValue = ({ value }: { value?: string | null }) => (
  <div className="py-2">
    <p className="text-sm text-foreground wrap-break-word">{value || <span className="text-muted-foreground italic">No information provided</span>}</p>
  </div>
)
