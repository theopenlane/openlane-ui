'use client'

import { Building2 } from 'lucide-react'
import { Label } from '@theopenlane/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@theopenlane/ui/select'
import Skeleton from '@/components/shared/skeleton/skeleton'

export type ConsentOrganization = { id: string; name: string }

const LABEL_ID = 'oauth-consent-organization-label'

type OrganizationFieldProps = {
  organizations: ConsentOrganization[]
  currentOrgId?: string
  isLoading: boolean
  disabled: boolean
  onChange: (organizationId: string) => void
}

const OrganizationName: React.FC<{ name?: string }> = ({ name }) => (
  <span className="flex min-w-0 items-center gap-2">
    <Building2 size={16} className="shrink-0 text-muted-foreground" aria-hidden />
    <span className="truncate">{name}</span>
  </span>
)

export const OrganizationField: React.FC<OrganizationFieldProps> = ({ organizations, currentOrgId, isLoading, disabled, onChange }) => {
  const current = organizations.find((organization) => organization.id === currentOrgId)

  const renderField = () => {
    if (isLoading) return <Skeleton className="h-10 w-full rounded-md" />

    if (organizations.length <= 1) {
      return (
        <div className="flex h-10 items-center rounded-md border border-border px-3 text-sm" data-testid="oauth-consent-organization">
          <OrganizationName name={current?.name ?? currentOrgId} />
        </div>
      )
    }

    return (
      <Select value={currentOrgId} onValueChange={onChange} disabled={disabled}>
        <SelectTrigger id="oauth-consent-organization" aria-labelledby={LABEL_ID}>
          <OrganizationName name={current?.name ?? currentOrgId} />
        </SelectTrigger>
        <SelectContent>
          {organizations.map((organization) => (
            <SelectItem key={organization.id} value={organization.id}>
              {organization.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    )
  }

  return (
    <div className="flex flex-col gap-2">
      <Label id={LABEL_ID} className="text-sm font-medium">
        Organization
      </Label>
      {renderField()}
    </div>
  )
}
