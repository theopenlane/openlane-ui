'use client'

import Image from 'next/image'
import { useSearchParams, useRouter, usePathname } from 'next/navigation'
import { Input } from '@theopenlane/ui/input'
import { useForm } from 'react-hook-form'
import { orClear, useDirtyInput, type TFieldMappers } from '@/hooks/useDirtyInput'
import { zodResolver } from '@hookform/resolvers/zod'
import { Form, FormItem, FormField, FormControl, FormMessage } from '@theopenlane/ui/form'
import { z } from 'zod'
import { Button } from '@theopenlane/ui/button'
import { useEffect, useState } from 'react'
import { RESET_SUCCESS_STATE_MS } from '@/constants'
import { useOrganization } from '@/hooks/useOrganization'
import { useUpdateOrganizationSetting, useGetOrganizationSetting } from '@/lib/graphql-hooks/organization'
import { useQueryClient } from '@tanstack/react-query'
import { useNotification } from '@/hooks/useNotification'
import { parseErrorMessage } from '@/utils/graphQlErrorMatcher'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@theopenlane/ui/select'
import { Label } from '@theopenlane/ui/label'
import { OrganizationSettingSsoProvider, type OrganizationSetting, type UpdateOrganizationSettingInput } from '@repo/codegen/src/schema'
import { Card, CardContent } from '@theopenlane/ui/cardpanel'
import { Badge } from '@theopenlane/ui/badge'
import { ConfirmationDialog } from '@theopenlane/ui/confirmation-dialog'
import { Check, Copy, Info, MoreHorizontal, Pencil, RefreshCw, Shield } from 'lucide-react'
import { Callout } from '@/components/shared/callout/callout'
import { DismissButton } from '@/components/shared/docs-help/suggestion-card'
import { siteUrl } from '@repo/dally/auth'
import { SaveButton } from '@/components/shared/save-button/save-button'
import { CancelButton } from '@/components/shared/cancel-button.tsx/cancel-button'
import Link from 'next/link'
import { SSOInfoSlideOut } from '@/components/shared/sso-info-slide-out/sso-info-slide-out'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@theopenlane/ui/dropdown-menu'
import { SSO_PROVIDER_DEFAULT_DISCOVERY_ENDPOINTS, SSO_PROVIDER_LOGOS, SSO_PROVIDER_NAMES } from '@/components/shared/enum-mapper/sso-provider-enum'
import { getEnumLabel } from '@/components/shared/enum-mapper/common-enum'
import { isValidDomain } from '@/utils/strings'
import { DomainListEditor } from '@/components/shared/domain-list-editor/domain-list-editor'
import { Switch } from '@theopenlane/ui/switch'
import { startSsoRedirect } from '@/lib/auth/utils/sso-intent'
import { isSsoCallbackError, type SsoCallbackError } from '@/lib/auth/utils/sso-callback-error'

type viewMode = 'overview' | 'edit'

const SSO_ERROR_MESSAGES: Record<SsoCallbackError, string> = {
  sso_signin_failed: 'SSO sign-in failed',
  sso_callback_failed: 'SSO callback failed',
  sso_callback_error: 'SSO callback error occurred',
  missing_oauth_params: 'The identity provider did not return the expected authorization details',
  missing_organization_id: 'The verification session expired before your identity provider responded',
}

const ssoErrorLabel = (error?: string | null): string => (isSsoCallbackError(error) ? SSO_ERROR_MESSAGES[error] : 'The connection could not be verified')

const providerLabel = (provider: string): string => SSO_PROVIDER_NAMES[provider as OrganizationSettingSsoProvider] ?? getEnumLabel(provider)

const StatusAlert = ({ variant, message, onClose }: { variant: 'warning' | 'success' | 'danger'; message: string; onClose: () => void }) => (
  <Callout role="alert" variant={variant} compact className="mb-4" contentClassName="font-medium" action={<DismissButton onClick={onClose} label="Dismiss alert" tooltip="Dismiss" />}>
    {message}
  </Callout>
)

const SSOOverview = ({
  setting,
  slugName,
  onEdit,
  onRemove,
  showRemoveDialog,
  setShowRemoveDialog,
  onTestSSO,
  isTestingSSO,
  onToggleEnforcement,
  isTogglingEnforcement,
  hideHeader,
  defaultShowDetails,
}: {
  setting: OrganizationSetting | undefined
  slugName?: string | null
  onEdit: () => void
  onRemove: () => void
  showRemoveDialog: boolean
  setShowRemoveDialog: (show: boolean) => void
  onTestSSO: () => void
  isTestingSSO: boolean
  onToggleEnforcement: (enforced: boolean) => void
  isTogglingEnforcement: boolean
  hideHeader?: boolean
  defaultShowDetails?: boolean
}) => {
  const isSSOConfigured = setting?.identityProvider && setting.identityProvider !== 'NONE'
  const providerLogo = SSO_PROVIDER_LOGOS[setting?.identityProvider as OrganizationSettingSsoProvider]
  const [copied, setCopied] = useState(false)
  const [showDetails, setShowDetails] = useState(defaultShowDetails ?? false)
  const shareableUrl = slugName ? `${siteUrl}/orgs/${slugName}/sso` : ''

  const handleCopyShareableUrl = () => {
    if (!shareableUrl) return
    navigator.clipboard.writeText(shareableUrl)
    setCopied(true)
    setTimeout(() => setCopied(false), RESET_SUCCESS_STATE_MS)
  }

  return (
    <div className="space-y-4">
      {!hideHeader && (
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-medium">SSO Configuration</h3>
            <p className="text-sm text-muted-foreground">{isSSOConfigured ? 'Single Sign-On is configured for your organization' : 'No SSO provider configured yet'}</p>
          </div>
          <div className="flex gap-2">
            {isSSOConfigured && !setting?.identityProviderAuthTested && (
              <Button variant="filled" size="sm" onClick={onTestSSO} loading={isTestingSSO} disabled={isTestingSSO} className="bg-orange-600 hover:bg-orange-700 text-white">
                {isTestingSSO ? 'Testing...' : 'Verify SSO connection'}
              </Button>
            )}
            {isSSOConfigured && setting?.identityProviderAuthTested && (
              <Button
                variant={setting.identityProviderLoginEnforced ? 'destructive' : 'primary'}
                size="sm"
                onClick={() => onToggleEnforcement(!setting.identityProviderLoginEnforced)}
                loading={isTogglingEnforcement}
                disabled={isTogglingEnforcement}
              >
                {setting.identityProviderLoginEnforced ? 'Remove Enforcement' : 'Enforce SSO'}
              </Button>
            )}
            {isSSOConfigured && !setting?.identityProviderLoginEnforced && (
              <Button variant="destructive" size="sm" onClick={() => setShowRemoveDialog(true)}>
                Remove SSO
              </Button>
            )}
            {isSSOConfigured ? (
              <DropdownMenu modal={false}>
                <DropdownMenuTrigger asChild>
                  <Button variant="secondary" aria-label="SSO actions" size="sm" className="h-8 w-8 p-0">
                    <MoreHorizontal className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onSelect={onEdit}>
                    <Pencil className="h-4 w-4 mr-2" /> Edit Configuration
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={onTestSSO} disabled={isTestingSSO}>
                    <RefreshCw className="h-4 w-4 mr-2" /> {isTestingSSO ? 'Testing...' : 'Re-test Connection'}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Button variant="secondary" onClick={onEdit}>
                Configure SSO
              </Button>
            )}
          </div>
        </div>
      )}

      {isSSOConfigured && (
        <div>
          <button type="button" onClick={() => setShowDetails((v) => !v)} className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1 mb-2">
            {showDetails ? '▲ Hide details' : '▼ Show details'}
          </button>
          {showDetails && (
            <Card>
              <CardContent className="pt-4">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-muted-foreground">Provider</span>
                    <div className="flex items-center gap-2">
                      {providerLogo && <Image src={providerLogo} width={20} height={20} alt="" className="object-contain" />}
                      <Badge variant="secondary">{providerLabel(setting.identityProvider ?? '')}</Badge>
                    </div>
                  </div>

                  {setting.oidcDiscoveryEndpoint && (
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-muted-foreground">Discovery Endpoint</span>
                      <span className="text-sm font-mono">{setting.oidcDiscoveryEndpoint}</span>
                    </div>
                  )}

                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-muted-foreground">SSO Enforcement</span>
                    <Badge variant={setting.identityProviderLoginEnforced ? 'blue' : 'secondary'}>{setting.identityProviderLoginEnforced ? 'Enforced for all members' : 'Not enforced'}</Badge>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-muted-foreground">Authentication Status</span>
                    <Badge variant={setting.identityProviderAuthTested ? 'green' : 'secondary'}>{setting.identityProviderAuthTested ? 'Tested' : 'Not tested'}</Badge>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {isSSOConfigured && shareableUrl && (
        <Card>
          <CardContent className="pt-4">
            <div className="space-y-2">
              <span className="text-sm font-medium text-muted-foreground">Shareable SSO URL</span>
              <p className="text-sm text-muted-foreground">Share this link so members can sign in to this organization through your identity provider.</p>
              <div className="flex items-center gap-2">
                <Input readOnly value={shareableUrl} className="font-mono text-xs" maxWidth />
                <Button variant="secondary" onClick={handleCopyShareableUrl} className="shrink-0 px-3">
                  {copied ? <Check className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <ConfirmationDialog
        open={showRemoveDialog}
        onOpenChange={setShowRemoveDialog}
        title="Remove SSO Configuration"
        description="Are you sure you want to remove the SSO configuration? This will disable single sign-on for your organization and users will need to use their regular login credentials."
        confirmationText="Remove SSO"
        confirmationTextVariant="destructive"
        onConfirm={onRemove}
      />
    </div>
  )
}

const IDENTITY_PROVIDER_OPTIONS = Object.values(OrganizationSettingSsoProvider).filter((provider) => provider !== OrganizationSettingSsoProvider.NONE)

const ssoFormSchema = (isSSOConfigured: boolean) =>
  z.object({
    identityProvider: z.enum(IDENTITY_PROVIDER_OPTIONS, { error: (issue) => (issue.input === undefined ? 'Identity provider is required' : undefined) }),
    identityProviderClientID: z.string().min(1, 'Client ID is required'),
    identityProviderClientSecret: isSSOConfigured ? z.string() : z.string().min(1, 'Client Secret is required'),
    oidcDiscoveryEndpoint: z.string().min(1, 'OIDC Discovery Endpoint is required').url('Enter a valid URL'),
  })

type TSSOFormData = z.infer<ReturnType<typeof ssoFormSchema>>

const SSO_UPDATE_FIELDS = {
  identityProvider: orClear('clearIdentityProvider'),
  identityProviderClientID: orClear('clearIdentityProviderClientID'),
  // the secret is write-only, so a blank field keeps the stored value
  identityProviderClientSecret: (value) => (value ? { identityProviderClientSecret: value } : {}),
  oidcDiscoveryEndpoint: orClear('clearOidcDiscoveryEndpoint'),
} satisfies TFieldMappers<TSSOFormData, UpdateOrganizationSettingInput>

const SSOPage = () => {
  const [isSuccess, setIsSuccess] = useState(false)
  const [viewMode, setViewMode] = useState<viewMode>('overview')
  const [showRemoveDialog, setShowRemoveDialog] = useState(false)
  const [isTestingSSO, setIsTestingSSO] = useState(false)
  const [showSSOTestedAlert, setShowSSOTestedAlert] = useState(false)
  const [showSSOErrorAlert, setShowSSOErrorAlert] = useState(false)
  const [ssoErrorMessage, setSSOErrorMessage] = useState('')
  const [exemptDomains, setExemptDomains] = useState<string[]>([])
  const [newExemptDomain, setNewExemptDomain] = useState('')
  const [exemptDomainError, setExemptDomainError] = useState<string | null>(null)
  const [jitProvisioning, setJitProvisioning] = useState(true)
  const [isSavingJitProvisioning, setIsSavingJitProvisioning] = useState(false)
  const [jitDomains, setJitDomains] = useState<string[]>([])
  const [newJitDomain, setNewJitDomain] = useState('')
  const [jitDomainError, setJitDomainError] = useState<string | null>(null)
  const [isSavingJitDomains, setIsSavingJitDomains] = useState(false)
  const [isTogglingEnforcement, setIsTogglingEnforcement] = useState(false)
  const [showEnforcePromptDialog, setShowEnforcePromptDialog] = useState(false)
  const [pendingEnforceCheck, setPendingEnforceCheck] = useState(false)
  const [isSavingDomains, setIsSavingDomains] = useState(false)
  const [showReTestWarning, setShowReTestWarning] = useState(false)
  const searchParams = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()
  const { isPending, mutateAsync: updateOrgSetting } = useUpdateOrganizationSetting()
  const queryClient = useQueryClient()
  const { successNotification, errorNotification } = useNotification()
  const { currentOrgId } = useOrganization()

  const { data: orgSettingData } = useGetOrganizationSetting(currentOrgId || '')
  const currentSetting = orgSettingData?.organization?.setting as OrganizationSetting | undefined
  const orgSlugName = orgSettingData?.organization?.slugName
  const isSSOConfigured = !!(currentSetting?.identityProvider && currentSetting.identityProvider !== 'NONE')
  const allowedDomains = currentSetting?.allowedEmailDomains ?? []

  const form = useForm<TSSOFormData>({
    resolver: zodResolver(ssoFormSchema(isSSOConfigured)),
    defaultValues: {
      identityProvider: undefined,
      identityProviderClientID: '',
      identityProviderClientSecret: '',
      oidcDiscoveryEndpoint: '',
    },
  })

  const buildDirtyInput = useDirtyInput(form)

  useEffect(() => {
    if (currentSetting) {
      const currentProvider = currentSetting.identityProvider
      form.reset({
        identityProvider: currentProvider && currentProvider !== 'NONE' && IDENTITY_PROVIDER_OPTIONS.includes(currentProvider) ? currentProvider : undefined,
        identityProviderClientID: currentSetting.identityProviderClientID || '',
        identityProviderClientSecret: '',
        oidcDiscoveryEndpoint: currentSetting.oidcDiscoveryEndpoint || '',
      })
      setJitProvisioning(currentSetting.identityProviderJitProvisioning ?? true)
      setExemptDomains(currentSetting.ssoExemptDomains ?? [])
      setJitDomains(currentSetting.jitAllowedEmailDomains ?? [])
    }
  }, [currentSetting, form])

  const invalidateOrgSetting = () => queryClient.invalidateQueries({ queryKey: ['organizationSetting', currentOrgId] })

  const updateSSOSettings = async (data: TSSOFormData) => {
    if (!currentOrgId || !currentSetting?.id) return

    const input = await buildDirtyInput<UpdateOrganizationSettingInput>(data, SSO_UPDATE_FIELDS)

    const credentialsChanged = Object.keys(input).length > 0

    if (credentialsChanged) {
      await updateOrgSetting({ updateOrganizationSettingId: currentSetting.id, input })
    }
    form.reset(data)
    setIsSuccess(true)
    if (credentialsChanged && currentSetting.identityProviderAuthTested) setShowReTestWarning(true)
    invalidateOrgSetting()
  }

  const saveDomains = async (domains: string[], previous: string[]) => {
    if (!currentSetting?.id) return
    setIsSavingDomains(true)
    try {
      await updateOrgSetting({ updateOrganizationSettingId: currentSetting.id, input: { ssoExemptDomains: domains } })
      invalidateOrgSetting()
    } catch (error) {
      setExemptDomains(previous)
      errorNotification({ title: 'Error saving exempt domains', description: parseErrorMessage(error) })
    } finally {
      setIsSavingDomains(false)
    }
  }

  const addExemptDomain = async () => {
    const trimmed = newExemptDomain.trim().toLowerCase()
    if (!trimmed) return
    if (!isValidDomain(trimmed)) {
      setExemptDomainError(`"${trimmed}" is not a valid domain`)
      return
    }
    if (exemptDomains.includes(trimmed)) {
      setExemptDomainError(`"${trimmed}" is already in the list`)
      return
    }
    if (allowedDomains.includes(trimmed)) {
      setExemptDomainError(`"${trimmed}" is in your allowed domains, so it can't also be SSO-exempt. Remove it from allowed domains first.`)
      return
    }
    const previous = exemptDomains
    const updated = [...exemptDomains, trimmed]
    setExemptDomains(updated)
    setNewExemptDomain('')
    await saveDomains(updated, previous)
  }

  const removeExemptDomain = async (domain: string) => {
    const previous = exemptDomains
    const updated = exemptDomains.filter((d) => d !== domain)
    setExemptDomains(updated)
    await saveDomains(updated, previous)
  }

  const saveJitDomains = async (domains: string[], previous: string[]) => {
    if (!currentSetting?.id) return
    setIsSavingJitDomains(true)
    try {
      await updateOrgSetting({ updateOrganizationSettingId: currentSetting.id, input: { jitAllowedEmailDomains: domains } })
      queryClient.invalidateQueries({ queryKey: ['organizationSetting', currentOrgId] })
    } catch (error) {
      setJitDomains(previous)
      errorNotification({ title: 'Error saving JIT domains', description: parseErrorMessage(error) })
    } finally {
      setIsSavingJitDomains(false)
    }
  }

  const saveJitProvisioning = async (value: boolean) => {
    if (!currentSetting?.id) return
    setIsSavingJitProvisioning(true)
    try {
      await updateOrgSetting({ updateOrganizationSettingId: currentSetting.id, input: { identityProviderJitProvisioning: value } })
      queryClient.invalidateQueries({ queryKey: ['organizationSetting', currentOrgId] })
    } catch (error) {
      setJitProvisioning(!value)
      errorNotification({ title: 'Error saving JIT provisioning', description: parseErrorMessage(error) })
    } finally {
      setIsSavingJitProvisioning(false)
    }
  }

  const addJitDomain = async () => {
    const trimmed = newJitDomain.trim().toLowerCase()
    if (!trimmed) return
    if (!isValidDomain(trimmed)) {
      setJitDomainError(`"${trimmed}" is not a valid domain`)
      return
    }
    if (jitDomains.includes(trimmed)) {
      setJitDomainError(`"${trimmed}" is already in the list`)
      return
    }
    const previous = jitDomains
    const updated = [...jitDomains, trimmed]
    setJitDomains(updated)
    setNewJitDomain('')
    await saveJitDomains(updated, previous)
  }

  const removeJitDomain = async (domain: string) => {
    const previous = jitDomains
    const updated = jitDomains.filter((d) => d !== domain)
    setJitDomains(updated)
    await saveJitDomains(updated, previous)
  }

  const onSubmit = async (data: TSSOFormData) => {
    try {
      await updateSSOSettings(data)
      successNotification({
        title: 'SSO settings updated successfully',
      })
      setViewMode('overview')
    } catch (error) {
      const errorMessage = parseErrorMessage(error)
      errorNotification({
        title: 'Error updating SSO settings',
        description: errorMessage,
      })
    }
  }

  const handleCancel = () => {
    form.reset()
    setExemptDomains(currentSetting?.ssoExemptDomains ?? [])
    setNewExemptDomain('')
    setExemptDomainError(null)
    setJitDomains(currentSetting?.jitAllowedEmailDomains ?? [])
    setNewJitDomain('')
    setJitDomainError(null)
    setViewMode('overview')
  }

  const handleToggleEnforcement = async (enforced: boolean) => {
    if (!currentOrgId || !currentSetting?.id) return
    setIsTogglingEnforcement(true)
    try {
      await updateOrgSetting({
        updateOrganizationSettingId: currentSetting.id,
        input: { identityProviderLoginEnforced: enforced },
      })
      invalidateOrgSetting()
      successNotification({ title: enforced ? 'SSO enforcement enabled' : 'SSO enforcement disabled' })
    } catch (error) {
      errorNotification({ title: 'Error updating SSO enforcement', description: parseErrorMessage(error) })
    } finally {
      setIsTogglingEnforcement(false)
    }
  }

  const handleEdit = () => {
    setViewMode('edit')
  }

  const setDefaultProviderEndpoint = (value: string) => {
    form.setValue('identityProvider', value as TSSOFormData['identityProvider'], { shouldDirty: true })
    form.setValue('oidcDiscoveryEndpoint', SSO_PROVIDER_DEFAULT_DISCOVERY_ENDPOINTS[value] ?? '', { shouldDirty: true })
  }

  const handleRemoveSSO = async () => {
    if (!currentOrgId || !currentSetting?.id) {
      return
    }

    try {
      const input: Partial<UpdateOrganizationSettingInput> = {
        identityProvider: 'NONE' as OrganizationSettingSsoProvider,
        identityProviderClientID: '',
        identityProviderClientSecret: '',
        oidcDiscoveryEndpoint: '',
        identityProviderLoginEnforced: false,
      }

      await updateOrgSetting({
        updateOrganizationSettingId: currentSetting.id,
        input,
      })

      setShowRemoveDialog(false)
      successNotification({
        title: 'SSO configuration removed successfully',
      })

      invalidateOrgSetting()
    } catch (error) {
      const errorMessage = parseErrorMessage(error)
      errorNotification({
        title: 'Error removing SSO configuration',
        description: errorMessage,
      })
    }
  }

  const handleTestSSO = async () => {
    if (!currentOrgId || !currentSetting?.id) {
      return
    }

    setIsTestingSSO(true)

    try {
      const response = await fetch('/api/auth/sso', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          organization_id: currentOrgId,
          is_test: true,
        }),
      })

      const data = await response.json()

      if (response.ok && data.success && data.redirect_uri) {
        if (!startSsoRedirect(data.redirect_uri, 'test')) {
          errorNotification({
            title: 'SSO test failed',
            description: 'Enable browser storage for this site so we can return you here after verifying the connection.',
          })
        }

        return
      }

      if (!data.success) {
        errorNotification({
          title: 'SSO test failed',
          description: data.message || 'Failed to initiate SSO test',
        })
        return
      }

      errorNotification({
        title: 'SSO test failed',
        description: 'Failed to initiate SSO test. Please check your configuration.',
      })
    } catch (error) {
      const errorMessage = parseErrorMessage(error)
      errorNotification({
        title: 'SSO test failed',
        description: errorMessage,
      })
    } finally {
      setIsTestingSSO(false)
    }
  }

  useEffect(() => {
    if (isSuccess) {
      const timer = setTimeout(() => {
        setIsSuccess(false)
      }, RESET_SUCCESS_STATE_MS)
      return () => clearTimeout(timer)
    }
  }, [isSuccess])

  useEffect(() => {
    const ssoTested = searchParams?.get('ssotested')

    if (!ssoTested) return

    const error = searchParams?.get('error')

    if (ssoTested === '1') {
      setShowSSOErrorAlert(false)
      setShowSSOTestedAlert(true)
      setShowReTestWarning(false)
      setPendingEnforceCheck(true)
    } else {
      setShowSSOTestedAlert(false)
      setShowSSOErrorAlert(true)
      setSSOErrorMessage(ssoErrorLabel(error))
    }

    router.replace(pathname)
  }, [searchParams, router, pathname])

  useEffect(() => {
    if (pendingEnforceCheck && currentSetting !== undefined) {
      if (!currentSetting.identityProviderLoginEnforced) {
        setShowEnforcePromptDialog(true)
      }
      setPendingEnforceCheck(false)
    }
  }, [pendingEnforceCheck, currentSetting])

  return (
    <>
      <div className="rounded-lg border bg-card p-6">
        <div className="flex items-start gap-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-muted">
            <Shield className="h-5 w-5 text-muted-foreground" />
          </div>
          <div className="flex-1">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1.5">
                <h3 className="font-semibold">Single Sign-On (SSO)</h3>
                <p className="text-sm text-muted-foreground">
                  {viewMode === 'overview'
                    ? 'Authenticate users through your identity provider for secure, centralized access.'
                    : 'Configure Single Sign-On (SSO) for your organization to allow users to authenticate using external identity providers.'}
                </p>
                <div className="flex items-center gap-2">
                  <Badge variant={isSSOConfigured ? 'green' : 'secondary'}>{isSSOConfigured ? '● Configured' : '● Not configured'}</Badge>
                  {isSSOConfigured && (
                    <>
                      <Badge variant={currentSetting?.identityProviderLoginEnforced !== false ? 'blue' : 'secondary'}>
                        {currentSetting?.identityProviderLoginEnforced !== false ? 'Enforced ' : 'Not Enforced '}
                      </Badge>
                      <Badge variant={currentSetting?.identityProviderJitProvisioning !== false ? 'purple' : 'secondary'}>
                        Automatic Provisioning {currentSetting?.identityProviderJitProvisioning !== false ? 'On' : 'Off'}
                      </Badge>
                    </>
                  )}
                </div>
              </div>
              {viewMode === 'overview' && (
                <div className="flex gap-2 shrink-0 mt-1">
                  {isSSOConfigured && !currentSetting?.identityProviderAuthTested && (
                    <Button variant="filled" size="sm" onClick={handleTestSSO} loading={isTestingSSO} disabled={isTestingSSO} className="bg-orange-600 hover:bg-orange-700 text-white">
                      {isTestingSSO ? 'Testing...' : 'Verify SSO connection'}
                    </Button>
                  )}
                  {isSSOConfigured && currentSetting?.identityProviderAuthTested && (
                    <Button
                      variant={currentSetting.identityProviderLoginEnforced ? 'destructive' : 'primary'}
                      size="sm"
                      onClick={() => handleToggleEnforcement(!currentSetting.identityProviderLoginEnforced)}
                      loading={isTogglingEnforcement}
                      disabled={isTogglingEnforcement}
                    >
                      {currentSetting.identityProviderLoginEnforced ? 'Remove Enforcement' : 'Enforce SSO'}
                    </Button>
                  )}
                  {isSSOConfigured && !currentSetting?.identityProviderLoginEnforced && (
                    <Button variant="destructive" size="sm" onClick={() => setShowRemoveDialog(true)}>
                      Remove SSO
                    </Button>
                  )}
                  {isSSOConfigured ? (
                    <DropdownMenu modal={false}>
                      <DropdownMenuTrigger asChild>
                        <Button variant="secondary" aria-label="SSO actions" size="sm" className="h-8 w-8 p-0">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onSelect={handleEdit}>
                          <Pencil className="h-4 w-4 mr-2" /> Edit Configuration
                        </DropdownMenuItem>
                        <DropdownMenuItem onSelect={handleTestSSO} disabled={isTestingSSO}>
                          <RefreshCw className="h-4 w-4 mr-2" /> {isTestingSSO ? 'Testing...' : 'Re-test Connection'}
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  ) : (
                    <Button variant="secondary" onClick={handleEdit}>
                      Configure SSO
                    </Button>
                  )}
                </div>
              )}
            </div>

            <div className="mt-6 border-t pt-4">
              {showReTestWarning && (
                <StatusAlert
                  variant="warning"
                  message="SSO credentials updated — we recommend re-testing your connection to confirm everything is working."
                  onClose={() => setShowReTestWarning(false)}
                />
              )}
              {showSSOTestedAlert && <StatusAlert variant="success" message="SSO connection tested and verified successfully!" onClose={() => setShowSSOTestedAlert(false)} />}
              {showSSOErrorAlert && <StatusAlert variant="danger" message={`SSO verification failed: ${ssoErrorMessage}`} onClose={() => setShowSSOErrorAlert(false)} />}

              {viewMode === 'overview' ? (
                <SSOOverview
                  setting={currentSetting}
                  slugName={orgSlugName}
                  onEdit={handleEdit}
                  onRemove={handleRemoveSSO}
                  showRemoveDialog={showRemoveDialog}
                  setShowRemoveDialog={setShowRemoveDialog}
                  onTestSSO={handleTestSSO}
                  isTestingSSO={isTestingSSO}
                  onToggleEnforcement={handleToggleEnforcement}
                  isTogglingEnforcement={isTogglingEnforcement}
                  hideHeader
                  defaultShowDetails={isSuccess}
                />
              ) : (
                <>
                  <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-1">
                      <div className="mb-3">
                        <SSOInfoSlideOut />
                      </div>
                      <FormField
                        control={form.control}
                        name="identityProvider"
                        render={({ field }) => (
                          <FormItem className="flex flex-col pt-2">
                            <div className="flex items-center space-x-2">
                              <Label htmlFor="identityProvider" className="text-sm font-medium w-48 shrink-0">
                                Identity Provider
                              </Label>
                              <Select onValueChange={setDefaultProviderEndpoint} value={field.value}>
                                <FormControl>
                                  <SelectTrigger className="w-full max-w-[440px]">
                                    <SelectValue placeholder="Select an identity provider" />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  {IDENTITY_PROVIDER_OPTIONS.map((provider) => {
                                    const logo = SSO_PROVIDER_LOGOS[provider as OrganizationSettingSsoProvider]
                                    return (
                                      <SelectItem key={provider} value={provider}>
                                        <div className="flex items-center gap-2">
                                          {logo ? <Image src={logo} width={16} height={16} alt="" className="object-contain shrink-0" /> : <span className="w-4 shrink-0" />}
                                          {providerLabel(provider)}
                                        </div>
                                      </SelectItem>
                                    )
                                  })}
                                </SelectContent>
                              </Select>
                            </div>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="identityProviderClientID"
                        render={({ field }) => (
                          <FormItem className="flex flex-col">
                            <div className="flex items-center space-x-2">
                              <Label htmlFor="identityProviderClientID" className="text-sm font-medium w-48 shrink-0">
                                Client ID
                              </Label>
                              <FormControl className="flex-1">
                                <Input variant="medium" maxWidth className="max-w-[440px]" {...field} placeholder="Enter client ID" />
                              </FormControl>
                            </div>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="identityProviderClientSecret"
                        render={({ field }) => (
                          <FormItem className="flex flex-col space-y-1">
                            <div className="flex items-center space-x-2">
                              <Label htmlFor="identityProviderClientSecret" className="text-sm font-medium w-48 shrink-0">
                                Client Secret
                              </Label>
                              <FormControl className="flex-1">
                                <Input
                                  variant="medium"
                                  maxWidth
                                  className="max-w-[440px]"
                                  type="password"
                                  {...field}
                                  placeholder={isSSOConfigured ? 'Leave blank to keep the current secret' : 'Enter client secret'}
                                />
                              </FormControl>
                            </div>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="oidcDiscoveryEndpoint"
                        render={({ field }) => (
                          <FormItem className="flex flex-col space-y-1">
                            <div className="flex items-center space-x-2">
                              <Label htmlFor="oidcDiscoveryEndpoint" className="text-sm font-medium w-48 shrink-0">
                                OIDC Discovery Endpoint
                              </Label>
                              <FormControl className="flex-1">
                                <Input variant="medium" maxWidth className="max-w-[440px]" {...field} placeholder="https://your-provider.com/.well-known/openid_configuration" />
                              </FormControl>
                            </div>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <div className="flex justify-end gap-2 pt-2">
                        <CancelButton onClick={handleCancel}></CancelButton>
                        <SaveButton variant={isSuccess ? 'success' : 'primary'} title={isPending ? 'Saving...' : isSuccess ? 'Saved' : 'Save'} disabled={!form.formState.isDirty || isPending} />
                      </div>
                    </form>
                  </Form>

                  <div className="border-t mt-4 pt-4 space-y-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium">Auto-provision accounts</span>
                        <Switch
                          checked={jitProvisioning}
                          disabled={isSavingJitProvisioning}
                          onCheckedChange={async (value) => {
                            setJitProvisioning(value)
                            await saveJitProvisioning(value)
                          }}
                        />
                      </div>
                      <p className="text-xs text-muted-foreground">Automatically create accounts for new SSO users. No invitation needed.</p>
                    </div>
                    {jitProvisioning && (
                      <div className="space-y-1.5">
                        <Label className="text-xs font-medium">Restrict to domains (optional)</Label>
                        <p className="text-xs text-muted-foreground">
                          Only automatically provision users from these email domains. Leave empty to allow any user who signs in through your identity provider.
                        </p>
                        <DomainListEditor
                          domains={jitDomains}
                          newDomain={newJitDomain}
                          onNewDomainChange={(value) => {
                            setNewJitDomain(value)
                            if (jitDomainError) setJitDomainError(null)
                          }}
                          inputLabel="JIT provisioning domain"
                          onAdd={addJitDomain}
                          onRemove={removeJitDomain}
                          error={jitDomainError}
                          isPending={isSavingJitDomains}
                        />
                      </div>
                    )}
                  </div>
                </>
              )}

              {isSSOConfigured && (
                <div className="border-t mt-4 pt-4 space-y-3">
                  <div className="space-y-0.5">
                    <Label className="text-sm font-medium">Exempt Domains</Label>
                    <p className="text-xs text-muted-foreground">Users with email addresses matching these domains are exempt from SSO enforcement. Changes are saved immediately.</p>
                  </div>
                  <DomainListEditor
                    domains={exemptDomains}
                    newDomain={newExemptDomain}
                    onNewDomainChange={(value) => {
                      setNewExemptDomain(value)
                      if (exemptDomainError) setExemptDomainError(null)
                    }}
                    inputLabel="SSO exempt domain"
                    onAdd={addExemptDomain}
                    onRemove={removeExemptDomain}
                    error={exemptDomainError}
                    isPending={isSavingDomains}
                  />
                  <div className="space-y-2 pt-1">
                    <div className="flex items-start gap-2 text-sm text-muted-foreground">
                      <Info className="h-4 w-4 mt-0.5 shrink-0" />
                      <span>
                        Users with the <strong>Owner</strong> role are automatically exempt from SSO enforcement.
                      </span>
                    </div>
                    <div className="flex items-start gap-2 text-sm text-muted-foreground">
                      <Info className="h-4 w-4 mt-0.5 shrink-0" />
                      <span>
                        Individual members can also be marked as SSO exempt from the{' '}
                        <Link href="/user-management/members" className="underline hover:text-foreground">
                          Members page
                        </Link>
                        .
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <ConfirmationDialog
        open={showEnforcePromptDialog}
        onOpenChange={setShowEnforcePromptDialog}
        title="Enable SSO Enforcement?"
        description="Your SSO connection has been verified. Would you like to enforce SSO login for all members of the organization?"
        confirmationText="Enforce SSO"
        onConfirm={async () => {
          await handleToggleEnforcement(true)
          setShowEnforcePromptDialog(false)
        }}
      />
    </>
  )
}

export { SSOPage }
