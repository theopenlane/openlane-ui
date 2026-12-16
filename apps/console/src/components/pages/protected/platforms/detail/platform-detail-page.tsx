'use client'

import { MemberDisplay } from '@/components/shared/user-display/author-cell'
import { useOrgMemberMap } from '@/lib/graphql-hooks/member'
import React, { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { BreadcrumbContext } from '@/providers/BreadcrumbContext'
import { usePlatform, usePlatformAssets, usePlatformVendors, usePlatformDiagrams, useUpdatePlatform, useDeletePlatform, type PlatformDetail } from '@/lib/graphql-hooks/platform'
import { useNotification } from '@/hooks/useNotification'
import { useAccountRoles } from '@/lib/query-hooks/permissions'
import { canEdit, canDelete } from '@/lib/authz/utils'
import { useSession } from 'next-auth/react'
import { useQueryErrorNotification } from '@/hooks/useQueryErrorNotification'
import { ObjectTypes } from '@repo/codegen/src/type-names'
import { Badge } from '@theopenlane/ui/badge'
import { Button } from '@theopenlane/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@theopenlane/ui/cardpanel'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@theopenlane/ui/tabs'
import { ConfirmationDialog } from '@theopenlane/ui/confirmation-dialog'
import { Form } from '@theopenlane/ui/form'
import { Switch } from '@theopenlane/ui/switch'
import { NetworkIcon, Laptop, Building2, User, Users, Copy, Check, SquarePlus } from 'lucide-react'
import { deleteMenuAction } from '@/components/shared/crud-base/slideout-header'
import DetailHeaderActions from '@/components/shared/detail-header-actions/detail-header-actions'
import { elementAnchor } from '@/components/shared/element-anchor/element-anchor'
import SlideBarLayout from '@/components/shared/slide-bar/slide-bar'
import { parseErrorMessage } from '@/utils/graphQlErrorMatcher'
import { associationsInput, orClear, richTextOrClear, useDirtyInput, type TFieldMappers, passthrough } from '@/hooks/useDirtyInput'
import { PlatformPlatformStatus, type UpdatePlatformInput } from '@repo/codegen/src/schema'
import PlatformAssetsTable from './platform-assets-table'
import PlatformVendorsTable from './platform-vendors-table'
import PlatformGraph from './platform-graph'
import { CollapsibleHtml } from './collapsible-html'
import { PlatformDiagramsSection } from './platform-diagrams-section'
import Skeleton from '@/components/shared/skeleton/skeleton'
import usePlateEditor from '@/components/shared/plate/usePlateEditor'
import useFormSchema, { type EditPlatformFormData } from '../hooks/use-form-schema'
import { normalizeResponsibilityField, responsibilityInput, responsibilityTargetFor } from '@/components/shared/crud-base/form-fields/responsibility-field-utils'
import { toHumanLabel } from '@/utils/strings'
import { CustomEnumChipCell } from '@/components/shared/crud-base/columns/custom-enum-chip-cell'
import StepBasicInfo from '../create/steps/step-basic-info'
import StepBusinessPurpose from '../create/steps/step-business-purpose'
import StepDataFlow from '../create/steps/step-data-flow'
import StepTrustBoundary from '../create/steps/step-trust-boundary'
import StepAuditScope from '../create/steps/step-audit-scope'
import StepOwnership from '../create/steps/step-ownership'
import StepLinkAssetsVendors from '../create/steps/step-link-assets-vendors'
import EvidenceDetailsSheet from '@/components/pages/protected/evidence/evidence-details-sheet'

interface PlatformDetailPageProps {
  platformId: string
  onCreatePlatform?: () => void
}

const STATUS_VARIANT: Record<PlatformPlatformStatus, 'green' | 'secondary'> = {
  [PlatformPlatformStatus.ACTIVE]: 'green',
  [PlatformPlatformStatus.INACTIVE]: 'secondary',
  [PlatformPlatformStatus.RETIRED]: 'secondary',
}

const platformResponsibilityTarget = responsibilityTargetFor<UpdatePlatformInput>()
const PLATFORM_BUSINESS_OWNER = platformResponsibilityTarget('businessOwner')
const PLATFORM_TECHNICAL_OWNER = platformResponsibilityTarget('technicalOwner')
const PLATFORM_INTERNAL_OWNER = platformResponsibilityTarget('internalOwner')
const PLATFORM_SECURITY_OWNER = platformResponsibilityTarget('securityOwner')

const PLATFORM_UPDATE_FIELDS = {
  description: orClear('clearDescription'),
  businessPurpose: richTextOrClear('clearBusinessPurpose'),
  dataFlowSummary: richTextOrClear('clearDataFlowSummary'),
  trustBoundaryDescription: richTextOrClear('clearTrustBoundaryDescription'),
  environmentName: orClear('clearEnvironmentName'),
  scopeName: orClear('clearScopeName'),
  containsPii: orClear('clearContainsPii'),
  platformOwner: (platformOwner) => (platformOwner?.type === 'user' && platformOwner.value ? { platformOwnerID: platformOwner.value } : { clearPlatformOwner: true }),
  businessOwner: responsibilityInput(PLATFORM_BUSINESS_OWNER),
  technicalOwner: responsibilityInput(PLATFORM_TECHNICAL_OWNER),
  internalOwner: responsibilityInput(PLATFORM_INTERNAL_OWNER),
  securityOwner: responsibilityInput(PLATFORM_SECURITY_OWNER),
  assetIDs: associationsInput('assetIDs'),
  outOfScopeAssetIDs: associationsInput('outOfScopeAssetIDs'),
  entityIDs: associationsInput('entityIDs'),
  outOfScopeVendorIDs: associationsInput('outOfScopeVendorIDs'),
  name: passthrough,
  status: passthrough,
} satisfies TFieldMappers<EditPlatformFormData, UpdatePlatformInput>

const PlatformDetailPage: React.FC<PlatformDetailPageProps> = ({ platformId, onCreatePlatform }) => {
  const router = useRouter()
  const { setCrumbs } = React.use(BreadcrumbContext)
  const { successNotification, errorNotification } = useNotification()
  const plateEditorHelper = usePlateEditor()
  const { form } = useFormSchema()
  const buildDirtyInput = useDirtyInput(form)

  const { data, isLoading } = usePlatform(platformId)
  const { inScopeAssets, outOfScopeAssets, isPending: isAssetsPending, isSuccess: isAssetsLoaded, error: assetsError } = usePlatformAssets(platformId)
  const { inScopeVendors, outOfScopeVendors, isPending: isVendorsPending, isSuccess: isVendorsLoaded, error: vendorsError } = usePlatformVendors(platformId)
  const { diagrams, isPending: isDiagramsPending } = usePlatformDiagrams(platformId)
  const { data: permission } = useAccountRoles(ObjectTypes.PLATFORM, platformId)
  const { data: session } = useSession()
  const { mutateAsync: deletePlatform } = useDeletePlatform()
  const { mutateAsync: updatePlatformMutation, isPending: isUpdatePending } = useUpdatePlatform()

  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const [copiedEmail, setCopiedEmail] = useState<string | null>(null)
  const [hideOutOfScope, setHideOutOfScope] = useState(true)

  const platform = data?.platform
  const { userMap } = useOrgMemberMap([platform?.platformOwnerID, platform?.businessOwnerUserID, platform?.technicalOwnerUserID, platform?.internalOwnerUserID, platform?.securityOwnerUserID])
  const resolveOwner = (id: string | null | undefined, user: PlatformDetail['platformOwner'] | undefined) => {
    const member = id ? userMap[id] : undefined
    const owner = user ?? member
    if (!owner) return null

    return { id: owner.id, displayName: owner.displayName, email: user?.email, isDeleted: member?.isDeleted }
  }

  const platformOwner = resolveOwner(platform?.platformOwnerID, platform?.platformOwner)
  const businessOwnerUser = resolveOwner(platform?.businessOwnerUserID, platform?.businessOwnerUser)
  const technicalOwnerUser = resolveOwner(platform?.technicalOwnerUserID, platform?.technicalOwnerUser)
  const internalOwnerUser = resolveOwner(platform?.internalOwnerUserID, platform?.internalOwnerUser)
  const securityOwnerUser = resolveOwner(platform?.securityOwnerUserID, platform?.securityOwnerUser)

  const areLinksPending = isAssetsPending || isVendorsPending
  const areLinksLoaded = isAssetsLoaded && isVendorsLoaded
  const canEditPlatform = canEdit(permission?.roles, session)
  const canDeletePlatform = canDelete(permission?.roles)

  useQueryErrorNotification({ error: assetsError, description: 'Failed to load the assets linked to this platform' })
  useQueryErrorNotification({ error: vendorsError, description: 'Failed to load the vendors linked to this platform' })

  useEffect(() => {
    setIsEditing(false)
  }, [platformId])

  useEffect(() => {
    setCrumbs([
      { label: 'Home', href: '/dashboard' },
      { label: 'Registry', href: '/registry' },
      { label: 'Platforms', href: '/registry/platforms' },
      { label: platform?.name ?? '', isLoading },
    ])
  }, [setCrumbs, platform?.name, isLoading])

  const buildEditFormValues = (platform: PlatformDetail) => ({
    name: platform.name ?? '',
    description: platform.description ?? '',
    status: platform.status,
    businessPurpose: platform.businessPurpose ?? undefined,
    dataFlowSummary: platform.dataFlowSummary ?? undefined,
    trustBoundaryDescription: platform.trustBoundaryDescription ?? undefined,
    scopeName: platform.scopeName,
    environmentName: platform.environmentName,
    containsPii: platform.containsPii ?? false,
    platformOwner: platform.platformOwnerID ? { type: 'user' as const, value: platform.platformOwnerID, displayName: platformOwner?.displayName ?? platform.platformOwnerID } : undefined,
    businessOwner: normalizeResponsibilityField({
      personnel: platform.businessOwnerIdentityHolder,
      user: businessOwnerUser,
      group: platform.businessOwnerGroup ? { id: platform.businessOwnerGroup.id, displayName: platform.businessOwnerGroup.name } : null,
      stringValue: platform.businessOwner,
    }),
    technicalOwner: normalizeResponsibilityField({
      personnel: platform.technicalOwnerIdentityHolder,
      user: technicalOwnerUser,
      group: platform.technicalOwnerGroup ? { id: platform.technicalOwnerGroup.id, displayName: platform.technicalOwnerGroup.name } : null,
      stringValue: platform.technicalOwner,
    }),
    internalOwner: normalizeResponsibilityField({
      personnel: platform.internalOwnerIdentityHolder,
      user: internalOwnerUser,
      group: platform.internalOwnerGroup ? { id: platform.internalOwnerGroup.id, displayName: platform.internalOwnerGroup.name } : null,
      stringValue: platform.internalOwner,
    }),
    securityOwner: normalizeResponsibilityField({
      personnel: platform.securityOwnerIdentityHolder,
      user: securityOwnerUser,
      group: platform.securityOwnerGroup ? { id: platform.securityOwnerGroup.id, displayName: platform.securityOwnerGroup.name } : null,
      stringValue: platform.securityOwner,
    }),
    assetIDs: inScopeAssets.map((asset) => asset.id),
    outOfScopeAssetIDs: outOfScopeAssets.map((asset) => asset.id),
    entityIDs: inScopeVendors.map((vendor) => vendor.id),
    outOfScopeVendorIDs: outOfScopeVendors.map((vendor) => vendor.id),
  })

  const handleEdit = () => {
    if (!platform) return
    form.reset(buildEditFormValues(platform))
    setIsEditing(true)
  }

  const handleCancel = () => {
    setIsEditing(false)
    form.reset()
  }

  const onSubmit = async (data: EditPlatformFormData) => {
    try {
      const input = await buildDirtyInput<UpdatePlatformInput>(data, PLATFORM_UPDATE_FIELDS)

      if (Object.keys(input).length === 0) {
        form.reset()
        setIsEditing(false)
        return
      }

      await updatePlatformMutation({ updatePlatformId: platformId, input })
      successNotification({ title: 'Platform updated', description: 'The platform was successfully updated.' })
      setIsEditing(false)
    } catch (error) {
      errorNotification({ title: 'Error', description: parseErrorMessage(error) })
    }
  }

  const handleDelete = async () => {
    try {
      await deletePlatform({ deletePlatformId: platformId })
      successNotification({ title: 'Platform deleted', description: 'The platform was successfully deleted.' })
      router.push('/registry/platforms')
    } catch (error) {
      errorNotification({ title: 'Error', description: parseErrorMessage(error) })
    }
  }

  if (isLoading) {
    return (
      <div className="space-y-4 p-6">
        <Skeleton width="16rem" height="2.5rem" />
        <Skeleton width="100%" height="8rem" />
        <Skeleton width="100%" height="12rem" />
      </div>
    )
  }

  if (!platform) return null

  const renderOwner = (label: string, icon: React.ReactNode, owner: ReturnType<typeof resolveOwner>, fallbackName?: string | null) => {
    const name = owner?.displayName ?? fallbackName
    const email = owner?.email
    if (!name && !email) return null

    return (
      <div className="flex flex-col items-start gap-1 text-sm">
        <span className="text-muted-foreground shrink-0">{label}</span>
        <MemberDisplay isDeleted={owner?.isDeleted} displayName={name}>
          <div className="flex flex-wrap items-center gap-1.5">
            {icon}
            <span className="min-w-0 wrap-anywhere">{name || email}</span>
            {name && email && <span className="min-w-0 wrap-anywhere text-muted-foreground text-xs">({email})</span>}
            {email && (
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(email)
                  setCopiedEmail(email)
                  setTimeout(() => setCopiedEmail(null), 2000)
                }}
                className="text-muted-foreground hover:text-foreground transition-colors"
                aria-label="Copy email"
              >
                {copiedEmail === email ? <Check size={12} /> : <Copy size={12} />}
              </button>
            )}
          </div>
        </MemberDisplay>
      </div>
    )
  }

  const renderHtml = (html: string) => {
    return plateEditorHelper.convertToReadOnly(html)
  }

  const headerActions = (
    <DetailHeaderActions
      isEditing={isEditing}
      onCancel={handleCancel}
      isSaving={isUpdatePending}
      onEdit={canEditPlatform ? handleEdit : undefined}
      editLabel="Edit platform"
      editDisabledReason={areLinksLoaded ? undefined : 'Loading the assets and vendors linked to this platform.'}
      actions={
        onCreatePlatform && (
          <Button icon={<SquarePlus />} iconPosition="left" onClick={onCreatePlatform}>
            Create Platform
          </Button>
        )
      }
      menuAnchor={elementAnchor('platform-actions-menu')}
      menuActions={[canDeletePlatform && deleteMenuAction(() => setIsDeleteDialogOpen(true))]}
    />
  )

  const ownershipSidebar = (
    <div className="space-y-4">
      <Card>
        <CardHeader className="pb-0 p-0">
          <CardTitle className="text-sm font-medium">Ownership</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 pt-1">
          {platformOwner && renderOwner('Platform Owner', <User size={14} className="text-muted-foreground" />, platformOwner)}
          {(businessOwnerUser || platform.businessOwnerGroup || platform.businessOwner) &&
            renderOwner(
              'Business Owner',
              platform.businessOwnerGroup ? <Users size={14} className="text-muted-foreground" /> : <User size={14} className="text-muted-foreground" />,
              businessOwnerUser,
              platform.businessOwnerGroup?.name ?? platform.businessOwner,
            )}
          {(technicalOwnerUser || platform.technicalOwnerGroup || platform.technicalOwner) &&
            renderOwner(
              'Technical Owner',
              platform.technicalOwnerGroup ? <Users size={14} className="text-muted-foreground" /> : <User size={14} className="text-muted-foreground" />,
              technicalOwnerUser,
              platform.technicalOwnerGroup?.name ?? platform.technicalOwner,
            )}
          {(internalOwnerUser || platform.internalOwnerGroup || platform.internalOwner) &&
            renderOwner(
              'Internal Owner',
              platform.internalOwnerGroup ? <Users size={14} className="text-muted-foreground" /> : <User size={14} className="text-muted-foreground" />,
              internalOwnerUser,
              platform.internalOwnerGroup?.name ?? platform.internalOwner,
            )}
          {(securityOwnerUser || platform.securityOwnerGroup || platform.securityOwner) &&
            renderOwner(
              'Security Owner',
              platform.securityOwnerGroup ? <Users size={14} className="text-muted-foreground" /> : <User size={14} className="text-muted-foreground" />,
              securityOwnerUser,
              platform.securityOwnerGroup?.name ?? platform.securityOwner,
            )}
          {!platformOwner &&
            !businessOwnerUser &&
            !platform.businessOwnerGroup &&
            !platform.businessOwner &&
            !platform.technicalOwner &&
            !technicalOwnerUser &&
            !platform.technicalOwnerGroup &&
            !platform.internalOwner &&
            !internalOwnerUser &&
            !platform.internalOwnerGroup &&
            !platform.securityOwner &&
            !securityOwnerUser &&
            !platform.securityOwnerGroup && <p className="text-sm text-muted-foreground">No owners assigned.</p>}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3 p-0">
          <div className="flex items-center justify-between mr-2">
            <CardTitle className="text-sm font-medium flex items-center gap-1.5">
              <NetworkIcon size={14} />
              Graph
            </CardTitle>
            {(outOfScopeAssets.length > 0 || outOfScopeVendors.length > 0) && (
              <div className="flex items-center gap-1.5">
                <label htmlFor="scope-toggle" className="text-xs text-muted-foreground cursor-pointer select-none whitespace-nowrap">
                  In-scope only
                </label>
                <Switch id="scope-toggle" checked={hideOutOfScope} onCheckedChange={setHideOutOfScope} className="scale-75" />
              </div>
            )}
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {areLinksPending ? (
            <Skeleton width="100%" height="12rem" />
          ) : (
            <PlatformGraph
              platform={platform}
              inScopeAssets={inScopeAssets}
              outOfScopeAssets={hideOutOfScope ? [] : outOfScopeAssets}
              inScopeVendors={inScopeVendors}
              outOfScopeVendors={hideOutOfScope ? [] : outOfScopeVendors}
            />
          )}
        </CardContent>
      </Card>
    </div>
  )

  const editFormContent = (
    <div className="space-y-6">
      <div>
        <h3 className="text-sm font-semibold mb-3">Basic Info</h3>
        <StepBasicInfo />
      </div>
      <div>
        <h3 className="text-sm font-semibold mb-3">Business Purpose</h3>
        <StepBusinessPurpose />
      </div>
      <div>
        <h3 className="text-sm font-semibold mb-3">Data Flow</h3>
        <StepDataFlow />
      </div>
      <div>
        <h3 className="text-sm font-semibold mb-3">Trust Boundary</h3>
        <StepTrustBoundary />
      </div>
      <div>
        <h3 className="text-sm font-semibold mb-3">Audit Scope</h3>
        <StepAuditScope />
      </div>
      <div>
        <h3 className="text-sm font-semibold mb-3">Ownership</h3>
        <StepOwnership />
      </div>
      <div>
        <h3 className="text-sm font-semibold mb-3">Assets &amp; Vendors</h3>
        <StepLinkAssetsVendors />
      </div>
    </div>
  )

  const header = (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-2 flex-wrap min-w-0">
          <h1 className="text-2xl font-semibold truncate min-w-0 max-w-full">{platform.name}</h1>
          {platform.status && <Badge variant={STATUS_VARIANT[platform.status as PlatformPlatformStatus] ?? 'outline'}>{toHumanLabel(platform.status)}</Badge>}
          {platform.scopeName && <CustomEnumChipCell value={platform.scopeName} field="scope" />}
          {platform.environmentName && <CustomEnumChipCell value={platform.environmentName} field="environment" />}
          {platform.containsPii && (
            <Badge variant="outline" className="flex items-center gap-1 text-xs">
              <div className="shrink-0 w-2 h-2 rounded-full bg-red-500" />
              Contains PII
            </Badge>
          )}
        </div>
        {headerActions}
      </div>
      {platform.description && <p className="text-sm text-muted-foreground break-words">{platform.description}</p>}
    </div>
  )

  const viewContent = (
    <>
      {(platform.businessPurpose || platform.dataFlowSummary || platform.trustBoundaryDescription) && (
        <div className="grid gap-4">
          {platform.businessPurpose && (
            <Card>
              <CardHeader className="p-0">
                <CardTitle className="text-sm font-medium text-muted-foreground">Business Purpose</CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <CollapsibleHtml>
                  <div className="text-sm prose prose-sm dark:prose-invert max-w-none">{renderHtml(platform.businessPurpose)}</div>
                </CollapsibleHtml>
              </CardContent>
            </Card>
          )}
          {platform.dataFlowSummary && (
            <Card>
              <CardHeader className="p-0">
                <CardTitle className="text-sm font-medium text-muted-foreground">Data Flow Summary</CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <CollapsibleHtml>
                  <div className="text-sm prose prose-sm dark:prose-invert max-w-none">{renderHtml(platform.dataFlowSummary)}</div>
                </CollapsibleHtml>
              </CardContent>
            </Card>
          )}
          {platform.trustBoundaryDescription && (
            <Card>
              <CardHeader className="p-0">
                <CardTitle className="text-sm font-medium text-muted-foreground">Trust Boundary</CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <CollapsibleHtml>
                  <div className="text-sm prose prose-sm dark:prose-invert max-w-none">{renderHtml(platform.trustBoundaryDescription)}</div>
                </CollapsibleHtml>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      <PlatformDiagramsSection platformId={platformId} platformName={platform.name} canEdit={canEditPlatform} diagrams={diagrams} isLoading={isDiagramsPending} />

      <Tabs defaultValue="assets">
        <TabsList>
          <TabsTrigger value="assets" className="flex items-center gap-1.5 pl-2">
            <Laptop size={14} />
            Assets
            <Badge variant="secondary" className="ml-1 text-xs">
              {isAssetsPending ? '–' : inScopeAssets.length + outOfScopeAssets.length}
            </Badge>
          </TabsTrigger>
          <TabsTrigger value="vendors" className="flex items-center gap-1.5 pl-2">
            <Building2 size={14} />
            Vendors
            <Badge variant="secondary" className="ml-1 text-xs">
              {isVendorsPending ? '–' : inScopeVendors.length + outOfScopeVendors.length}
            </Badge>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="assets" className="mt-4">
          {isAssetsPending ? <Skeleton width="100%" height="8rem" /> : <PlatformAssetsTable inScopeAssets={inScopeAssets} outOfScopeAssets={outOfScopeAssets} />}
        </TabsContent>

        <TabsContent value="vendors" className="mt-4">
          {isVendorsPending ? <Skeleton width="100%" height="8rem" /> : <PlatformVendorsTable inScopeVendors={inScopeVendors} outOfScopeVendors={outOfScopeVendors} />}
        </TabsContent>
      </Tabs>
    </>
  )

  const mainContent = (
    <div className="flex flex-col gap-6 pb-10">
      {header}
      {isEditing ? editFormContent : viewContent}
    </div>
  )

  return (
    <>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)}>
          <SlideBarLayout sidebarTitle="Details" sidebarContent={ownershipSidebar} slideOpen={isEditing} initialWidth={420} collapsedContentClassName="pr-6">
            {mainContent}
          </SlideBarLayout>
        </form>
      </Form>

      <ConfirmationDialog
        open={isDeleteDialogOpen}
        onOpenChange={setIsDeleteDialogOpen}
        title="Delete Platform"
        description={`Are you sure you want to delete "${platform.name}"? This action cannot be undone.`}
        onConfirm={() => {
          void handleDelete()
        }}
      />

      <EvidenceDetailsSheet />
    </>
  )
}

export default PlatformDetailPage
