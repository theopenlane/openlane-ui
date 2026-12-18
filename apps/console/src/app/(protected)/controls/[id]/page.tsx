'use client'

import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import {
  useGetControlAssociationsById,
  useGetControlById,
  useGetControlDiscussionById,
  useGetControlEvidenceAssociations,
  useGetControlSubcontrols,
  useUpdateControl,
  useDeleteControl,
  type ControlByIdNode,
} from '@/lib/graphql-hooks/control'
import { useGetControlImplementationsList } from '@/lib/graphql-hooks/control-implementation'
import { controlAssociationFilter } from '@/lib/graphql-hooks/control-association'
import { getNodes } from '@/lib/graphql-hooks/connection'
import { useQueryClient } from '@tanstack/react-query'
import { FormProvider, useForm } from 'react-hook-form'
import { type Value } from 'platejs'
import TitleField from '@/components/pages/protected/controls/form-fields/title-field.tsx'
import DescriptionField from '@/components/pages/protected/controls/form-fields/description-field.tsx'
import PropertiesCard from '@/components/pages/protected/controls/propereties-card/properties-card.tsx'
import { ControlControlSource, ControlControlStatus, type UpdateControlInput } from '@repo/codegen/src/schema.ts'
import { useNavigationGuard } from 'nextjs-nav-guard'
import CancelDialog from '@/components/shared/cancel-dialog/cancel-dialog.tsx'
import { usePublicRepresentationSync } from '@/components/shared/public-representation-sync/use-public-representation-sync'
import { canEdit } from '@/lib/authz/utils.ts'
import EvidenceDetailsSheet from '@/components/pages/protected/evidence/evidence-details-sheet.tsx'
import ControlHeaderActions from '@/components/pages/protected/controls/control-header-actions'
import { Link } from '@/components/shared/link/link'
import { useNotification } from '@/hooks/useNotification.tsx'
import { BreadcrumbContext } from '@/providers/BreadcrumbContext.tsx'
import SlideBarLayout from '@/components/shared/slide-bar/slide-bar.tsx'
import { useOrganization } from '@/hooks/useOrganization'
import ObjectAssociationSwitch from '@/components/shared/object-association/object-association-switch.tsx'
import { ObjectAssociationNodeEnum } from '@/components/shared/object-association/types/object-association-types.ts'
import { useAssociationRemoval } from '@/hooks/useAssociationRemoval'
import { ASSOCIATION_REMOVAL_CONFIG, CONTROL_ASSOCIATION_SECTIONS, buildAssociationSections } from '@/components/shared/object-association/object-association-config'
import { useUpdateControlWithFindingLinks } from '@/components/shared/object-association/finding-control-links'
import Loading from './loading.tsx'
import { useAccountRoles, useOrganizationRoles } from '@/lib/query-hooks/permissions.ts'
import { buildControlUpdateFields, type TControlFormValues } from '@/components/pages/protected/controls/build-control-update-input'
import { orClear, useDirtyInput, type TFieldMappers } from '@/hooks/useDirtyInput'
import { Badge } from '@theopenlane/ui/badge'
import { ConfirmationDialog } from '@theopenlane/ui/confirmation-dialog'
import { parseErrorMessage } from '@/utils/graphQlErrorMatcher'
import StandardChip from '@/components/pages/protected/standards/shared/standard-chip'
import ControlTabs from '@/components/pages/protected/controls/tabs/tabs.tsx'
import QuickActions from '@/components/pages/protected/controls/quick-actions/quick-actions.tsx'
import AIChat from '@/components/shared/ai-suggetions/chat.tsx'
import { useSession } from 'next-auth/react'
import { useGetCurrentUser } from '@/lib/graphql-hooks/user.ts'
import TaskDetailsSheet from '@/components/pages/protected/tasks/create-task/sidebar/task-details-sheet'
import AssetDetailsSheet from '@/components/pages/protected/controls/tabs/assets-scans/asset-details-sheet'
import ScanDetailsSheet from '@/components/pages/protected/controls/tabs/assets-scans/scan-details-sheet'
import FindingDetailsSheet from '@/components/pages/protected/controls/tabs/findings-risks/finding-details-sheet'
import ControlReviewSheet from '@/components/pages/protected/controls/control-review/control-review-sheet'
import { getEnumLabel } from '@/components/shared/enum-mapper/common-enum'
import { ObjectTypes } from '@repo/codegen/src/type-names'
import { useSetDocsHelpTopic } from '@/components/shared/docs-help/docs-help-context'
import { docsHelpQuery } from '@/components/shared/docs-help/docs-help-query'
import { Callout } from '@/components/shared/callout/callout.tsx'

type FormValues = TControlFormValues & {
  status: ControlControlStatus
  source?: ControlControlSource
  controlKindName?: string
  externalUUID?: string
}

const buildControlPageUpdateFields = (isSourceFramework: boolean) =>
  ({
    ...buildControlUpdateFields(isSourceFramework),
    status: orClear('clearStatus'),
    source: orClear('clearSource'),
    controlKindName: orClear('clearControlKindName'),
    externalUUID: orClear('clearExternalUUID'),
  }) satisfies TFieldMappers<FormValues, UpdateControlInput>

const initialDataObj = {
  refCode: '',
  description: '',
  descriptionJSON: undefined,
  delegateID: '',
  controlOwnerID: '',
  responsiblePartyID: '',
  category: '',
  subcategory: '',
  status: ControlControlStatus.NOT_IMPLEMENTED,
  mappedCategories: [],
  title: '',
  externalUUID: '',
  publicRepresentation: '',
}

const ControlDetailsPage: React.FC = () => {
  const { data: sessionData } = useSession()
  const userId = sessionData?.user?.userId
  const { data: userData } = useGetCurrentUser(userId)

  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const { setCrumbs } = React.use(BreadcrumbContext)
  const { data, isLoading, isError } = useGetControlById(id)
  const [isEditing, setIsEditing] = useState(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const { data: permission } = useAccountRoles(ObjectTypes.CONTROL, id)
  const { data: orgPermission } = useOrganizationRoles()

  const queryClient = useQueryClient()
  const { successNotification, errorNotification } = useNotification()
  const [showAskAIDialog, setShowAskAIDialog] = useState(false)
  const isSourceFramework = data?.control.source === ControlControlSource.FRAMEWORK
  const { mutateAsync: updateControl } = useUpdateControl()
  const { mutateAsync: deleteControl } = useDeleteControl()
  const { data: discussionData } = useGetControlDiscussionById(id)
  const { currentOrgId, getOrganizationByID } = useOrganization()
  const currentOrganization = getOrganizationByID(currentOrgId ?? '')
  const { data: associationsData } = useGetControlAssociationsById(id)
  const { data: subcontrolsData } = useGetControlSubcontrols(id)
  const { data: implementationsData } = useGetControlImplementationsList(controlAssociationFilter(id))
  const { data: evidenceAssociationsData } = useGetControlEvidenceAssociations(id)
  const updateControlEntity = useCallback(async (input: UpdateControlInput) => updateControl({ updateControlId: id, input }), [updateControl, id])
  const applyControlUpdate = useUpdateControlWithFindingLinks({
    controlID: id,
    mappingConnection: associationsData?.control?.controlMappings,
    updateControl: updateControlEntity,
  })

  const helpControl = data?.control
  const helpControlTitle = [helpControl?.referenceFramework, helpControl?.refCode].filter(Boolean).join(' ')
  useSetDocsHelpTopic(
    helpControl && helpControlTitle
      ? {
          title: helpControlTitle,
          query: docsHelpQuery('view', [helpControl.referenceFramework, helpControl.refCode, helpControl.title].filter(Boolean).join(' ')),
          prefer: helpControl.refCode ?? undefined,
        }
      : null,
  )

  const associationsControl = associationsData?.control
  const subcontrolsSection = subcontrolsData?.control.subcontrols
  const evidencesSection = evidenceAssociationsData?.control.evidences
  const memoizedSections = useMemo(() => {
    if (!associationsControl) return {}
    return {
      ...buildAssociationSections(CONTROL_ASSOCIATION_SECTIONS, { ...associationsControl, evidences: evidencesSection }),
      subcontrols: subcontrolsSection,
    }
  }, [associationsControl, evidencesSection, subcontrolsSection])

  const memoizedCenterNode = useMemo(() => {
    if (!data?.control) return null
    return {
      node: data?.control,
      type: ObjectAssociationNodeEnum.CONTROL,
    }
  }, [data?.control])

  const form = useForm<FormValues>({
    defaultValues: initialDataObj,
  })

  const { isDirty } = form.formState
  const buildDirtyInput = useDirtyInput(form)

  const { saveWithSync, isSavingWithSync, syncDialog } = usePublicRepresentationSync()

  const navGuard = useNavigationGuard({ enabled: isDirty })

  const onSubmit = async (values: FormValues) => {
    try {
      const input = await buildDirtyInput<UpdateControlInput>(values, buildControlPageUpdateFields(isSourceFramework))

      if (Object.keys(input).length === 0) {
        form.reset()
        setIsEditing(false)
        return
      }

      const isSaved = await saveWithSync({
        controlId: id,
        input,
        save: async () => {
          await updateControl({ updateControlId: id, input })
        },
      })
      if (!isSaved) return

      form.reset(values)

      successNotification({
        title: 'Control updated',
        description: 'The control was successfully updated.',
      })

      setIsEditing(false)
    } catch {
      errorNotification({
        title: 'Failed to update control',
      })
    }
  }

  const handleCancel = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault()
    if (isSavingWithSync) return
    form.reset()
    setIsEditing(false)
  }

  const handleEdit = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault()
    setIsEditing(true)
  }

  const handleUpdateField = async (input: UpdateControlInput, options?: { throwOnError?: boolean }) => {
    try {
      await applyControlUpdate(input)

      successNotification({
        title: 'Control updated',
        description: 'The control was successfully updated.',
      })
    } catch (error) {
      errorNotification({
        title: 'Failed to update control',
        description: parseErrorMessage(error),
      })

      if (options?.throwOnError) {
        throw error
      }
    }
  }

  const handleRemoveAssociation = useAssociationRemoval({
    entityId: id,
    handleUpdateField: (input: UpdateControlInput) => handleUpdateField(input, { throwOnError: true }),
    queryClient,
    cacheTargets: [{ queryKey: ['controls'], dataRootField: 'control', exact: false }],
    invalidateQueryKeys: [['controls']],
    sectionKeyToRemoveField: ASSOCIATION_REMOVAL_CONFIG.control.sectionKeyToRemoveField,
    sectionKeyToDataField: ASSOCIATION_REMOVAL_CONFIG.control.sectionKeyToDataField,
    sectionKeyToInvalidateQueryKey: ASSOCIATION_REMOVAL_CONFIG.control.sectionKeyToInvalidateQueryKey,
  })

  const handleDeleteControl = async () => {
    if (!id) return

    try {
      await deleteControl({ deleteControlId: id })
      successNotification({ title: 'Control deleted successfully.' })
      router.push('/controls')
    } catch (error) {
      const errorMessage = parseErrorMessage(error)
      errorNotification({
        title: 'Error',
        description: errorMessage,
      })
    } finally {
      setIsDeleteDialogOpen(false)
    }
  }

  useEffect(() => {
    setCrumbs([
      { label: 'Home', href: '/dashboard' },
      { label: 'Compliance', href: '/programs' },
      { label: 'Controls', href: '/controls' },
      { label: data?.control?.refCode, isLoading: isLoading },
    ])
  }, [setCrumbs, data?.control, isLoading])

  useEffect(() => {
    if (data?.control) {
      const newValues: FormValues = {
        refCode: data.control.refCode || '',
        description: data.control.description || '',
        descriptionJSON: data.control?.descriptionJSON ? (data.control.descriptionJSON as Value) : undefined,
        delegateID: data.control.delegate?.id || '',
        controlOwnerID: data.control.controlOwner?.id || '',
        responsiblePartyID: data.control.responsibleParty?.id || '',
        category: data.control.category || '',
        subcategory: data.control.subcategory || '',
        status: data.control.status || ControlControlStatus.NOT_IMPLEMENTED,
        mappedCategories: data.control.mappedCategories || [],
        source: data.control.source || undefined,
        referenceID: data.control.referenceID || undefined,
        auditorReferenceID: data.control.auditorReferenceID || undefined,
        title: data.control.title || '',
        controlKindName: data.control?.controlKindName || undefined,
        publicRepresentation: data.control.publicRepresentation || '',
        controlOriginName: data.control.controlOriginName || undefined,
        externalUUID: data.control.externalUUID || '',
      }
      form.reset(newValues, { keepDirtyValues: true })
    }
  }, [data?.control, form])

  if (isLoading) {
    return <Loading />
  }
  if (isError || !data?.control) return <div className="p-4 text-red-500">Control not found</div>
  const control: ControlByIdNode = data?.control
  const storedDescriptionJSON = control.descriptionJSON ? (control.descriptionJSON as Value) : undefined
  const isVerified = getNodes(implementationsData?.controlImplementations).some((implementation) => !!implementation.verificationDate)

  const mainContent = (
    <div className="space-y-6">
      <div className="flex justify-between items-start gap-4">
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-3 flex-wrap">
            <TitleField
              isEditAllowed={!isSourceFramework && canEdit(permission?.roles, sessionData)}
              isEditing={isEditing}
              initialRefCode={control.refCode || ''}
              initialTitle={control.title || ''}
              handleUpdate={handleUpdateField}
              referenceFramework={control.referenceFramework}
            />
            {isVerified && (
              <Badge variant="green" className="h-6 px-2 text-xs">
                Verified
              </Badge>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <ControlHeaderActions
            controlId={id}
            isEditing={isEditing}
            onEdit={handleEdit}
            onCancel={handleCancel}
            onDeleteClick={() => setIsDeleteDialogOpen(true)}
            onAskAI={() => setShowAskAIDialog(true)}
            permissionRoles={permission?.roles}
            orgPermissionRoles={orgPermission?.roles}
          />
        </div>
      </div>
      {isEditing && isSourceFramework && (
        <Callout variant="warning">
          <p>
            This control was created from a published framework and some details such as the description and category are <b>not</b> editable. If you need to edit it, consider{' '}
            <Link href={`/controls/${id}/create-subcontrol`}>creating a subcontrol</Link>
            &nbsp;or&nbsp;
            <Link href={`/controls/create-control?mapControlId=${id}`}>creating a new organization control</Link>
            &nbsp;and linking it.
          </p>
        </Callout>
      )}
      <DescriptionField
        isEditing={isEditing}
        initialValue={storedDescriptionJSON ?? control.description ?? ''}
        isEditAllowed={!isSourceFramework && canEdit(permission?.roles, sessionData)}
        discussionData={discussionData?.control}
        systemCreated={!storedDescriptionJSON && !!control.description}
        source={control.source ?? undefined}
      />

      <div className="grid gap-4 sm:grid-cols-[160px_160px_1fr]">
        <div>
          <p className="text-sm text-muted-foreground mb-2">Framework</p>
          <StandardChip referenceFramework={control.referenceFramework ?? ''} />
        </div>
        <div>
          <p className="text-sm text-muted-foreground mb-2">Source</p>
          <Badge variant="document">{getEnumLabel(control.source ?? 'custom')}</Badge>
        </div>
      </div>

      <QuickActions kind="control" controlId={id} control={control} canEdit={canEdit(permission?.roles, sessionData)} />

      <ControlTabs kind="control" control={control} isEditing={isEditing} data={control} handleUpdate={handleUpdateField} canEdit={canEdit(permission?.roles, sessionData)} />
    </div>
  )

  const sidebarContent = (
    <>
      {memoizedCenterNode && (
        <ObjectAssociationSwitch
          controlId={data?.control.id}
          sections={memoizedSections}
          centerNode={memoizedCenterNode}
          canEdit={canEdit(permission?.roles, sessionData)}
          onRemoveAssociation={handleRemoveAssociation}
        />
      )}

      <PropertiesCard data={control} isEditing={isEditing} handleUpdate={handleUpdateField} canEdit={canEdit(permission?.roles, sessionData)} />
    </>
  )

  return (
    <>
      <FormProvider {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)}>
          <SlideBarLayout sidebarTitle="Details" sidebarContent={sidebarContent} slideOpen={isEditing} initialWidth={430} collapsedContentClassName="pr-6">
            {mainContent}
          </SlideBarLayout>
        </form>
      </FormProvider>

      {syncDialog}
      <CancelDialog isOpen={navGuard.active} onConfirm={navGuard.accept} onCancel={navGuard.reject} />

      <AIChat
        open={showAskAIDialog}
        onOpenChange={setShowAskAIDialog}
        providedContext={{
          control: {
            refCode: control.refCode,
            title: control.title,
            framework: control.referenceFramework,
            description: control.description,
          },
          organization: {
            organizationName: currentOrganization?.node?.displayName,
          },
          user: {
            name: userData?.user?.displayName,
          },
          background: "Control Details for the provided request, use this information to answer the user's question or provide suggestions.",
        }}
        contextKey={control.id}
        object={{
          type: 'control',
          name: control.refCode,
        }}
      />

      <EvidenceDetailsSheet />
      <TaskDetailsSheet queryParamKey="taskId" />
      <AssetDetailsSheet queryParamKey="assetId" />
      <ScanDetailsSheet queryParamKey="scanId" />
      <FindingDetailsSheet queryParamKey="findingId" />
      <ControlReviewSheet controlId={id} queryParamKey="reviewId" />

      <ConfirmationDialog
        open={isDeleteDialogOpen}
        onOpenChange={setIsDeleteDialogOpen}
        onConfirm={handleDeleteControl}
        title="Delete Control"
        description={
          <>
            This action cannot be undone. This will permanently remove <b>{control?.refCode}</b> from the organization.
          </>
        }
      />
    </>
  )
}

export default ControlDetailsPage
