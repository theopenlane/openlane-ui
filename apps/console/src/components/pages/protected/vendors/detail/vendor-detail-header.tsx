'use client'

import React, { useMemo, useState } from 'react'
import { useFormContext } from 'react-hook-form'
import { usePersistFormField, type TPersistOptions } from '@/components/shared/crud-base/persist-form-field'
import { Input } from '@theopenlane/ui/input'
import { Badge } from '@theopenlane/ui/badge'
import { Building2, PencilIcon, CogIcon, CheckIcon, PlusIcon, ServerIcon } from 'lucide-react'
import { useSession } from 'next-auth/react'
import { ObjectTypes } from '@repo/codegen/src/type-names'
import { canDelete, hasPermission } from '@/lib/authz/utils'
import { AccessEnum } from '@/lib/authz/enums/access-enum'
import { useOrganizationRoles } from '@/lib/query-hooks/permissions'
import { useHasObjectType } from '@/lib/subscription-plan/hooks/use-module-access'
import { HoverPencilWrapper } from '@/components/shared/hover-pencil-wrapper/hover-pencil-wrapper'
import { VendorLogoDialog } from '../vendor-logo-dialog'
import { useUpdateEntityLogo, useVendorInstallations, vendorDisplayName } from '@/lib/graphql-hooks/entity'
import { useCanManageIntegrations } from '@/lib/authz/use-can-manage-integrations'
import { useIntegrationProviders } from '@/lib/query-hooks/integrations'
import { matchProviderByVendorName } from '@/lib/integrations/utils'
import { useNotification } from '@/hooks/useNotification'
import { isEmptyInputValue } from '@/hooks/useDirtyInput'
import type { TAccessRole } from '@/types/authz'
import type { EntityQuery, UpdateEntityInput } from '@repo/codegen/src/schema'
import { useImageFallback } from '@/hooks/useImageFallback'
import { storedLogoUrl } from '@/lib/stored-image'
import { MergeRecordsSheet } from '@/components/shared/merge-records/merge-records-sheet'
import { vendorMergeConfig } from '@/components/shared/merge-records/configs/vendor-merge-config'
import { deleteMenuAction, mergeMenuAction } from '@/components/shared/crud-base/slideout-header'
import DetailHeaderActions from '@/components/shared/detail-header-actions/detail-header-actions'
import { elementAnchor } from '@/components/shared/element-anchor/element-anchor'
import { AddToTrustCenterDialog } from './add-to-trust-center/add-to-trust-center-dialog'
import type { EditVendorFormData } from '../hooks/use-form-schema'

interface VendorDetailHeaderProps {
  vendor: EntityQuery['entity']
  isEditing: boolean
  canEditVendor: boolean
  onEdit: (e: React.MouseEvent<HTMLButtonElement>) => void
  onCancel: (e: React.MouseEvent<HTMLButtonElement>) => void
  onDeleteClick: () => void
  permissionRoles?: TAccessRole[]
  handleUpdateField: (input: UpdateEntityInput, options?: TPersistOptions) => Promise<void>
  onMergeComplete?: () => void
}

const VendorDetailHeader: React.FC<VendorDetailHeaderProps> = ({ vendor, isEditing, canEditVendor, onEdit, onCancel, onDeleteClick, permissionRoles, handleUpdateField, onMergeComplete }) => {
  const canDeleteVendor = canDelete(permissionRoles)
  const [mergeOpen, setMergeOpen] = useState(false)
  const { data: session } = useSession()
  const { data: orgPermission } = useOrganizationRoles()
  const hasTrustCenter = useHasObjectType(ObjectTypes.TRUST_CENTER)
  const canAddToTrustCenter = hasTrustCenter && hasPermission(orgPermission?.roles, AccessEnum.CanCreateTrustCenterSubprocessor, session)
  const [addToTrustCenterOpen, setAddToTrustCenterOpen] = useState(false)
  const { register, resetField } = useFormContext<EditVendorFormData>()
  const persistField = usePersistFormField<EditVendorFormData>()
  const [inlineEditing, setInlineEditing] = useState<'name' | 'displayName' | null>(null)
  const [localValue, setLocalValue] = useState('')
  const [originalValue, setOriginalValue] = useState('')
  const [logoDialogOpen, setLogoDialogOpen] = useState(false)
  const { mutateAsync: updateLogo, isPending: isLogoUploading } = useUpdateEntityLogo()
  const { successNotification, errorNotification } = useNotification()
  const { canManageIntegrations } = useCanManageIntegrations()
  const { installations, isSuccess: installationsResolved } = useVendorInstallations(vendor.id, canManageIntegrations)
  const hasIntegration = installations.length > 0
  const integrationDefId = installations[0]?.definitionID ?? ''

  const { data: providersData } = useIntegrationProviders()
  const matchedProvider = useMemo(
    () => (hasIntegration ? undefined : matchProviderByVendorName(vendor.name, vendor.displayName, providersData?.providers ?? [])),
    [hasIntegration, vendor.name, vendor.displayName, providersData?.providers],
  )

  const logo = useImageFallback([storedLogoUrl(vendor.logoFileID)])
  const headingField = vendor.displayName ? 'displayName' : 'name'
  const headingLabel = vendorDisplayName(vendor)

  const handleLogoSelect = async (file: File) => {
    try {
      await updateLogo({ updateEntityId: vendor.id, input: {}, logoFile: file })
      successNotification({ title: 'Logo updated', description: 'The vendor logo was successfully updated.' })
    } catch (error) {
      errorNotification({ title: 'Failed to update logo' })
      throw error
    }
  }

  const handleBlur = async (field: 'name' | 'displayName') => {
    if (localValue !== originalValue) {
      register(field)
      const input = field === 'displayName' && isEmptyInputValue(localValue) ? { clearDisplayName: true } : { [field]: localValue }
      await persistField(field, localValue, (options) => handleUpdateField(input, options))
    }
    setInlineEditing(null)
  }

  const handleEscape = (field: 'name' | 'displayName') => {
    resetField(field)
    setInlineEditing(null)
  }

  const startEditing = (field: 'name' | 'displayName') => {
    if (!canEditVendor || isEditing) return
    const current = (field === 'name' ? vendor.name : vendor.displayName) ?? ''
    setOriginalValue(current)
    setLocalValue(current)
    setInlineEditing(field)
  }

  const renderInlineField = (field: 'name' | 'displayName') => {
    return (
      <Input
        autoFocus
        value={localValue}
        onChange={(e) => setLocalValue(e.target.value)}
        className={field === headingField ? 'text-2xl font-semibold h-auto py-1' : 'text-sm h-auto py-0.5'}
        onBlur={() => handleBlur(field)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.currentTarget.blur()
          if (e.key === 'Escape') handleEscape(field)
        }}
      />
    )
  }

  return (
    <>
      <div className="flex justify-between items-start gap-4">
        <div className="flex items-center gap-4 min-w-0 flex-1">
          <button
            type="button"
            className="group/logo relative flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-muted overflow-hidden border-0 p-0 cursor-pointer"
            onClick={() => canEditVendor && setLogoDialogOpen(true)}
            disabled={!canEditVendor}
            aria-label="Edit vendor logo"
          >
            {logo.src ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={logo.src} onError={logo.onError} alt={headingLabel} className="h-full w-full object-contain p-1" />
            ) : (
              <Building2 size={24} className="text-muted-foreground" />
            )}
            {canEditVendor && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition-opacity group-hover/logo:opacity-100 rounded-lg">
                <PencilIcon size={16} className="text-white" />
              </div>
            )}
          </button>
          <div className="flex flex-col gap-1 min-w-0 flex-1">
            {isEditing ? (
              <Input {...register('displayName')} className="text-2xl font-semibold h-auto py-1" placeholder="Display name" />
            ) : inlineEditing === headingField ? (
              renderInlineField(headingField)
            ) : (
              <div className="flex items-center gap-2 min-w-0">
                <HoverPencilWrapper showPencil={canEditVendor} onPencilClick={() => startEditing(headingField)} className="min-w-0">
                  <h1 className="text-2xl font-semibold truncate" onDoubleClick={() => startEditing(headingField)}>
                    {headingLabel}
                  </h1>
                </HoverPencilWrapper>
                {vendor.approvedForUse && (
                  <Badge variant="green" className="shrink-0">
                    Approved
                  </Badge>
                )}
                {hasIntegration && (
                  <Badge variant="green" className="shrink-0 flex items-center gap-1">
                    <CheckIcon size={11} strokeWidth={2.5} />
                    Integration
                  </Badge>
                )}
              </div>
            )}
            {isEditing ? (
              <Input {...register('name')} className="text-sm h-auto py-0.5" placeholder="Name" />
            ) : (
              headingField === 'displayName' &&
              (inlineEditing === 'name' ? (
                renderInlineField('name')
              ) : (
                <HoverPencilWrapper showPencil={canEditVendor} onPencilClick={() => startEditing('name')} className="min-w-0">
                  <p className="text-sm text-muted-foreground truncate" onDoubleClick={() => startEditing('name')}>
                    {vendor.name}
                  </p>
                </HoverPencilWrapper>
              ))
            )}
          </div>
        </div>

        <DetailHeaderActions
          isEditing={isEditing}
          onCancel={onCancel}
          onEdit={canEditVendor ? onEdit : undefined}
          editLabel="Edit vendor"
          menuAnchor={elementAnchor('vendor-actions-menu')}
          menuActions={[
            canEditVendor &&
              installationsResolved &&
              !hasIntegration &&
              matchedProvider && {
                key: 'add-integration',
                label: 'Add Integration',
                icon: <PlusIcon size={16} strokeWidth={2} />,
                href: `/automation/integrations/${matchedProvider.id}?vendorId=${vendor.id}`,
              },
            canEditVendor &&
              canManageIntegrations &&
              hasIntegration &&
              integrationDefId !== '' && {
                key: 'configure-integration',
                label: 'Configure Integration',
                icon: <CogIcon size={16} strokeWidth={2} />,
                href: `/automation/integrations/${integrationDefId}`,
              },
            canAddToTrustCenter && {
              key: 'add-to-trust-center',
              label: 'Add to Trust Center',
              icon: <ServerIcon size={16} strokeWidth={2} />,
              onClick: () => setAddToTrustCenterOpen(true),
            },
            canEditVendor && mergeMenuAction(() => setMergeOpen(true)),
            canDeleteVendor && deleteMenuAction(onDeleteClick),
          ]}
        />
      </div>

      {canEditVendor && <MergeRecordsSheet open={mergeOpen} onOpenChange={setMergeOpen} config={vendorMergeConfig} primaryId={vendor.id} onMergeComplete={onMergeComplete} />}
      {canAddToTrustCenter && <AddToTrustCenterDialog vendor={vendor} canLinkVendor={canEditVendor} open={addToTrustCenterOpen} onOpenChange={setAddToTrustCenterOpen} />}

      <VendorLogoDialog
        open={logoDialogOpen}
        onOpenChange={setLogoDialogOpen}
        vendorName={vendor.name ?? ''}
        vendorDisplayName={vendor.displayName ?? undefined}
        domains={vendor.domains ?? undefined}
        onLogoSelect={handleLogoSelect}
        isLoading={isLogoUploading}
      />
    </>
  )
}

export default VendorDetailHeader
