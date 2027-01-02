'use client'

import { createContext, use, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useWatch } from 'react-hook-form'
import { CircleAlert, Info } from 'lucide-react'
import { Button } from '@theopenlane/ui/button'
import { Label } from '@theopenlane/ui/label'
import { SystemTooltip } from '@theopenlane/ui/system-tooltip'
import { Callout } from '@/components/shared/callout/callout'
import { Link } from '@/components/shared/link/link'
import { TRUST_CENTER_FEDRAMP_DATA_DOCS_URL } from '@/constants/docs'
import { type TGuidanceInfo, type TGuidanceIssue } from '@/lib/fedramp/guidance'
import { type TSettingSectionProps } from './setting-section-page'

type TFedrampGuidance = {
  issues: TGuidanceIssue[]
  isReadOnly: boolean
  describe: (field: string) => TGuidanceInfo | null
}

const FedrampGuidanceContext = createContext<TFedrampGuidance | null>(null)

const loadOverviewGuidance = async () => (await import('@/lib/fedramp/certification-package-overview')).overviewGuidance

export const fedrampAnchor = (field: string) => `fedramp-${field.replaceAll('.', '-')}`

export const fedrampIssuesId = (field: string) => `${fedrampAnchor(field)}-guidance`

export const FedrampGuidanceProvider = ({ isReadOnly, setting, previewSetting, children }: TSettingSectionProps & { children: React.ReactNode }) => {
  const values = useWatch()
  const isEnabled = !!setting.fedrampChecksEnabled
  const { data: overviewGuidance } = useQuery({ queryKey: ['fedrampOverviewGuidance'], queryFn: loadOverviewGuidance, enabled: isEnabled, staleTime: Infinity })
  const guidance = useMemo<TFedrampGuidance | null>(() => {
    if (!isEnabled || !overviewGuidance) return null

    return {
      issues: overviewGuidance.evaluate(isReadOnly ? setting : { ...previewSetting, ...values, serviceOverview: values.overview ?? previewSetting?.serviceOverview }),
      isReadOnly,
      describe: overviewGuidance.describe,
    }
  }, [isEnabled, overviewGuidance, isReadOnly, setting, previewSetting, values])

  return <FedrampGuidanceContext value={guidance}>{children}</FedrampGuidanceContext>
}

const requirement = ({ required, within }: TGuidanceInfo) => {
  if (!required) return 'FedRAMP does not require this value.'
  return within ? `FedRAMP requires this value whenever you provide: ${within}.` : 'FedRAMP requires this value.'
}

export const FedrampInfo = ({ field, label }: { field: string; label: string }) => {
  const info = use(FedrampGuidanceContext)?.describe(field)
  if (!info) return null

  return (
    <SystemTooltip
      portal
      icon={
        <Button type="button" variant="icon" aria-label={`How FedRAMP uses ${label}`} className="size-auto shrink-0 rounded-sm p-0 text-muted-foreground">
          <Info size={14} aria-hidden />
        </Button>
      }
      content={
        <div className="flex flex-col gap-1.5 text-left">
          <p className="font-medium">FedRAMP field: {info.title}</p>
          {info.description && <p>{info.description}</p>}
          <p>{requirement(info)}</p>
        </div>
      }
    />
  )
}

export const FedrampLabel = ({ field, htmlFor, children }: { field: string; htmlFor?: string; children: string }) => (
  <div className="flex items-center gap-1.5">
    <Label id={htmlFor && `${htmlFor}-label`} htmlFor={htmlFor}>
      {children}
    </Label>
    <FedrampInfo field={field} label={children} />
  </div>
)

export const FedrampIssues = ({ field }: { field: string }) => {
  const issues = (use(FedrampGuidanceContext)?.issues ?? []).filter((issue) => issue.field === field)
  if (issues.length === 0) return null

  return (
    <ul id={fedrampIssuesId(field)} className="flex flex-col gap-1">
      {issues.map((issue) => (
        <li key={issue.message} className="flex items-start gap-1.5 text-xs text-warning-text">
          <CircleAlert size={14} className="mt-px shrink-0 text-warning" aria-hidden />
          {issue.message}
        </li>
      ))}
    </ul>
  )
}

const scrollToField = (field: string) => {
  const target = document.getElementById(fedrampAnchor(field)) ?? document.getElementById(fedrampAnchor(field.split('.')[0]))
  if (!target) return

  target.scrollIntoView({ block: 'start' })
  target.querySelector<HTMLElement>('input, textarea, [role="combobox"]')?.focus({ preventScroll: true })
}

export const FedrampReadiness = ({ href }: { href: string }) => {
  const guidance = use(FedrampGuidanceContext)
  const docsLink = (
    <Link href={TRUST_CENTER_FEDRAMP_DATA_DOCS_URL} newTab>
      How these fields become your FedRAMP certification data
    </Link>
  )

  if (!guidance) return null

  const { issues, isReadOnly } = guidance

  if (issues.length === 0) {
    return (
      <Callout variant="success" title="FedRAMP readiness" compact>
        <p>Nothing is missing. These values conform to the FedRAMP Certification Package Overview schema.</p>
        <p className="mt-1">{docsLink}</p>
      </Callout>
    )
  }

  return (
    <Callout variant="warning" title="FedRAMP readiness" compact>
      <p>
        You need these values only if your trust center is meant to meet FedRAMP requirements.{' '}
        {isReadOnly
          ? 'Until you publish them, the document on your live trust center does not conform to the FedRAMP schema.'
          : 'If you publish without them, the document on your trust center will not conform to the FedRAMP schema.'}{' '}
        You can save and publish without them.
      </p>
      <ul className="mt-3 grid grid-cols-1 gap-x-6 gap-y-1 sm:grid-cols-2">
        {issues.map((issue) => (
          <li key={`${issue.field}-${issue.message}`}>
            {issue.href === href ? (
              <Link
                href={`#${fedrampAnchor(issue.field)}`}
                onClick={(event) => {
                  event.preventDefault()
                  scrollToField(issue.field)
                }}
              >
                {issue.label}
              </Link>
            ) : (
              <Link href={`${issue.href}#${fedrampAnchor(issue.field)}`}>{issue.label}</Link>
            )}
            <span className="text-muted-foreground">
              {issue.kind === 'missing' ? ' is missing' : ' needs a different format'}
              {issue.href !== href && ` (${issue.page} page)`}
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-3">{docsLink}</p>
    </Callout>
  )
}
