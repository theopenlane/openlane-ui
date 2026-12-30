'use client'

import React, { useEffect, useState, use } from 'react'
import { useOrganization } from '@/hooks/useOrganization'
import { useGetOrganizationSetting, useUpdateOrganizationSetting } from '@/lib/graphql-hooks/organization'
import { useNotification } from '@/hooks/useNotification'
import { useQueryClient } from '@tanstack/react-query'
import { BreadcrumbContext } from '@/providers/BreadcrumbContext'
import { parseErrorMessage } from '@/utils/graphQlErrorMatcher'
import { Badge } from '@theopenlane/ui/badge'
import { Button } from '@theopenlane/ui/button'
import { type UpdateOrganizationSettingInput } from '@repo/codegen/src/schema'
import { isValidDomain } from '@/utils/strings'
import { DomainListEditor } from '@/components/shared/domain-list-editor/domain-list-editor'
import { Lock, UserCheck } from 'lucide-react'

const AllowedDomains = () => {
  const { currentOrgId } = useOrganization()
  const { data, isLoading } = useGetOrganizationSetting(currentOrgId)
  const { mutateAsync: update, isPending } = useUpdateOrganizationSetting()
  const { successNotification, errorNotification } = useNotification()
  const [newDomain, setNewDomain] = useState('')
  const [inputError, setInputError] = useState<string | null>(null)
  const queryClient = useQueryClient()
  const { setCrumbs } = use(BreadcrumbContext)

  const settingId = data?.organization?.setting?.id
  const domains = data?.organization?.setting?.allowedEmailDomains ?? []
  const exemptDomains = data?.organization?.setting?.ssoExemptDomains ?? []
  const allowAutoJoin = !!data?.organization?.setting?.allowMatchingDomainsAutojoin

  const updateSetting = async (input: UpdateOrganizationSettingInput, successMsg = 'Settings saved successfully.') => {
    if (!settingId) return
    try {
      await update({
        updateOrganizationSettingId: settingId,
        input,
      })
      await queryClient.invalidateQueries({ queryKey: ['organizationSetting', currentOrgId] })
      successNotification({ title: 'Success', description: successMsg })
    } catch (error) {
      errorNotification({ title: 'Error', description: parseErrorMessage(error) })
    }
  }

  const saveChanges = async () => {
    const trimmed = newDomain.trim().toLowerCase()
    if (!trimmed) return

    if (!isValidDomain(trimmed)) {
      setInputError(`"${trimmed}" is not a valid domain.`)
      return
    }

    if (domains.includes(trimmed)) {
      setInputError(`"${trimmed}" is already allowed.`)
      return
    }

    if (exemptDomains.includes(trimmed)) {
      setInputError(`"${trimmed}" is an SSO-exempt domain, so it can't also be an allowed domain. Remove it from SSO-exempt domains first.`)
      return
    }

    await updateSetting({ allowedEmailDomains: [...domains, trimmed] }, 'Allowed domains updated successfully.')
    setNewDomain('')
  }

  const removeDomain = async (domainToRemove: string) => {
    const remaining = domains.filter((d) => d !== domainToRemove)
    await updateSetting(remaining.length > 0 ? { allowedEmailDomains: remaining } : { clearAllowedEmailDomains: true }, 'Domain removed successfully.')
  }

  const onSwitchChange = async (checked: boolean) => {
    await updateSetting({ allowMatchingDomainsAutojoin: checked }, 'Requests to join setting updated successfully.')
  }

  useEffect(() => {
    setCrumbs([
      { label: 'Home', href: '/dashboard' },
      { label: 'Organization Settings', href: '/organization-settings/general-settings' },
      { label: 'Authentication', href: '/organization-settings/authentication' },
    ])
  }, [setCrumbs])

  if (isLoading) return <p className="text-sm text-muted">Loading allowed domains...</p>

  const domainCount = domains.length

  return (
    <div className="rounded-lg border bg-card p-6">
      <div className="flex items-start gap-4">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-muted">
          <UserCheck className="h-5 w-5 text-muted-foreground" />
        </div>
        <div className="flex-1">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1.5">
              <h3 className="font-semibold">Requests to Join</h3>
              <p className="text-sm text-muted-foreground">
                Let users with a verified email address on one of your allowed domains find this organization and ask to join it. Every request needs approval from an organization admin or owner.
                While this is disabled, no one can find this organization or ask to join it. It does not affect accounts created through SSO, which you control with Auto-provision accounts in the SSO
                section.
              </p>
              <Badge variant={allowAutoJoin ? 'green' : 'secondary'}>{allowAutoJoin ? '● Enabled' : '● Disabled'}</Badge>
            </div>
            <Button variant={allowAutoJoin ? 'destructive' : 'secondary'} onClick={() => onSwitchChange(!allowAutoJoin)} disabled={domainCount === 0 && !allowAutoJoin} className="shrink-0">
              <Lock className="h-4 w-4 mr-2" />
              {allowAutoJoin ? 'Disable Requests to Join' : 'Enable Requests to Join'}
            </Button>
          </div>

          <div className="mt-6 border-t pt-4">
            <div className="mb-3 space-y-0.5">
              <h4 className="text-sm font-medium">Allowed domains</h4>
              <p className="text-xs text-muted-foreground">Users with a verified email from these domains can ask to join once requests to join are enabled</p>
              {domainCount === 0 && <p className="text-xs text-muted-foreground">Add a domain below before enabling requests to join.</p>}
            </div>
            <DomainListEditor
              domains={domains}
              newDomain={newDomain}
              onNewDomainChange={(value) => {
                setNewDomain(value)
                if (inputError) setInputError(null)
              }}
              onAdd={saveChanges}
              onRemove={removeDomain}
              error={inputError}
              isPending={isPending}
              inputLabel="Allowed domain"
              addLabel="Add Domain"
            />
          </div>
        </div>
      </div>
    </div>
  )
}

export default AllowedDomains
