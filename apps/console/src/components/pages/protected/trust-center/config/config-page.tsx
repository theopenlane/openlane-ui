'use client'

import { use, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { type UpdateTrustCenterSettingInput } from '@repo/codegen/src/schema'
import { ObjectTypes } from '@repo/codegen/src/type-names'
import { Card, CardContent } from '@theopenlane/ui/cardpanel'
import { PageHeading } from '@theopenlane/ui/page-heading'
import { Callout } from '@/components/shared/callout/callout'
import { Link } from '@/components/shared/link/link'
import { TRUST_CENTER_FEDRAMP_REQUIREMENTS_DOCS_URL } from '@/constants/docs'
import { canEdit } from '@/lib/authz/utils'
import { useGetTrustCenter } from '@/lib/graphql-hooks/trust-center'
import { useAccountRoles } from '@/lib/query-hooks/permissions'
import { BreadcrumbContext } from '@/providers/BreadcrumbContext'
import { useHandleUpdateSetting } from '../branding/helpers/useHandleUpdateSetting'
import { readAccessApprovalRules, resolveAutoApprovalRules } from '../NDAs/auto-approval-rules'
import { NdaAutoApprovalSettings } from '../NDAs/components/nda-auto-approval-settings'
import { NdaSwitchRow } from '../NDAs/components/nda-switch-row'
import { TrustCenterSkeleton } from '../skeleton/trust-center-skeleton'

const ConfigPage: React.FC = () => {
  const { setCrumbs } = use(BreadcrumbContext)
  const { trustCenter, isLoading } = useGetTrustCenter()
  const { updateTrustCenterSetting, isPending: isUpdatingSetting } = useHandleUpdateSetting()
  const { data: session } = useSession()
  const { data: tcPermission } = useAccountRoles(ObjectTypes.TRUST_CENTER, trustCenter?.id)

  const canEditTc = canEdit(tcPermission?.roles, session)
  const trustCenterSetting = trustCenter?.setting
  const ndaApprovalRequired = !!trustCenterSetting?.ndaApprovalRequired
  const accessApprovalRules = readAccessApprovalRules(trustCenterSetting)
  const cannotEditSetting = !trustCenterSetting?.id || !canEditTc
  const isSettingLocked = cannotEditSetting || isUpdatingSetting

  const handleUpdateSetting = async (input: UpdateTrustCenterSettingInput) => {
    if (!trustCenterSetting?.id) return false
    return !!(await updateTrustCenterSetting({ id: trustCenterSetting.id, input }))
  }

  const approvalCallout = (() => {
    if (!ndaApprovalRequired) return { variant: 'info' as const, text: 'Approval required: OFF — Auto-send NDA immediately upon request' }
    if (!trustCenterSetting?.enableAutoApproval) return { variant: 'info' as const, text: 'Approval requests will appear in the Needs Approval queue.' }
    if (!resolveAutoApprovalRules(trustCenterSetting).manualApprovalOnFailure) {
      return { variant: 'warning' as const, text: 'Requests that do not match an automatic approval rule are declined without manual review.' }
    }
    return { variant: 'info' as const, text: 'Automatic approval rules will be applied to incoming NDA requests.' }
  })()

  useEffect(() => {
    setCrumbs([
      { label: 'Home', href: '/dashboard' },
      { label: 'Trust Center', href: '/trust-center/overview' },
      { label: 'Config', href: '/trust-center/config' },
    ])
  }, [setCrumbs])

  if (isLoading) return <TrustCenterSkeleton />

  return (
    <div className="flex w-full min-w-0 justify-center py-8">
      <div className="grid w-full min-w-0 max-w-300 gap-4 px-6">
        <div>
          <PageHeading heading="Config" />
          <p className="mt-2 text-sm text-muted-foreground">These settings apply to your live trust center as soon as you change them. They are not part of Preview and Publish.</p>
        </div>

        <div className="mt-4">
          <h3 className="text-lg font-medium">Access Rules</h3>
          <Card className="mt-3">
            <CardContent className="space-y-4">
              <NdaSwitchRow
                label="Require approval before NDA signing"
                description="When enabled, users must be approved before receiving the NDA signing link."
                checked={ndaApprovalRequired}
                onCheckedChange={(checked) => void handleUpdateSetting({ ndaApprovalRequired: checked })}
                disabled={isSettingLocked}
              />
              {ndaApprovalRequired && <NdaAutoApprovalSettings setting={trustCenterSetting} readOnly={cannotEditSetting} isSaving={isUpdatingSetting} onUpdate={handleUpdateSetting} />}
              <NdaSwitchRow
                label="Approve federal agency requests"
                description={
                  <>
                    Openlane matches each request against the list of federal agency domains FedRAMP publishes. A person whose verified email address is on that list gets access without your approval
                    or a signed NDA, so agency reviewers are not left waiting.{' '}
                    <Link href={`${TRUST_CENTER_FEDRAMP_REQUIREMENTS_DOCS_URL}#uninterrupted-sharing`} newTab>
                      How uninterrupted sharing works
                    </Link>
                  </>
                }
                checked={!!accessApprovalRules.approveFederalDomains}
                onCheckedChange={(checked) => void handleUpdateSetting({ accessApprovalRules: { ...accessApprovalRules, approveFederalDomains: checked } })}
                disabled={isSettingLocked}
              />
              <Callout variant={approvalCallout.variant} compact>
                {approvalCallout.text}
              </Callout>
            </CardContent>
          </Card>
        </div>

        <div className="mt-4">
          <h3 className="text-lg font-medium">FedRAMP</h3>
          <Card className="mt-3">
            <CardContent className="space-y-4">
              <NdaSwitchRow
                label="FedRAMP compatibility checks"
                description="Compare your Company and Services settings with the schema FedRAMP publishes and show what is missing or needs a different format."
                checked={!!trustCenterSetting?.fedrampChecksEnabled}
                onCheckedChange={(checked) => void handleUpdateSetting({ fedrampChecksEnabled: checked })}
                disabled={isSettingLocked}
              />
              <NdaSwitchRow
                label="Programmatic access to documents"
                description={
                  <>
                    Let a person with approved document access create an API token on your trust center and read the documents they can open through the API. Protected documents stay behind the same
                    access rules, and every request is recorded as an access event.{' '}
                    <Link href={`${TRUST_CENTER_FEDRAMP_REQUIREMENTS_DOCS_URL}#programmatic-access`} newTab>
                      How programmatic access meets FedRAMP requirements
                    </Link>
                  </>
                }
                checked={!!trustCenterSetting?.apiAccessEnabled}
                onCheckedChange={(checked) => void handleUpdateSetting({ apiAccessEnabled: checked })}
                disabled={isSettingLocked}
              />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}

export default ConfigPage
