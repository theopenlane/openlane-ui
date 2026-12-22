import {
  useDeleteInternalPolicy,
  useGetInternalPolicyAssociationsById,
  useGetInternalPolicyDetailsById,
  useGetPolicyDiscussionById,
  useUpdateInternalPolicy,
} from '@/lib/graphql-hooks/internal-policy'
import React, { useCallback, useEffect, useMemo, useState } from 'react'
import useFormSchema, { type EditPolicyMetadataFormData } from '@/components/pages/protected/policies/view/hooks/use-form-schema.ts'
import { Form } from '@theopenlane/ui/form'
import DetailsField from '@/components/pages/protected/policies/view/fields/details-field.tsx'
import TitleField from '@/components/pages/protected/policies/view/fields/title-field.tsx'
import { ExternalLink, LockOpen, Send } from 'lucide-react'
import AuthorityCard from '@/components/pages/protected/policies/view/cards/authority-card.tsx'
import PropertiesCard from '@/components/pages/protected/policies/view/cards/properties-card.tsx'
import { InternalPolicyDocumentManagementMode, InternalPolicyDocumentStatus, InternalPolicyFrequency, type UpdateInternalPolicyInput } from '@repo/codegen/src/schema.ts'
import { AuditPropertyRows } from '@/components/shared/property-row/audit-property-rows'
import { PropertyCard } from '@/components/shared/property-row/property-card'
import TagsCard from '@/components/pages/protected/policies/view/cards/tags-card.tsx'
import { useQueryClient } from '@tanstack/react-query'
import { useNotification } from '@/hooks/useNotification.tsx'
import { canDelete, canEdit, hasPermission } from '@/lib/authz/utils'
import { AccessEnum } from '@/lib/authz/enums/access-enum'
import { ConfirmationDialog } from '@theopenlane/ui/confirmation-dialog'
import { useRouter, useSearchParams } from 'next/navigation'
import { deleteMenuAction } from '@/components/shared/crud-base/slideout-header'
import DetailHeaderActions from '@/components/shared/detail-header-actions/detail-header-actions'
import { Separator } from '@theopenlane/ui/separator'
import { SuggestedControlMappings } from '@/components/pages/protected/policies/suggested-control-mappings'
import { BreadcrumbContext } from '@/providers/BreadcrumbContext.tsx'
import SlideBarLayout from '@/components/shared/slide-bar/slide-bar.tsx'
import { useOrganization } from '@/hooks/useOrganization'
import { ManagePermissionSheet } from '@/components/shared/policy-procedure.tsx/manage-permissions-sheet'
import { ObjectAssociationNodeEnum } from '@/components/shared/object-association/types/object-association-types.ts'
import ObjectAssociationSwitch from '@/components/shared/object-association/object-association-switch.tsx'
import { parseErrorMessage } from '@/utils/graphQlErrorMatcher'
import { dateOrClear, omit, orClear, useDirtyInput, type TFieldMappers, passthrough } from '@/hooks/useDirtyInput'
import { useAssociationRemoval } from '@/hooks/useAssociationRemoval'
import { type TPersistOptions } from '@/components/shared/crud-base/persist-form-field'
import { ASSOCIATION_REMOVAL_CONFIG, POLICY_ASSOCIATION_SECTIONS, buildAssociationSections } from '@/components/shared/object-association/object-association-config'
import Loading from '@/app/(protected)/policies/[id]/view/loading'
import { useUnsavedSuggestionsGuard } from '@/components/shared/plate/useUnsavedSuggestionsGuard'
import { useAccountRoles, useOrganizationRoles } from '@/lib/query-hooks/permissions'
import { type Value } from 'platejs'
import { canonicalizeDetails, plateToHtmlOrNull } from '@/components/shared/plate/plate-utils'
import { ObjectTypes } from '@repo/codegen/src/type-names'
import { PolicyDetailTabs } from './policy-detail-tabs'
import { VersionBump } from '@/lib/enums/revision-enum'
import ExternalReferenceView from '@/components/pages/protected/policies/view/fields/external-reference-view'
import IntegrationDocumentView from '@/components/pages/protected/policies/view/fields/integration-document-view'
import { useSession } from 'next-auth/react'
import { elementAnchor } from '@/components/shared/element-anchor/element-anchor'
import { SendAcknowledgementRequestSheet } from '@/components/pages/protected/policies/acknowledgement-request/send-acknowledgement-request-sheet'

type TViewPolicyPage = {
  policyId: string
}

// how long to wait for the backend's own control mapping after a create
const MAPPING_SETTLE_INTERVAL_MS = 1500
const MAPPING_SETTLE_ATTEMPTS = 6

const isPlateValue = (value: unknown): value is Value => Array.isArray(value)

const buildPolicyUpdateFields = (isDetailsEditable: boolean) =>
  ({
    details: omit,
    detailsJSON: async (detailsJSON, { revision }, { defaultValues, converter }) => {
      if (!isDetailsEditable) {
        return {}
      }

      const isRevisionOverridden = !!revision && revision !== defaultValues?.revision
      const storedDetails = defaultValues?.detailsJSON
      const isContentChanged = !!detailsJSON && (!isPlateValue(storedDetails) || canonicalizeDetails(storedDetails) !== canonicalizeDetails(detailsJSON))
      const revisionBump: Partial<UpdateInternalPolicyInput> = !isRevisionOverridden && isContentChanged ? { RevisionBump: VersionBump.MINOR } : {}

      if (detailsJSON === undefined) {
        return revisionBump
      }

      const details = await plateToHtmlOrNull(detailsJSON, converter)
      return { ...(details ? { detailsJSON, details } : { clearDetails: true, clearDetailsJSON: true }), ...revisionBump }
    },
    revision: (revision) => (revision ? { revision } : {}),
    status: orClear('clearStatus'),
    approvalRequired: orClear('clearApprovalRequired'),
    reviewFrequency: orClear('clearReviewFrequency'),
    internalPolicyKindName: orClear('clearInternalPolicyKindName'),
    reviewDue: dateOrClear('clearReviewDue'),
    tags: orClear('clearTags'),
    approverID: orClear('clearApprover'),
    delegateID: orClear('clearDelegate'),
    programIDs: omit,
    procedureIDs: omit,
    controlObjectiveIDs: omit,
    controlIDs: omit,
    taskIDs: omit,
    name: passthrough,
  }) satisfies TFieldMappers<EditPolicyMetadataFormData, UpdateInternalPolicyInput>

const ViewPolicyPage: React.FC<TViewPolicyPage> = ({ policyId }) => {
  const { data: session } = useSession()
  const [isDeleting, setIsDeleting] = useState<boolean>(false)
  const { data, isLoading } = useGetInternalPolicyDetailsById(policyId, !isDeleting)
  const { mutateAsync: updatePolicy, isPending: isSaving } = useUpdateInternalPolicy()
  const policy = data?.internalPolicy
  const { form } = useFormSchema()
  const buildDirtyInput = useDirtyInput(form)
  const [isEditing, setIsEditing] = useState(false)
  const { onUnsavedSuggestionsChange, runUnlessUnsaved, leaveDialog } = useUnsavedSuggestionsGuard()
  const [editingField, setEditingField] = useState<string | null>(null)
  const queryClient = useQueryClient()
  const { successNotification, errorNotification } = useNotification()
  const { data: permission } = useAccountRoles(ObjectTypes.INTERNAL_POLICY, policyId)
  const deleteAllowed = canDelete(permission?.roles)
  const editAllowed = canEdit(permission?.roles, session)
  const { data: orgPermission } = useOrganizationRoles()
  const acknowledgementAllowed = editAllowed && hasPermission(orgPermission?.roles, AccessEnum.CanCreateAssessment, session)
  const { mutateAsync: deletePolicy } = useDeleteInternalPolicy()
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [isAcknowledgementSheetOpen, setIsAcknowledgementSheetOpen] = useState(false)
  const [pendingManagementMode, setPendingManagementMode] = useState<InternalPolicyDocumentManagementMode | null>(null)
  const router = useRouter()
  const { setCrumbs } = React.use(BreadcrumbContext)
  const { currentOrgId, getOrganizationByID } = useOrganization()
  const currentOrganization = getOrganizationByID(currentOrgId ?? '')
  const [dataInitialized, setDataInitialized] = useState(false)
  const [showPermissionsSheet, setShowPermissionsSheet] = useState(false)
  const { data: assocData, isLoading: assocLoading } = useGetInternalPolicyAssociationsById(policyId, !isDeleting)

  // the backend maps controls asynchronously after the policy is created, so
  // the first read on arrival can legitimately come back empty. Re-read for a
  // few seconds until the mappings land, then stop and drop the flag so a
  // later reload behaves normally
  const searchParams = useSearchParams()
  const justCreated = searchParams?.get('created') === '1'
  const [settlingMappings, setSettlingMappings] = useState(justCreated)
  const mappedControlCount = assocData?.internalPolicy?.controls?.edges?.length ?? 0

  useEffect(() => {
    if (!justCreated || !settlingMappings) return

    if (mappedControlCount > 0) {
      setSettlingMappings(false)
      router.replace(`/policies/${policyId}/view`)
      return
    }

    let attempts = 0
    const timer = setInterval(() => {
      attempts += 1
      queryClient.invalidateQueries({ queryKey: ['internalPolicies', policyId, 'associations'] })
      // give up rather than poll forever; the policy may simply map to nothing
      if (attempts >= MAPPING_SETTLE_ATTEMPTS) {
        setSettlingMappings(false)
        router.replace(`/policies/${policyId}/view`)
      }
    }, MAPPING_SETTLE_INTERVAL_MS)

    return () => clearInterval(timer)
  }, [justCreated, settlingMappings, mappedControlCount, policyId, queryClient, router])
  const { data: discussionData } = useGetPolicyDiscussionById(policyId)
  const isExternalReference = policy?.managementMode === InternalPolicyDocumentManagementMode.EXTERNAL_REFERENCE
  const isIntegration = policy?.managementMode === InternalPolicyDocumentManagementMode.INTEGRATION
  const hasFile = !!policy?.file
  const showManagementModeAction = editAllowed && hasFile && !isExternalReference

  const handleConfirmManagementModeChange = async () => {
    if (!pendingManagementMode) return
    await handleUpdateField({ managementMode: pendingManagementMode })
    setPendingManagementMode(null)
  }

  const procedureCount = assocData?.internalPolicy?.procedures?.totalCount ?? 0
  const procedures = assocData?.internalPolicy?.procedures?.edges ?? []

  const memoizedSections = useMemo(() => {
    return buildAssociationSections(POLICY_ASSOCIATION_SECTIONS, assocData?.internalPolicy)
  }, [assocData?.internalPolicy])

  const memoizedCenterNode = useMemo(() => {
    if (!policy) return null
    return {
      node: policy,
      type: ObjectAssociationNodeEnum.POLICY,
    }
  }, [policy])

  useEffect(() => {
    setCrumbs([
      { label: 'Home', href: '/dashboard' },
      { label: 'Compliance', href: '/programs' },
      { label: 'Policies', href: '/policies' },
      { label: policy?.name, isLoading: isLoading },
    ])
  }, [setCrumbs, policy, isLoading])

  useEffect(() => {
    if (policy && !dataInitialized) {
      form.reset({
        name: policy.name,
        details: policy?.details ?? '',
        detailsJSON: policy?.detailsJSON ? (policy.detailsJSON as Value) : undefined,
        tags: policy.tags ?? [],
        approvalRequired: policy?.approvalRequired ?? true,
        status: policy.status ?? InternalPolicyDocumentStatus.DRAFT,
        internalPolicyKindName: policy.internalPolicyKindName ?? '',
        reviewDue: policy.reviewDue ? new Date(policy.reviewDue as string) : null,
        reviewFrequency: policy.reviewFrequency ?? InternalPolicyFrequency.YEARLY,
        revision: policy.revision ?? '',
        approverID: policy.approver?.id,
        delegateID: policy.delegate?.id,
      })

      setDataInitialized(true)
    }
  }, [policy, form, dataInitialized])

  const handleCancel = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault()
    form.reset()
    setIsEditing(false)
  }

  const handleEdit = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault()
    runUnlessUnsaved(() => setIsEditing(true))
  }

  const handleDeletePolicy = async () => {
    try {
      setIsDeleting(true)
      await deletePolicy({ deleteInternalPolicyId: policyId })
      successNotification({ title: 'Policy deleted successfully' })
      router.push('/policies')
    } catch (error) {
      const errorMessage = parseErrorMessage(error)
      errorNotification({
        title: 'Error',
        description: errorMessage,
      })
    }
  }

  const onSubmitHandler = useCallback(
    async (data: EditPolicyMetadataFormData) => {
      if (!policy?.id) {
        return
      }

      try {
        const input = await buildDirtyInput<UpdateInternalPolicyInput>(data, buildPolicyUpdateFields(!isExternalReference && !isIntegration))

        if (Object.keys(input).length === 0) {
          form.reset()
          setIsEditing(false)
          return
        }

        await updatePolicy({ updateInternalPolicyId: policy.id, input })

        successNotification({
          title: 'Policy Updated',
          description: 'Policy has been successfully updated',
        })

        setIsEditing(false)
        await queryClient.invalidateQueries({ queryKey: ['internalPolicies'] })
        queryClient.invalidateQueries({ queryKey: ['policyDiscussion', policyId] })
        setDataInitialized(false)
      } catch (error) {
        const errorMessage = parseErrorMessage(error)
        errorNotification({
          title: 'Error',
          description: errorMessage,
        })
      }
    },
    [policy, updatePolicy, successNotification, errorNotification, queryClient, policyId, isExternalReference, isIntegration, buildDirtyInput, form],
  )

  const handleFormSubmit = useCallback(
    (e: React.FormEvent<HTMLFormElement>) => {
      void form.handleSubmit(onSubmitHandler)(e)
    },
    [form, onSubmitHandler],
  )

  const handleUpdateField = async (input: UpdateInternalPolicyInput, options?: TPersistOptions) => {
    if (!policy?.id) {
      return
    }
    try {
      await updatePolicy({ updateInternalPolicyId: policy?.id, input })
      successNotification({
        title: 'Policy Updated',
        description: 'Policy has been successfully updated',
      })

      await queryClient.invalidateQueries({ queryKey: ['internalPolicies'] })
      setDataInitialized(false)
    } catch (error) {
      const errorMessage = parseErrorMessage(error)
      errorNotification({
        title: 'Error',
        description: errorMessage,
      })

      if (options?.throwOnError) {
        throw error
      }
    }
  }

  const handleRemoveAssociation = useAssociationRemoval({
    entityId: policy?.id,
    handleUpdateField: (input: UpdateInternalPolicyInput) => handleUpdateField(input, { throwOnError: true }),
    queryClient,
    cacheTargets: [{ queryKey: ['internalPolicies', policyId, 'associations'], dataRootField: 'internalPolicy' }],
    invalidateQueryKeys: [['internalPolicies']],
    sectionKeyToRemoveField: ASSOCIATION_REMOVAL_CONFIG.policy.sectionKeyToRemoveField,
    sectionKeyToDataField: ASSOCIATION_REMOVAL_CONFIG.policy.sectionKeyToDataField,
    sectionKeyToInvalidateQueryKey: ASSOCIATION_REMOVAL_CONFIG.policy.sectionKeyToInvalidateQueryKey,
    onRemoved: () => setDataInitialized(false),
  })

  if (isLoading) {
    return <Loading />
  }

  if (!policy) {
    return null
  }

  const headerActions = (
    <DetailHeaderActions
      isEditing={isEditing}
      onCancel={handleCancel}
      isSaving={isSaving}
      onEdit={editAllowed ? handleEdit : undefined}
      editLabel="Edit policy"
      menuAnchor={elementAnchor('policy-actions-menu')}
      menuActions={
        editAllowed || deleteAllowed
          ? [
              acknowledgementAllowed && {
                key: 'send-acknowledgement-request',
                label: 'Send acknowledgment request',
                icon: <Send size={16} strokeWidth={2} />,
                anchor: elementAnchor('policy-send-acknowledgement-request'),
                onClick: () => setIsAcknowledgementSheetOpen(true),
              },
              { key: 'manage-permissions', label: 'Manage Permissions', icon: <LockOpen size={16} strokeWidth={2} />, onClick: () => setShowPermissionsSheet(true) },
              showManagementModeAction && {
                key: 'external-reference',
                label: 'Switch to externally managed',
                icon: <ExternalLink size={16} strokeWidth={2} />,
                onClick: () => setPendingManagementMode(InternalPolicyDocumentManagementMode.EXTERNAL_REFERENCE),
              },
              deleteAllowed && { ...deleteMenuAction(() => setIsDeleteDialogOpen(true)), anchor: elementAnchor('policy-delete-button') },
            ]
          : undefined
      }
    />
  )

  const mainContent = (
    <div className="p-2">
      {!isEditing && editAllowed && (
        <SuggestedControlMappings
          policyId={policy.id}
          policyName={policy.name}
          policyDetailsHtml={policy.details}
          linkedControlIds={(assocData?.internalPolicy?.controls?.edges ?? []).flatMap((edge) => (edge?.node?.id ? [edge.node.id] : []))}
          linkedControlsLoading={assocLoading || settlingMappings}
        />
      )}

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 flex-1 basis-60">
          <TitleField isEditing={isEditing} form={form} handleUpdate={handleUpdateField} initialData={policy.name} editAllowed={editAllowed} />
        </div>
        <div className="ml-auto shrink-0">{headerActions}</div>
      </div>
      {!isEditing && <Separator separatorClass="bg-divider mt-[24px]" />}

      <SendAcknowledgementRequestSheet open={isAcknowledgementSheetOpen} onOpenChange={setIsAcknowledgementSheetOpen} initialPolicyIds={[policy.id]} />
      <PolicyDetailTabs
        policy={policy}
        procedures={procedures}
        procedureCount={procedureCount}
        discussionEntity={discussionData?.internalPolicy}
        onSendAcknowledgementRequest={acknowledgementAllowed ? () => setIsAcknowledgementSheetOpen(true) : undefined}
        policyPanel={
          policy.managementMode === InternalPolicyDocumentManagementMode.INTEGRATION ? (
            <IntegrationDocumentView policy={policy} />
          ) : isExternalReference && policy.file ? (
            <ExternalReferenceView policy={policy} editAllowed={editAllowed} />
          ) : (
            <DetailsField
              isEditing={isEditing}
              canEdit={editAllowed}
              onUnsavedSuggestionsChange={onUnsavedSuggestionsChange}
              form={form}
              policy={policy}
              discussionData={discussionData?.internalPolicy}
            />
          )
        }
      />
    </div>
  )

  const sidebarContent = (
    <>
      {memoizedCenterNode && <ObjectAssociationSwitch sections={memoizedSections} centerNode={memoizedCenterNode} canEdit={editAllowed} onRemoveAssociation={handleRemoveAssociation} />}
      <PropertyCard>
        <AuthorityCard
          form={form}
          approver={policy.approver}
          delegate={policy.delegate}
          isEditing={isEditing}
          editAllowed={editAllowed}
          handleUpdate={handleUpdateField}
          activeField={editingField}
          setActiveField={setEditingField}
        />
        <PropertiesCard form={form} isEditing={isEditing} policy={policy} editAllowed={editAllowed} handleUpdate={handleUpdateField} activeField={editingField} setActiveField={setEditingField} />
        <AuditPropertyRows record={policy} />
        <TagsCard form={form} policy={policy} isEditing={isEditing} handleUpdate={handleUpdateField} editAllowed={editAllowed} activeField={editingField} setActiveField={setEditingField} />
      </PropertyCard>
    </>
  )

  return (
    <>
      <title>{`${currentOrganization?.node?.displayName ?? 'Openlane'} | Internal Policies - ${policy.name}`}</title>
      <Form {...form}>
        <form onSubmit={handleFormSubmit}>
          <SlideBarLayout sidebarTitle="Details" sidebarContent={sidebarContent} slideOpen={isEditing} initialWidth={430}>
            {mainContent}
          </SlideBarLayout>
        </form>
      </Form>
      {deleteAllowed && (
        <ConfirmationDialog
          open={isDeleteDialogOpen}
          onOpenChange={setIsDeleteDialogOpen}
          onConfirm={handleDeletePolicy}
          title="Delete Internal Policy"
          description={
            <>
              This action cannot be undone. This will permanently remove <b>{policy.name}</b> from the organization.
            </>
          }
        />
      )}
      <ConfirmationDialog
        open={!!pendingManagementMode}
        onOpenChange={(open) => {
          if (!open) setPendingManagementMode(null)
        }}
        onConfirm={handleConfirmManagementModeChange}
        title="Change management mode"
        confirmationText="Switch to externally managed"
        confirmationTextVariant="primary"
        description={
          <>
            The Policy view will switch to displaying the attached file and edits inside Openlane will be disabled. Any changes since the file was originally uploaded will not be reflected in the
            attached file. The underlying details data stays in place — you can switch back at any time.
          </>
        }
      />
      <ManagePermissionSheet open={showPermissionsSheet} onOpenChange={(val) => setShowPermissionsSheet(val)} />
      {leaveDialog}
    </>
  )
}

export default ViewPolicyPage
