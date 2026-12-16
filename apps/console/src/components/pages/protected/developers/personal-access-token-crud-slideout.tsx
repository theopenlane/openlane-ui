'use client'

import { activatable } from '@theopenlane/ui/lib/a11y'
import React, { useEffect, useEffectEvent, useState } from 'react'
import { Sheet, SheetContent, SheetTrigger } from '@theopenlane/ui/sheet'
import { Input } from '@theopenlane/ui/input'
import { Label } from '@theopenlane/ui/label'
import { Button } from '@theopenlane/ui/button'
import { Checkbox } from '@theopenlane/ui/checkbox'
import { Switch } from '@theopenlane/ui/switch'
import { CopyIcon, SquarePlus } from 'lucide-react'
import { useNotification } from '@/hooks/useNotification'
import { useSession } from 'next-auth/react'
import { useOrganization } from '@/hooks/useOrganization'
import { userMustSSO } from '@/lib/auth/utils/sso-enforcement'
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from '@theopenlane/ui/form'
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from '@theopenlane/ui/dropdown-menu'
import { useWatch } from 'react-hook-form'
import { associationsInput, omit, orClear, useDirtyInput, type TFieldMappers } from '@/hooks/useDirtyInput'
import { usePathname } from 'next/navigation'
import { ObjectTypes } from '@repo/codegen/src/type-names'
import { tableActionAnchor } from '@/components/shared/element-anchor/element-anchor'
import { useCreateAPIToken, useCreatePersonalAccessToken, useUpdateApiToken, useUpdatePersonalAccessToken } from '@/lib/graphql-hooks/tokens'
import { ScopesSelector } from '@/components/shared/scopes-selector/scopes-selector'
import { type OrganizationSetting, type UpdateApiTokenInput, type UpdatePersonalAccessTokenInput } from '@repo/codegen/src/schema'
import { parseErrorMessage } from '@/utils/graphQlErrorMatcher'
import { useGetOrganizationSetting } from '@/lib/graphql-hooks/organization'
import useFormSchema, { tokenFormValuesFrom, type TokenFormData } from './hooks/use-form-schema'
import { useSSOAuthorize } from './hooks/sso'
import { usePaymentMethodRequirement } from './hooks/use-payment-method-requirement'
import { PaymentMethodCallout } from './payment-method-callout'
import { TokenOrganizationOption } from './token-organization-option'
import { Callout } from '@/components/shared/callout/callout'
import { SlideoutHeader } from '@/components/shared/crud-base/slideout-header'
import { SlideoutFormActions } from '@/components/shared/crud-base/slideout-form-actions'

export type EditTokenData = {
  id: string
  name: string
  description?: string
  expiresAt?: string | null
  authorizedOrganizations?: { id: string; name: string }[]
  scopes?: string[]
}

type PersonalApiKeyDialogProps = {
  triggerText?: boolean
  editToken?: EditTokenData
  open?: boolean
  onOpenChange?: (open: boolean) => void
}

enum STEP {
  CREATE = 'CREATE',
  CREATED = 'CREATED',
}

const expiryInput = (_value: Date | boolean | undefined, { expiryDate, noExpire }: TokenFormData) => (expiryDate && !noExpire ? { expiresAt: expiryDate } : { clearExpiresAt: true })

const API_TOKEN_UPDATE_FIELDS = {
  name: omit,
  description: orClear('clearDescription'),
  expiryDate: expiryInput,
  noExpire: expiryInput,
  organizationIDs: omit,
  scopes: (scopes) => ({ scopes: scopes ?? [] }),
} satisfies TFieldMappers<TokenFormData, UpdateApiTokenInput>

const PERSONAL_ACCESS_TOKEN_UPDATE_FIELDS = {
  name: omit,
  description: orClear('clearDescription'),
  expiryDate: expiryInput,
  noExpire: expiryInput,
  organizationIDs: associationsInput('organizationIDs'),
  scopes: omit,
} satisfies TFieldMappers<TokenFormData, UpdatePersonalAccessTokenInput>

const PersonalApiKeyDialog = ({ triggerText, editToken, open: controlledOpen, onOpenChange: controlledOnOpenChange }: PersonalApiKeyDialogProps) => {
  const path = usePathname()
  const isApiKeyPage = path.includes('/api-tokens')
  const isEditMode = !!editToken
  const isControlled = controlledOpen !== undefined

  const [internalOpen, setInternalOpen] = useState(false)
  const open = controlledOpen ?? internalOpen
  const handleOpenChange = (value: boolean) => {
    if (isControlled) {
      controlledOnOpenChange?.(value)
    } else {
      setInternalOpen(value)
    }
  }

  const { currentOrgId, allOrgs: orgs } = useOrganization()
  const { data: session } = useSession()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const { mutateAsync: createPersonalAccessToken } = useCreatePersonalAccessToken()
  const { mutateAsync: createApiToken } = useCreateAPIToken()
  const { mutateAsync: updatePersonalAccessToken } = useUpdatePersonalAccessToken()
  const { mutateAsync: updateApiToken } = useUpdateApiToken()
  const { successNotification, errorNotification } = useNotification()

  const { data: orgSettingData } = useGetOrganizationSetting(currentOrgId || '')
  const currentSetting = orgSettingData?.organization?.setting as OrganizationSetting | undefined
  const filteredOrgs = orgs.flatMap((org) => (org?.node?.personalOrg === false ? [org.node] : []))
  const { organizationsWithoutPaymentMethod, isCurrentOrgMissingPaymentMethod, isLoadingPaymentMethods } = usePaymentMethodRequirement({ enabled: open })

  const [step, setStep] = useState<STEP>(STEP.CREATE)
  const [confirmationChecked, setConfirmationChecked] = useState<boolean>(false)
  const [createdToken, setCreatedToken] = useState<string>('')
  const [createdTokenId, setCreatedTokenId] = useState<string>('')
  const { handleSSOAuthorize, isAuthorizingSSO } = useSSOAuthorize({ tokenType: isApiKeyPage ? 'api' : 'personal', tokenId: editToken?.id ?? createdTokenId })

  const { form } = useFormSchema({ isApiKeyPage, isEditMode, editToken })
  const buildDirtyInput = useDirtyInput(form)

  const seedEditForm = useEffectEvent(() => form.reset(tokenFormValuesFrom({ isEditMode, editToken })))
  const editTokenId = editToken?.id

  useEffect(() => {
    if (open && editTokenId) {
      seedEditForm()
    }
  }, [open, editTokenId])

  const noExpire = useWatch({ control: form.control, name: 'noExpire' })

  const handleCopyToken = () => {
    navigator.clipboard.writeText(createdToken)
    successNotification({ title: 'Token copied!' })
  }

  const handleEdit = async (values: TokenFormData) => {
    if (!editToken) return
    let sent = false
    if (isApiKeyPage) {
      const input = await buildDirtyInput<UpdateApiTokenInput>(values, API_TOKEN_UPDATE_FIELDS)

      if (Object.keys(input).length > 0) {
        await updateApiToken({ updateApiTokenId: editToken.id, input })
        sent = true
      }
    } else {
      const input = await buildDirtyInput<UpdatePersonalAccessTokenInput>(values, PERSONAL_ACCESS_TOKEN_UPDATE_FIELDS)

      if (Object.keys(input).length > 0) {
        await updatePersonalAccessToken({ updatePersonalAccessTokenId: editToken.id, input })
        sent = true
      }
    }
    form.reset(values)
    if (sent) {
      successNotification({ title: 'Token updated successfully!' })
    }
    handleOpenChange(false)
  }

  const handleCreate = async (values: TokenFormData) => {
    const expiresAt = values.noExpire ? null : values.expiryDate

    let token: string | undefined
    let tokenId: string | undefined

    if (isApiKeyPage) {
      const response = await createApiToken({
        input: { name: values.name, description: values.description, expiresAt, scopes: values.scopes },
      })
      token = response?.createAPIToken?.apiToken.token
      tokenId = response?.createAPIToken?.apiToken.id
    } else {
      const response = await createPersonalAccessToken({
        input: { name: values.name, description: values.description, expiresAt, organizationIDs: values.organizationIDs || [] },
      })
      token = response?.createPersonalAccessToken?.personalAccessToken?.token
      tokenId = response?.createPersonalAccessToken?.personalAccessToken?.id
    }

    if (!token || !tokenId) throw new Error('Failed to create token')

    setCreatedToken(token)
    setCreatedTokenId(tokenId)
    successNotification({ title: 'Token created successfully!', description: 'Copy your token now, as you will not be able to see it again.' })
    setStep(STEP.CREATED)
  }

  const handleSubmit = async (values: TokenFormData) => {
    try {
      setIsSubmitting(true)
      await (isEditMode ? handleEdit(values) : handleCreate(values))
    } catch (error) {
      errorNotification({ title: 'Error', description: parseErrorMessage(error) })
    } finally {
      setIsSubmitting(false)
    }
  }

  const resetDataToDefault = () => {
    setStep(STEP.CREATE)
    setConfirmationChecked(false)
    setCreatedToken('')
    setCreatedTokenId('')
    form.reset()
  }

  const showSSOButton = isApiKeyPage
    ? currentSetting?.identityProviderLoginEnforced
    : orgs.some(
        (org) =>
          (isEditMode ? editToken?.authorizedOrganizations?.some((authOrg) => authOrg.id === org?.node?.id) : form.getValues('organizationIDs')?.includes(org?.node?.id ?? '')) &&
          userMustSSO(org?.node, session?.user?.email),
      )

  const renderForm = () => (
    <Form {...form}>
      <form id="token-form" className="flex flex-col gap-4" onSubmit={form.handleSubmit(handleSubmit)}>
        <div className="space-y-2 shrink-0">
          <FormField
            name="name"
            control={form.control}
            render={({ field, fieldState }) => (
              <FormItem>
                <FormLabel>Token name{!isEditMode && <span className="text-destructive">*</span>}</FormLabel>
                <FormControl>
                  <Input placeholder="Enter token name" {...field} disabled={isEditMode} />
                </FormControl>
                <FormMessage error={fieldState.error} />
              </FormItem>
            )}
          />

          <FormField
            name="description"
            control={form.control}
            render={({ field }) => (
              <FormItem>
                <FormLabel>Description</FormLabel>
                <FormControl>
                  <Input placeholder="Enter a description (optional)" {...field} />
                </FormControl>
              </FormItem>
            )}
          />

          <FormField
            name="expiryDate"
            control={form.control}
            render={({ field, fieldState }) => (
              <FormItem>
                <div className="flex items-center justify-between">
                  <FormLabel>Expiration{!isEditMode && <span className="text-destructive">*</span>}</FormLabel>
                  <FormField
                    name="noExpire"
                    control={form.control}
                    render={({ field: noExpireField }) => (
                      <div className="flex items-center gap-2">
                        <Label htmlFor="no-expire" className="text-sm text-muted-foreground">
                          Never expires
                        </Label>
                        <Switch
                          id="no-expire"
                          checked={noExpireField.value ?? false}
                          onCheckedChange={(checked) => {
                            noExpireField.onChange(checked)
                            if (checked) form.clearErrors('expiryDate')
                          }}
                        />
                      </div>
                    )}
                  />
                </div>
                {!noExpire && (
                  <FormControl>
                    <Input type="date" value={field.value ? field.value.toISOString().split('T')[0] : ''} onChange={(e) => field.onChange(e.target.value ? new Date(e.target.value) : undefined)} />
                  </FormControl>
                )}
                <FormMessage error={fieldState.error} />
              </FormItem>
            )}
          />
        </div>
        {!isApiKeyPage && (
          <FormField
            name="organizationIDs"
            control={form.control}
            render={({ field }) => (
              <FormItem>
                <FormLabel>Authorized organization(s)</FormLabel>
                <FormControl>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="outline" full>
                        {field.value && field.value.length > 0
                          ? Object.entries(orgs)
                              .filter(([, value]) => field?.value?.includes(value?.node?.id ?? ''))
                              .map(([, value]) => value?.node?.name)
                              .join(', ')
                          : 'Select organization(s)'}
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent>
                      {filteredOrgs.map((node) => {
                        const selectedIds = field.value ?? []

                        return (
                          <TokenOrganizationOption
                            key={node.id}
                            organization={node}
                            checked={selectedIds.includes(node.id)}
                            isMissingPaymentMethod={organizationsWithoutPaymentMethod.has(node.id)}
                            isLoadingPaymentMethods={isLoadingPaymentMethods}
                            onCheckedChange={(checked) => field.onChange(checked ? [...selectedIds, node.id] : selectedIds.filter((id) => id !== node.id))}
                          />
                        )
                      })}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </FormControl>
              </FormItem>
            )}
          />
        )}
        {isApiKeyPage && (
          <FormField
            name="scopes"
            control={form.control}
            render={({ field }) => (
              <FormItem className="!space-y-0">
                <FormControl>
                  <ScopesSelector value={field.value ?? []} onChange={field.onChange} />
                </FormControl>
              </FormItem>
            )}
          />
        )}
      </form>
    </Form>
  )

  const requestClose = () => {
    // Block dismissal (×, overlay click, Escape) until the copy confirmation is checked
    if (step === STEP.CREATED && !confirmationChecked) return
    handleOpenChange(false)
    setTimeout(resetDataToDefault, 300)
  }

  return (
    <Sheet open={open} onOpenChange={(nextOpen) => (nextOpen ? handleOpenChange(true) : requestClose())}>
      {!isControlled && (
        <SheetTrigger asChild>
          {triggerText ? (
            <div className="flex cursor-pointer">
              <p>Create token</p>
              <p>?</p>
            </div>
          ) : (
            <Button
              variant="primary"
              className="h-8 !px-2 !pl-3"
              icon={<SquarePlus />}
              iconPosition="left"
              {...tableActionAnchor(isApiKeyPage ? ObjectTypes.API_TOKEN : ObjectTypes.PERSONAL_ACCESS_TOKEN, 'create')}
            >
              Create
            </Button>
          )}
        </SheetTrigger>
      )}

      {!isEditMode && step === STEP.CREATED ? (
        <SheetContent
          initialWidth={700}
          header={
            <SlideoutHeader
              title="Token created"
              formActions={
                <>
                  {showSSOButton && (
                    <Button type="button" disabled={!confirmationChecked || isAuthorizingSSO} variant="secondary" onClick={() => handleSSOAuthorize()}>
                      {isAuthorizingSSO ? 'Authorizing...' : 'Authorize token for SSO'}
                    </Button>
                  )}
                  <Button type="button" variant="primary" disabled={!confirmationChecked || isAuthorizingSSO} onClick={requestClose}>
                    Done
                  </Button>
                </>
              }
            />
          }
        >
          <Callout variant="warning" title="Heads up!" className="mt-2" compact>
            Copy your access token now, as you will not be able to see this again
          </Callout>

          <div className="space-y-4 py-4">
            <div {...activatable(handleCopyToken)} className="flex items-center justify-between w-full cursor-pointer">
              <Input className="truncate text-sm bg-background py-0 h-9" icon={<CopyIcon className="h-4 w-4" />} readOnly value={createdToken} maxWidth />
            </div>
            <div className="flex items-center mt-4">
              <Checkbox id="confirmation" onCheckedChange={(checked: boolean) => setConfirmationChecked(checked)} />
              <Label htmlFor="confirmation" className="ml-4 w-full text-sm">
                I have copied the access token and put it in a safe place
              </Label>
            </div>
          </div>
        </SheetContent>
      ) : (
        <SheetContent
          initialWidth={700}
          header={
            <SlideoutHeader
              title={isEditMode ? 'Edit token' : 'Create new token'}
              onClose={requestClose}
              formActions={
                <SlideoutFormActions
                  formId="token-form"
                  onCancel={requestClose}
                  isPending={isSubmitting}
                  disabled={isCurrentOrgMissingPaymentMethod || isLoadingPaymentMethods}
                  saveLabel={isEditMode ? 'Save' : 'Create Token'}
                  savingLabel={isEditMode ? 'Saving...' : 'Creating...'}
                  secondaryActions={
                    isEditMode && showSSOButton ? (
                      <Button type="button" disabled={isAuthorizingSSO} variant="secondary" onClick={() => handleSSOAuthorize()}>
                        {isAuthorizingSSO ? 'Authorizing...' : 'Authorize for SSO'}
                      </Button>
                    ) : undefined
                  }
                />
              }
            />
          }
        >
          {isCurrentOrgMissingPaymentMethod && <PaymentMethodCallout isEditMode={isEditMode} />}
          {renderForm()}
        </SheetContent>
      )}
    </Sheet>
  )
}

export default PersonalApiKeyDialog
