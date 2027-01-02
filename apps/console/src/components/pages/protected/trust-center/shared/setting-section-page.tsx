'use client'

import { use, useEffect, useMemo, useRef, useState } from 'react'
import { type FieldValues, FormProvider, type UseFormReturn } from 'react-hook-form'
import { useNavigationGuard } from 'nextjs-nav-guard'
import { useSession } from 'next-auth/react'
import { type UpdateTrustCenterSettingInput } from '@repo/codegen/src/schema'
import { ObjectTypes } from '@repo/codegen/src/type-names'
import { PageHeading } from '@theopenlane/ui/page-heading'
import { ConfirmationDialog } from '@theopenlane/ui/confirmation-dialog'
import { Tabs, TabsList, TabsTrigger } from '@theopenlane/ui/tabs'
import CancelDialog from '@/components/shared/cancel-dialog/cancel-dialog'
import { BreadcrumbContext } from '@/providers/BreadcrumbContext'
import { type TFieldMappers, useDirtyInput } from '@/hooks/useDirtyInput'
import { useFixedToolbarOffset } from '@/hooks/useFixedToolbarOffset'
import { useNotification } from '@/hooks/useNotification'
import { canEdit } from '@/lib/authz/utils'
import { useAccountRoles } from '@/lib/query-hooks/permissions'
import { isDeepEqual } from '@/utils/input-diff'
import { type TrustCenterPreviewSetting, type TrustCenterSetting, useGetTrustCenter } from '@/lib/graphql-hooks/trust-center'
import { TrustCenterSkeleton } from '../skeleton/trust-center-skeleton'
import { BrandingHeader } from '../branding/sections/branding-header'
import { UnpublishedChangesWarning } from '../branding/section-warning'
import { buildPreviewUrl } from '../branding/helpers/preview-url'
import { useHandleUpdateSetting } from '../branding/helpers/useHandleUpdateSetting'
import { getTrustCenterUrlState } from './trust-center-urls'
import { TrustCenterPreviewStatusNote } from './trust-center-urls-setup'

export type TSettingSource = NonNullable<TrustCenterSetting> | NonNullable<TrustCenterPreviewSetting>

export type TSettingFieldInputs<TForm> = {
  [K in Extract<keyof TForm, string>]-?: (value: TForm[K]) => UpdateTrustCenterSettingInput
}

export type TSettingSectionProps = {
  isReadOnly: boolean
  setting: NonNullable<TrustCenterSetting>
  previewSetting: TrustCenterPreviewSetting
}

type TSettingSectionPageProps<TForm extends FieldValues> = {
  heading: string
  href: string
  methods: UseFormReturn<TForm>
  toFormValues: (source: TSettingSource) => TForm
  fieldInputs: TSettingFieldInputs<TForm>
  children: (section: TSettingSectionProps) => React.ReactNode
}

type TSettingTab = 'preview' | 'published'

const CHECKING_PERMISSIONS = 'Checking your permissions.'
const CANNOT_EDIT = 'You do not have permission to edit this Trust Center.'
const SAVING = 'Your changes are being saved.'

export const SettingSectionPage = <TForm extends FieldValues>({ heading, href, methods, toFormValues, fieldInputs, children }: TSettingSectionPageProps<TForm>) => {
  const { setCrumbs } = use(BreadcrumbContext)
  const { updateTrustCenterSetting } = useHandleUpdateSetting()
  const { trustCenter, isLoading, error } = useGetTrustCenter()
  const { stickyChromeRef, fixedToolbarOffset } = useFixedToolbarOffset()

  const [activeTab, setActiveTab] = useState<TSettingTab>('preview')
  const [isConfirmationDialogOpen, setIsConfirmationDialogOpen] = useState(false)

  const setting: TrustCenterSetting = trustCenter?.setting
  const previewSetting: TrustCenterPreviewSetting = trustCenter?.previewSetting
  const previewUrl = buildPreviewUrl(trustCenter?.previewDomain?.cnameRecord)
  const { isDefaultDomainDisabled, needsSetup, defaultUrl } = getTrustCenterUrlState(trustCenter)

  const { errorNotification } = useNotification()
  const { data: session } = useSession()
  const { data: tcPermission, isLoading: isLoadingPermission } = useAccountRoles(ObjectTypes.TRUST_CENTER, trustCenter?.id)
  const canEditTc = canEdit(tcPermission?.roles, session)

  const isSavingRef = useRef(false)
  const [isSaving, setIsSaving] = useState(false)
  const permissionBlockedReason = isLoadingPermission ? CHECKING_PERMISSIONS : CANNOT_EDIT
  const savingBlockedReason = isSaving ? SAVING : null
  const blockedReason = canEditTc ? savingBlockedReason : permissionBlockedReason

  const {
    handleSubmit,
    reset,
    formState: { isDirty },
  } = methods
  const buildDirtyInput = useDirtyInput(methods)
  const navGuard = useNavigationGuard({ enabled: isDirty })

  const publishedValues = useMemo(() => (setting ? toFormValues(setting) : null), [setting, toFormValues])
  const nextPreviewValues = useMemo(() => (previewSetting ? toFormValues(previewSetting) : null), [previewSetting, toFormValues])
  const [previewValues, setPreviewValues] = useState(nextPreviewValues)
  if (!isDeepEqual(previewValues, nextPreviewValues)) setPreviewValues(nextPreviewValues)

  useEffect(() => {
    if (previewValues) reset(previewValues)
  }, [previewValues, reset])

  useEffect(() => {
    setCrumbs([
      { label: 'Home', href: '/dashboard' },
      { label: 'Trust Center', href: '/trust-center/overview' },
      { label: heading, href },
    ])
  }, [setCrumbs, heading, href])

  const isComparable = !!publishedValues && !!previewValues
  const hasPreviewChanges = isComparable && !isDeepEqual(publishedValues, previewValues)

  const toChangedInput = (values: TForm, current: TForm | null): UpdateTrustCenterSettingInput =>
    (Object.keys(fieldInputs) as Extract<keyof TForm, string>[])
      .filter((name) => !current || !isDeepEqual(values[name], current[name]))
      .reduce<UpdateTrustCenterSettingInput>((input, name) => ({ ...input, ...fieldInputs[name](values[name]) }), {})

  const updateChanged = async (id: string, values: TForm, current: TForm | null, extra: UpdateTrustCenterSettingInput = {}) => {
    const input = { ...toChangedInput(values, current), ...extra }

    return Object.keys(input).length === 0 || (await updateTrustCenterSetting({ id, input }))
  }

  const runExclusive = async (action: () => Promise<unknown>) => {
    if (isSavingRef.current) return

    isSavingRef.current = true
    setIsSaving(true)
    try {
      await action()
    } finally {
      isSavingRef.current = false
      setIsSaving(false)
    }
  }

  const handleInvalid = () => {
    setIsConfirmationDialogOpen(false)
    setActiveTab('preview')
    errorNotification({ title: 'Some fields need attention', description: 'Fix the fields marked with an error on the Preview tab, then try again.' })
  }

  const savePreview = async (values: TForm) => {
    if (!previewSetting?.id) return

    const input = await buildDirtyInput<UpdateTrustCenterSettingInput>(values, fieldInputs as TFieldMappers<TForm, UpdateTrustCenterSettingInput>)
    if (Object.keys(input).length === 0) {
      reset(values)
      return
    }

    const saved = await updateTrustCenterSetting({ id: previewSetting.id, input })
    if (saved) reset(values)
  }

  const publish = async (values: TForm) => {
    if (!setting?.id) return

    const published = await updateChanged(setting.id, values, publishedValues, isDefaultDomainDisabled ? { disableDefaultDomain: false } : {})
    if (!published) return

    setIsConfirmationDialogOpen(false)
    if (previewSetting?.id && !(await updateChanged(previewSetting.id, values, previewValues))) return

    reset(values)
  }

  const handleRevert = async () => {
    if (!previewSetting?.id || !publishedValues) return
    await updateChanged(previewSetting.id, publishedValues, previewValues)
  }

  if (isLoading) return <TrustCenterSkeleton />
  if (error || !setting) return <div className="p-6 text-red-600">Error loading settings.</div>

  return (
    <FormProvider {...methods}>
      <form onSubmit={(e) => e.preventDefault()} className="w-full flex justify-center py-4">
        <div className="isolate w-full max-w-[1200px] grid gap-6" style={fixedToolbarOffset}>
          <PageHeading heading={heading} />
          <BrandingHeader
            ref={stickyChromeRef}
            previewUrl={previewUrl}
            hasUnsavedChanges={isDirty}
            hasPreviewChanges={hasPreviewChanges}
            isPreviewAvailable={isComparable}
            isFirstPublish={isDefaultDomainDisabled}
            needsUrlSetup={needsSetup}
            blockedReason={blockedReason}
            onPreview={() => void runExclusive(handleSubmit(savePreview, handleInvalid))}
            onRevert={() => void runExclusive(handleRevert)}
            onPublish={() => setIsConfirmationDialogOpen(true)}
          />
          <TrustCenterPreviewStatusNote status={trustCenter?.previewStatus} />
          <Tabs panelless value={activeTab} onValueChange={(tab) => setActiveTab(tab as TSettingTab)} className="w-full">
            <TabsList className="grid w-full max-w-[400px] grid-cols-2">
              <TabsTrigger value="preview">Preview</TabsTrigger>
              <TabsTrigger value="published">Published</TabsTrigger>
            </TabsList>
          </Tabs>
          {hasPreviewChanges && <UnpublishedChangesWarning previewUrl={previewUrl} />}
          <fieldset disabled={activeTab === 'preview' && !!blockedReason} className="contents">
            {children({ isReadOnly: activeTab === 'published', setting, previewSetting })}
          </fieldset>
        </div>

        <ConfirmationDialog
          open={isConfirmationDialogOpen}
          onOpenChange={setIsConfirmationDialogOpen}
          onConfirm={() => void runExclusive(handleSubmit(publish, handleInvalid))}
          closeOnConfirm={false}
          loading={isSaving}
          confirmationText="Publish"
          title="Publish"
          description={
            isDefaultDomainDisabled
              ? `Publishing will apply these changes to your live site and make your Trust Center publicly available at ${defaultUrl}.`
              : 'Publishing will apply these changes to your live site.'
          }
        />
        <CancelDialog isOpen={navGuard.active} onConfirm={navGuard.accept} onCancel={() => navGuard.reject()} />
      </form>
    </FormProvider>
  )
}
