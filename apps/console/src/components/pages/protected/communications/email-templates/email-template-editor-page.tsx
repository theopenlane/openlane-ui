'use client'

import React, { useEffect, useMemo, useRef, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useDebounce } from '@uidotdev/usehooks'
import { Button } from '@theopenlane/ui/button'
import { Tabs, TabsList, TabsTrigger } from '@theopenlane/ui/tabs'
import { PageHeading } from '@theopenlane/ui/page-heading'
import { ArrowLeft, Monitor, SaveIcon, Smartphone } from 'lucide-react'
import { BreadcrumbContext } from '@/providers/BreadcrumbContext'
import { useCreateEmailTemplate, useUpdateEmailTemplate, useEmailTemplate, useEmailTemplateCatalog, usePreviewEmailTemplateHtml } from '@/lib/graphql-hooks/email-template'
import { useNotification } from '@/hooks/useNotification'
import { useOrganization } from '@/hooks/useOrganization'
import { isNotFoundError, parseErrorMessage } from '@/utils/graphQlErrorMatcher'
import { diffBuiltInput } from '@/utils/input-diff'
import { type UpdateEmailTemplateInput } from '@repo/codegen/src/schema'
import { buildCampaignEmailTemplateInput } from '@/lib/email-template-input'
import { catalogEntryForType, EmailTemplateType, emailTemplateTypeForKey, emailTemplateTypesInCatalog } from '@/lib/email-template-type'
import { DisabledReasonTooltip } from '@/components/shared/disabled-reason-tooltip/disabled-reason-tooltip'
import { EmailTemplateBasicFields } from './email-template-basic-fields'
import { catalogInitialConfig } from './email-template-defaults'
import { useEmailTemplateSaveBlockedReason } from './email-template-config-form'
import { EmailTemplateConfiguration } from './email-template-configuration'
import { EmailTemplatePreview, type EmailPreviewViewport } from './email-template-preview'
import { EmailTemplateBrandingDetect } from './email-template-branding-detect'
import { applyEmailBranding, type TEmailBrandingSuggestion } from './email-template-branding'
import { EMAIL_TEMPLATES_HREF, readEmailTemplateEditorParams } from '@/constants/email-template-routes'

type EmailTemplateEditorValues = {
  name: string
  active: boolean
  defaults: Record<string, unknown>
}

const buildUpdateInput = (values: EmailTemplateEditorValues): UpdateEmailTemplateInput => ({
  name: values.name.trim(),
  defaults: values.defaults,
  active: values.active,
})

const PREVIEW_VIEWPORTS: Array<{ value: EmailPreviewViewport; label: string; icon: React.ReactNode }> = [
  { value: 'desktop', label: 'Desktop', icon: <Monitor size={14} /> },
  { value: 'mobile', label: 'Mobile', icon: <Smartphone size={14} /> },
]

const EmailTemplateEditor: React.FC = () => {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { id: templateId, type: requestedType } = readEmailTemplateEditorParams(searchParams)
  const isEditMode = !!templateId

  const { setCrumbs } = React.use(BreadcrumbContext)

  const [mounted, setMounted] = useState(false)
  const [active, setActive] = useState(true)
  const [name, setName] = useState('')
  const [selectedKey, setSelectedKey] = useState('')
  const [viewport, setViewport] = useState<EmailPreviewViewport>('desktop')
  const [configData, setConfigData] = useState<Record<string, unknown>>({})
  const initializedIdRef = useRef<string | null>(null)
  const baselineRef = useRef<EmailTemplateEditorValues | undefined>(undefined)
  const savingRef = useRef(false)

  const { entries, isLoading: isCatalogLoading } = useEmailTemplateCatalog()
  const { data: templateData, isPending: isTemplatePending, error: templateError } = useEmailTemplate(isEditMode ? templateId : undefined)
  const { mutateAsync: createEmailTemplate, isPending: isCreating } = useCreateEmailTemplate()
  const { mutateAsync: updateEmailTemplate, isPending: isUpdating } = useUpdateEmailTemplate()
  const { successNotification, errorNotification } = useNotification()

  const isPending = isCreating || isUpdating
  const title = isEditMode ? 'Edit Email Template' : 'Create Email Template'

  const selectedEntry = useMemo(() => entries.find((e) => e.key === selectedKey), [entries, selectedKey])
  const selectedType = emailTemplateTypeForKey(selectedKey)
  const typeOptions = useMemo(() => Array.from(new Set([...emailTemplateTypesInCatalog(entries), selectedType])), [entries, selectedType])
  const debouncedConfigData = useDebounce(configData, 400)

  const {
    previewHtml,
    isFetching: isPreviewFetching,
    errorMessage: previewErrorMessage,
  } = usePreviewEmailTemplateHtml({
    key: selectedKey,
    defaults: debouncedConfigData,
    fallbackHtml: selectedEntry?.htmlPreview,
    enabled: !!selectedEntry,
  })

  const saveBlockedReason = useEmailTemplateSaveBlockedReason(name, selectedEntry?.configSchema, configData)

  const isCatalogDrift = isEditMode && !!selectedKey && entries.length > 0 && !selectedEntry

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    setCrumbs([
      { label: 'Home', href: '/dashboard' },
      { label: 'Automation', href: '/automation' },
      { label: 'Email Templates', href: EMAIL_TEMPLATES_HREF },
      { label: title, href: '#' },
    ])
  }, [setCrumbs, title])

  useEffect(() => {
    if (isEditMode) return
    if (selectedKey || entries.length === 0) return
    const initial = catalogEntryForType(entries, requestedType ?? EmailTemplateType.GENERAL) ?? entries[0]
    setSelectedKey(initial.key)
    setConfigData(catalogInitialConfig(initial))
  }, [isEditMode, selectedKey, entries, requestedType])

  useEffect(() => {
    const t = templateData?.emailTemplate
    if (!isEditMode || !t || initializedIdRef.current === templateId) return
    setActive(t.active)
    setName(t.name)
    setSelectedKey(t.key)
    setConfigData(t.defaults ?? {})
    baselineRef.current = { name: t.name, active: t.active, defaults: t.defaults ?? {} }
    initializedIdRef.current = templateId ?? null
  }, [isEditMode, templateData, templateId])

  const handleCancel = () => router.push(EMAIL_TEMPLATES_HREF)

  const handleTypeChange = (type: EmailTemplateType) => {
    const entry = catalogEntryForType(entries, type)
    if (!entry || entry.key === selectedKey) return
    setSelectedKey(entry.key)
    setConfigData(catalogInitialConfig(entry))
  }

  const applyBranding = (suggestions: TEmailBrandingSuggestion[]) => setConfigData((current) => applyEmailBranding(current, suggestions))

  const handleSave = async () => {
    if (saveBlockedReason || !selectedKey || savingRef.current) return

    savingRef.current = true
    try {
      if (templateId) {
        const baseline = baselineRef.current
        const input = diffBuiltInput(buildUpdateInput({ name, active, defaults: configData }), baseline && buildUpdateInput(baseline))
        if (Object.keys(input).length > 0) {
          await updateEmailTemplate({ updateEmailTemplateId: templateId, input })
          successNotification({ title: 'Email template updated' })
        }
      } else {
        await createEmailTemplate({ input: buildCampaignEmailTemplateInput({ key: selectedKey, name, defaults: configData, active }) })
        successNotification({ title: 'Email template created' })
      }
      router.push(EMAIL_TEMPLATES_HREF)
    } catch (error) {
      errorNotification({ title: 'Error', description: parseErrorMessage(error) })
    } finally {
      savingRef.current = false
    }
  }

  if (isEditMode && !isTemplatePending && !templateData?.emailTemplate) {
    return (
      <div className="py-16 text-center text-muted-foreground">
        <p>{templateError && !isNotFoundError(templateError) ? 'Email template could not be loaded. Please try again later.' : 'Email template not found.'}</p>
        <Button variant="secondary" className="mt-4" icon={<ArrowLeft size={16} />} iconPosition="left" onClick={handleCancel}>
          Back to Email Templates
        </Button>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between gap-4">
        <PageHeading heading={title} />
        <div className="flex items-center gap-2">
          <Button variant="secondary" onClick={handleCancel} disabled={isPending}>
            Cancel
          </Button>
          <DisabledReasonTooltip reason={saveBlockedReason}>
            <Button variant="primary" onClick={handleSave} disabled={isPending || !!saveBlockedReason || !selectedKey} icon={<SaveIcon size={16} />} iconPosition="left">
              {isPending ? 'Saving...' : isEditMode ? 'Save' : 'Save Draft'}
            </Button>
          </DisabledReasonTooltip>
        </div>
      </div>

      {isEditMode && isTemplatePending ? (
        <div className="flex items-center justify-center py-12 text-muted-foreground">Loading...</div>
      ) : (
        <>
          <div className="rounded-lg border border-border bg-card p-4">
            <EmailTemplateBasicFields
              name={name}
              onNameChange={setName}
              type={selectedType}
              typeOptions={typeOptions}
              onTypeChange={handleTypeChange}
              typeLocked={isEditMode}
              active={active}
              onActiveChange={setActive}
            />
          </div>

          <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-2">
            <div className="min-w-0 rounded-lg border border-border bg-card p-4">
              <EmailTemplateConfiguration
                isCatalogLoading={isCatalogLoading}
                isCatalogDrift={isCatalogDrift}
                selectedKey={selectedKey}
                selectedEntry={selectedEntry}
                configData={configData}
                onConfigChange={setConfigData}
                readOnly={false}
                action={selectedEntry && <EmailTemplateBrandingDetect schema={selectedEntry.configSchema} onApply={applyBranding} />}
              />
            </div>

            <div className="flex min-w-0 flex-col rounded-lg border border-border bg-card xl:sticky xl:top-6 xl:max-h-[calc(100vh-13rem)]">
              <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-2">
                <span className="text-sm font-semibold">Preview</span>
                <Tabs variant="solid" panelless value={viewport} onValueChange={(value) => setViewport(value === 'mobile' ? 'mobile' : 'desktop')}>
                  <TabsList aria-label="Preview size" className="w-fit">
                    {PREVIEW_VIEWPORTS.map(({ value, label, icon }) => (
                      <TabsTrigger key={value} value={value}>
                        <span className="inline-flex items-center gap-1.5">
                          {icon}
                          {label}
                        </span>
                      </TabsTrigger>
                    ))}
                  </TabsList>
                </Tabs>
              </div>
              <div className="flex min-h-0 flex-1 flex-col p-4">
                {mounted ? (
                  <EmailTemplatePreview
                    previewHtml={previewHtml}
                    isFetching={isPreviewFetching}
                    errorMessage={previewErrorMessage}
                    isCatalogDrift={isCatalogDrift}
                    selectedKey={selectedKey}
                    viewport={viewport}
                  />
                ) : (
                  <p className="text-sm text-muted-foreground">Loading preview...</p>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  )
}

export const EmailTemplateEditorPage: React.FC = () => {
  const { currentOrgId } = useOrganization()
  return <EmailTemplateEditor key={currentOrgId ?? 'no-organization'} />
}

export default EmailTemplateEditorPage
