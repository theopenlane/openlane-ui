'use client'

import { useForm, Controller, FormProvider, type UseFormReturn } from 'react-hook-form'
import { Input } from '@theopenlane/ui/input'
import { Button } from '@theopenlane/ui/button'
import { Label } from '@theopenlane/ui/label'
import { Switch } from '@theopenlane/ui/switch'
import React, { useCallback, useEffect, useId, useRef, useState } from 'react'
import PlateEditor from '@/components/shared/plate/plate-editor'
import PropertiesCard from '@/components/pages/protected/controls/propereties-card/properties-card'
import { zodResolver } from '@hookform/resolvers/zod'
import { type ControlFormData, createControlFormSchema } from './use-form-schema'
import {
  type Control,
  ControlControlSource,
  ControlControlStatus,
  type CreateControlImplementationInput,
  type CreateControlInput,
  type CreateControlObjectiveInput,
  type CreateMappedControlInput,
  type CreateSubcontrolInput,
  type UpdateControlInput,
  type UpdateSubcontrolInput,
  MappedControlMappingSource,
  MappedControlMappingType,
  type Subcontrol,
} from '@repo/codegen/src/schema'
import usePlateEditor from '@/components/shared/plate/usePlateEditor'
import { useControlSelect, useCreateControl, useUpdateControl, useGetControlById, useGetControlDiscussionById, useGetControlMinifiedById } from '@/lib/graphql-hooks/control'
import { useNotification } from '@/hooks/useNotification'
import { useParams, usePathname, useRouter, useSearchParams } from 'next/navigation'
import { Popover, PopoverAnchor, PopoverContent } from '@theopenlane/ui/popover'
import { Command, CommandItem, CommandList, CommandEmpty } from '@theopenlane/ui/command'
import useClickOutside from '@/hooks/useClickOutside'
import { type Option } from '@theopenlane/ui/multiple-selector'
import { useCreateSubcontrol, useUpdateSubcontrol, useGetSubcontrolMinifiedById } from '@/lib/graphql-hooks/subcontrol'
import { Check } from 'lucide-react'
import { BreadcrumbContext, type Crumb } from '@/providers/BreadcrumbContext.tsx'
import { useCreateControlImplementation } from '@/lib/graphql-hooks/control-implementation'
import { useCreateControlObjective } from '@/lib/graphql-hooks/control-objective'
import { useCreateMappedControl } from '@/lib/graphql-hooks/mapped-control'
import { splitJoinTableInput } from '@/components/shared/object-association/join-table-links'
import { FINDING_CONTROL_JOIN_KEY_ON_CONTROL, useFindingLinksForControl } from '@/components/shared/object-association/finding-control-links'
import { hasPermission } from '@/lib/authz/utils'
import { AccessEnum } from '@/lib/authz/enums/access-enum'
import ProtectedArea from '@/components/shared/protected-area/protected-area'
import { Loading } from '@/components/shared/loading/loading'
import { parseErrorMessage } from '@/utils/graphQlErrorMatcher'
import { ControlAssociationSection } from './fields/control-association-section'
import { SubcontrolAssociationSection } from './fields/subcontrol-association-section'
import { CONTROL_ASSOCIATION_CONFIG, SUBCONTROL_ASSOCIATION_CONFIG } from '@/components/shared/object-association/association-configs'
import { buildAssociationPayload } from '@/components/shared/object-association/utils'
import { useOrganizationRoles } from '@/lib/query-hooks/permissions'
import RelatedControls from './related-controls'
import { useSession } from 'next-auth/react'
import { useGetCurrentUser } from '@/lib/graphql-hooks/user.ts'
import { type Value } from 'platejs'
import { CancelButton } from '@/components/shared/cancel-button.tsx/cancel-button'
import { docsHelpQuery } from '@/components/shared/docs-help/docs-help-query'
import { useDocsHelpNavigate } from '@/components/shared/docs-help/docs-help-context'
import { docsHelpAvailable } from '@repo/dally/ai'
import { BookText } from 'lucide-react'
import { buildControlEntityInput } from './build-control-input'
import { FormMessage } from '@theopenlane/ui/form'

export default function CreateControlForm() {
  const params = useSearchParams()
  const mapControlId = params.get('mapControlId')
  const mapSubcontrolId = params.get('mapSubcontrolId')
  const { id } = useParams<{ id: string | undefined }>()
  const { setCrumbs } = React.use(BreadcrumbContext)
  const path = usePathname()
  const isCreateSubcontrol = path.includes('/create-subcontrol')
  const isCloning = path.includes('/clone-control')
  const [createMultiple, setCreateMultiple] = useState(false)
  const router = useRouter()
  const { successNotification, errorNotification } = useNotification()
  const [search, setSearch] = useState('')
  const [open, setOpen] = useState(false)
  const [selectedParentControlLabel, setSelectedParentControlLabel] = useState('')
  const [dataInitialized, setDataInitialized] = useState(false)
  const [clearData, setClearData] = useState<boolean>(false)
  const [createObjective, setCreateObjective] = useState(false)
  const [createImplementation, setCreateImplementation] = useState(false)
  const [mappedControls, setMappedControls] = useState<{ controls: Control[]; subcontrols: Subcontrol[] }>({ controls: [], subcontrols: [] })
  const { data: permission, isLoading: permissionsLoading } = useOrganizationRoles()
  const { data: sessionData } = useSession()
  const createAllowed = hasPermission(permission?.roles, isCreateSubcontrol ? AccessEnum.CanCreateSubcontrol : AccessEnum.CanCreateControl, sessionData)

  const { mutateAsync: createControlImplementation } = useCreateControlImplementation()
  const { mutateAsync: createControlObjective } = useCreateControlObjective()
  const { mutateAsync: createMappedControl } = useCreateMappedControl()
  const syncFindingLinks = useFindingLinksForControl(undefined)
  const createdEntityIdRef = useRef<string | null>(null)
  const completedStepsRef = useRef(new Set<string>())
  const linkedFindingIdsRef = useRef(new Set<string>())
  const { data: discussionData } = useGetControlDiscussionById(id ?? null)
  const userId = sessionData?.user.userId
  const { data: userData } = useGetCurrentUser(userId)
  const dropdownRef = useClickOutside(() => setOpen(false))
  const navigateDocs = useDocsHelpNavigate()
  const searchRef = useRef(null)
  const fieldId = useId()
  const parentControlInputId = `${fieldId}-parent-control`
  const parentControlPopoverId = `${fieldId}-parent-control-popover`
  const createObjectiveId = `${fieldId}-create-objective`
  const createImplementationId = `${fieldId}-create-implementation`
  const createMultipleId = `${fieldId}-create-multiple`

  const initialValues = {
    status: ControlControlStatus.NOT_IMPLEMENTED,
    refCode: '',
  }

  const form = useForm<ControlFormData>({
    resolver: zodResolver(createControlFormSchema(isCreateSubcontrol)),
    defaultValues: initialValues,
  })

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = form

  const { data: controlData, isLoading } = useGetControlById(id)

  const { data: mappedControlData } = useGetControlMinifiedById(mapControlId || '')
  const { data: mappedSubcontrolData } = useGetSubcontrolMinifiedById(mapSubcontrolId || '')

  const { data, controlOptions } = useControlSelect({
    where: { systemOwned: false, isTrustCenterControl: false, ...(search ? { refCodeContainsFold: search } : {}) },
  })

  const { mutateAsync: createControl } = useCreateControl()
  const { mutateAsync: createSubcontrol } = useCreateSubcontrol()
  const { mutateAsync: updateControl } = useUpdateControl()
  const { mutateAsync: updateSubcontrol } = useUpdateSubcontrol()

  const runOnce = async (stepKey: string, step: () => Promise<void>) => {
    if (completedStepsRef.current.has(stepKey)) return
    await step()
    completedStepsRef.current.add(stepKey)
  }

  const { convertToHtml } = usePlateEditor()

  const resetAllExcept = (fieldsToKeep: keyof ControlFormData | (keyof ControlFormData)[]) => {
    setClearData(true)
    const keepArray = Array.isArray(fieldsToKeep) ? fieldsToKeep : [fieldsToKeep]
    const preservedValues = Object.fromEntries(keepArray.map((key) => [key, form.getValues(key)])) as Partial<ControlFormData>
    const controlID = form.getValues('controlID')
    reset({ controlID, ...initialValues, ...preservedValues })
  }

  const onSubmit = async (formData: ControlFormData) => {
    const { desiredOutcome, details, ...data } = formData
    try {
      let newId: string | undefined

      const allAssociationKeys = new Set<string>([...CONTROL_ASSOCIATION_CONFIG.associationKeys, ...SUBCONTROL_ASSOCIATION_CONFIG.associationKeys])
      const { entityInput: associationInputs, links: findingLinks } = splitJoinTableInput(
        isCreateSubcontrol
          ? buildAssociationPayload(SUBCONTROL_ASSOCIATION_CONFIG.associationKeys, data, true, {})
          : buildAssociationPayload(CONTROL_ASSOCIATION_CONFIG.associationKeys, data, true, {}),
        FINDING_CONTROL_JOIN_KEY_ON_CONTROL,
      )
      const entityInput = buildControlEntityInput({
        data,
        associationKeys: allAssociationKeys,
        description: await convertToHtml((data.descriptionJSON ?? data.description) as Value | string | undefined),
        descriptionJSON: data.descriptionJSON,
      })

      const commonInput = { ...entityInput, ...associationInputs }

      newId = createdEntityIdRef.current ?? undefined

      if (!newId) {
        if (isCreateSubcontrol) {
          const response = await createSubcontrol({ input: commonInput as CreateSubcontrolInput })
          newId = response?.createSubcontrol?.subcontrol?.id
        } else {
          const response = await createControl({ input: commonInput as CreateControlInput })
          newId = response?.createControl?.control?.id
        }
        createdEntityIdRef.current = newId ?? null
      } else if (isCreateSubcontrol) {
        await updateSubcontrol({ updateSubcontrolId: newId, input: entityInput as UpdateSubcontrolInput })
      } else {
        await updateControl({ updateControlId: newId, input: entityInput as UpdateControlInput })
      }

      if (newId && !isCreateSubcontrol) {
        const pendingAdds = findingLinks.add.filter((findingId) => !linkedFindingIdsRef.current.has(findingId))

        if (pendingAdds.length > 0 || findingLinks.remove.length > 0) {
          await syncFindingLinks(newId, { add: pendingAdds, remove: findingLinks.remove })
          pendingAdds.forEach((findingId) => linkedFindingIdsRef.current.add(findingId))
        }
      }

      if (newId && (mappedControls.controls.length > 0 || mappedControls.subcontrols.length > 0)) {
        const input: CreateMappedControlInput = {
          mappingType: MappedControlMappingType.PARTIAL,
          source: MappedControlMappingSource.MANUAL,
          confidence: 100,
          fromControlIDs: isCreateSubcontrol ? [] : [newId],
          fromSubcontrolIDs: isCreateSubcontrol ? [newId] : [],
          toControlIDs: mappedControls.controls.map((c) => c.id),
          toSubcontrolIDs: mappedControls.subcontrols.map((c) => c.id),
          relation: 'Mapping auto-created based on creation of control from framework',
        }

        await runOnce('mappedControl', async () => {
          await createMappedControl({ input })
        })
      }

      if (desiredOutcome && createObjective) {
        const controlObjectiveOutcome = await convertToHtml(desiredOutcome)

        const payload: CreateControlObjectiveInput = {
          name: `${data.refCode} Objective`,
          desiredOutcome: controlObjectiveOutcome,
          ...(isCreateSubcontrol ? { subcontrolIDs: [newId] } : { controlIDs: [newId] }),
          category: data.category,
        }

        await runOnce('controlObjective', async () => {
          await createControlObjective(payload)
        })
      }

      if (details && createImplementation) {
        const controlImplementationDetails = await convertToHtml(details)
        const payload: CreateControlImplementationInput = {
          details: controlImplementationDetails,
          implementationDate: new Date().toISOString(),
          ...(isCreateSubcontrol ? { subcontrolIDs: [newId] } : { controlIDs: [newId] }),
        }
        await runOnce('controlImplementation', async () => {
          await createControlImplementation(payload)
        })
      }

      createdEntityIdRef.current = null
      completedStepsRef.current.clear()
      linkedFindingIdsRef.current.clear()

      if (createMultiple) {
        resetAllExcept(['controlOwnerID', 'delegateID', 'category', 'subcategory', 'controlKindName', 'source', 'subcontrolKindName', 'controlOriginName'])
        successNotification({ title: 'Control created successfully' })
      } else if (newId && isCreateSubcontrol) {
        successNotification({ title: 'Control created successfully, redirecting...' })
        router.push(`/controls/${form.getValues('controlID')}/${newId}`)
      } else if (newId) {
        successNotification({ title: 'Control created successfully, redirecting...' })
        router.push(`/controls/${newId}`)
      }
    } catch (error) {
      const errorMessage = parseErrorMessage(error)
      errorNotification({
        title: 'Error',
        description: errorMessage,
      })
    }
  }

  const fillCategoryAndSubcategory = useCallback((form: UseFormReturn<ControlFormData>, node?: { category?: string | null; subcategory?: string | null }) => {
    if (!node) return

    const currentCategory = form.getValues('category')
    const currentSubcategory = form.getValues('subcategory')

    if (!currentCategory && node.category) {
      form.setValue('category', node.category)
    }
    if (!currentSubcategory && node.subcategory) {
      form.setValue('subcategory', node.subcategory)
    }
  }, [])

  const handleControlSelect = (opt: Option) => {
    setSelectedParentControlLabel(opt.label)
    setSearch(opt.label)
    setOpen(false)
    form.setValue('controlID', opt.value)

    const selectedNode = data?.controls?.edges?.find((edge) => edge?.node?.id === opt.value)?.node
    if (selectedNode) {
      fillCategoryAndSubcategory(form, selectedNode)
    }
  }

  useEffect(() => {
    const crumbs: Crumb[] = [
      { label: 'Home', href: '/dashboard' },
      { label: 'Compliance', href: '/programs' },
      { label: 'Controls', href: '/controls' },
    ]
    if (id) {
      crumbs.push({ label: controlData?.control?.refCode, isLoading, href: `/controls/${controlData?.control.id}` })
    }
    let lastCrumbLabel = 'Create Control'

    if (isCloning) {
      lastCrumbLabel = 'Clone Control'
    } else if (isCreateSubcontrol) {
      lastCrumbLabel = 'Create Subcontrol'
    }

    crumbs.push({ label: lastCrumbLabel })

    setCrumbs(crumbs)
  }, [setCrumbs, controlData, isLoading, isCreateSubcontrol, id, isCloning])

  useEffect(() => {
    if (isCloning && controlData?.control && !dataInitialized) {
      form.reset({
        refCode: `CC-${controlData?.control.refCode}`,
        description: controlData?.control.description ?? undefined,
        descriptionJSON: controlData?.control.descriptionJSON ?? undefined,
        category: controlData?.control.category ?? undefined,
        subcategory: controlData?.control.subcategory ?? undefined,
        source: ControlControlSource.USER_DEFINED,
        controlOwnerID: controlData?.control.controlOwner?.id ?? undefined,
        delegateID: controlData?.control.delegate?.id ?? undefined,
        controlKindName: controlData?.control.controlKindName ?? undefined,
        controlOriginName: controlData?.control.controlOriginName ?? undefined,
      })
      return setDataInitialized(true)
    }

    if (controlData?.control && !dataInitialized) {
      const label = `${controlData.control.refCode} ${controlData.control?.referenceFramework ? `(${controlData.control?.referenceFramework.trim()})` : '(CUSTOM)'}`
      fillCategoryAndSubcategory(form, controlData.control)
      setSearch(label)
      setSelectedParentControlLabel(label)
      form.setValue('controlID', controlData?.control.id)
      form.setValue('description', controlData.control.description ?? undefined)
      form.setValue('descriptionJSON', controlData.control.descriptionJSON ?? undefined)
      setDataInitialized(true)
    }
  }, [controlData, form, fillCategoryAndSubcategory, selectedParentControlLabel, dataInitialized, isCloning])

  useEffect(() => {
    if (mappedControlData || mappedSubcontrolData) {
      setMappedControls((prev) => ({
        controls: mappedControlData?.control ? [...prev.controls, mappedControlData.control as Control] : prev.controls,
        subcontrols: mappedSubcontrolData?.subcontrol ? [...prev.subcontrols, mappedSubcontrolData.subcontrol as Subcontrol] : prev.subcontrols,
      }))
    }
  }, [mappedControlData, mappedSubcontrolData])

  const onCancel = () => {
    setClearData(true)
    reset()
    router.push(`/controls`)
  }

  if (!permissionsLoading && !createAllowed) {
    return <ProtectedArea />
  }

  if (permissionsLoading || isLoading) {
    return <Loading />
  }

  return (
    <FormProvider {...form}>
      <form onSubmit={(event) => handleSubmit(onSubmit)(event)} className="space-y-6">
        <div className="flex flex-wrap items-baseline gap-3">
          <div className="text-2xl font-semibold">{isCreateSubcontrol ? 'Create Subcontrol' : 'Create Control'}</div>
          {docsHelpAvailable && (
            <button
              type="button"
              onClick={() =>
                navigateDocs({
                  title: isCreateSubcontrol ? 'Create a Subcontrol' : 'Create a Control',
                  query: docsHelpQuery('create', isCreateSubcontrol ? 'a subcontrol' : 'a control'),
                  prefer: 'Writing Controls',
                })
              }
              className="text-sm text-[var(--color-info)] hover:underline underline-offset-4"
            >
              Not sure what to write?
              <BookText size={12} className="ml-1.5 inline align-[-0.1em]" />
            </button>
          )}
        </div>

        <div className="flex gap-12">
          <div className="w-[55%]">
            {/* Ref Code */}
            <div>
              <Label htmlFor="control-ref-code">
                Ref Code <span className="text-destructive">*</span>
              </Label>
              <Controller name="refCode" control={control} rules={{ required: true }} render={({ field }) => <Input id="control-ref-code" {...field} />} />
              <FormMessage error={errors?.refCode} />
            </div>

            {/* Title */}
            <div className="mt-4">
              <Label htmlFor="control-title">Title</Label>
              <Controller name="title" control={control} render={({ field }) => <Input id="control-title" {...field} value={field.value ?? ''} />} />
            </div>

            {isCreateSubcontrol && (
              <div className=" mt-4">
                <Label htmlFor={parentControlInputId}>
                  Parent Control <span className="text-destructive">*</span>
                </Label>
                <div ref={dropdownRef} className="relative w-full">
                  <Input
                    ref={searchRef}
                    id={parentControlInputId}
                    role="combobox"
                    aria-expanded={open}
                    aria-controls={parentControlPopoverId}
                    aria-autocomplete="list"
                    value={search}
                    placeholder="Search Control"
                    onFocus={() => setOpen(true)}
                    onChange={(e) => {
                      setSearch(e.target.value)
                      setOpen(true)
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Escape') setOpen(false)
                    }}
                  />
                  {errors?.controlID && <FormMessage>Parent Control is required</FormMessage>}

                  <Popover open={open}>
                    <PopoverAnchor className="h-0 absolute" />
                    <PopoverContent id={parentControlPopoverId} onOpenAutoFocus={(e) => e.preventDefault()} align="start" className="absolute z-50  w-[334px] p-0">
                      <Command shouldFilter={false}>
                        <CommandList>
                          <CommandEmpty>No results.</CommandEmpty>
                          <CommandItem onSelect={() => setSearch(selectedParentControlLabel)}>
                            <div className="flex gap-1 items-center opacity-50">
                              <Check size={12} />
                              <p>{selectedParentControlLabel}</p>
                            </div>
                          </CommandItem>
                          {controlOptions
                            .filter((opt) => opt.value !== form.getValues('controlID'))
                            .map((opt) => (
                              <CommandItem
                                className="pl-7"
                                key={opt.value}
                                value={opt.value}
                                onSelect={() => {
                                  handleControlSelect(opt)
                                }}
                              >
                                {opt.label}
                              </CommandItem>
                            ))}
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>
                </div>
              </div>
            )}

            {/* Description */}
            <div className="mt-4">
              <Label>Description</Label>
              <Controller
                name="descriptionJSON"
                control={control}
                render={({ field }) => (
                  <PlateEditor
                    initialValue={controlData?.control?.descriptionJSON ?? controlData?.control?.description ?? (form.getValues('description') as string) ?? undefined}
                    clearData={clearData}
                    entity={discussionData?.control}
                    userData={userData}
                    onClear={() => setClearData(false)}
                    onChange={field.onChange}
                    isCreate={!id}
                  />
                )}
              />
            </div>

            {/* Optional Creation: Control Objective & Implementation */}
            <div className="mt-4 space-y-4">
              {/* Create Objective Checkbox */}
              <div className="flex items-center gap-2">
                <Switch id={createObjectiveId} checked={createObjective} onCheckedChange={setCreateObjective} />
                <Label htmlFor={createObjectiveId}>Create Control Objective</Label>
              </div>
              {createObjective && (
                <Controller
                  name="desiredOutcome"
                  control={control}
                  render={({ field }) => (
                    <PlateEditor initialValue={field.value} clearData={clearData} onClear={() => setClearData(false)} onChange={field.onChange} placeholder="Enter the control objective" />
                  )}
                />
              )}

              {/* Create Implementation Checkbox */}
              <div className="flex items-center gap-2">
                <Switch id={createImplementationId} checked={createImplementation} onCheckedChange={setCreateImplementation} />
                <Label htmlFor={createImplementationId}>Create Control Implementation</Label>
              </div>
              {createImplementation && (
                <Controller
                  name="details"
                  control={control}
                  render={({ field }) => (
                    <PlateEditor initialValue={field.value} clearData={clearData} onClear={() => setClearData(false)} onChange={field.onChange} placeholder="Enter the implementation details" />
                  )}
                />
              )}
            </div>

            {/* Actions */}
            <div className="flex items-center justify-between mt-4">
              <div className="flex gap-2">
                <Button variant="primary" type="submit">
                  Create
                </Button>
                <CancelButton onClick={onCancel}></CancelButton>
              </div>
              <div className="flex items-center gap-2">
                <Switch id={createMultipleId} checked={createMultiple} onCheckedChange={setCreateMultiple} />
                <label htmlFor={createMultipleId}>Create multiple</label>
              </div>
            </div>
          </div>

          {/* Authority & Properties Grid */}
          <div className="w-[45%] flex flex-col gap-5">
            <PropertiesCard isEditing canEdit />
            <RelatedControls onSave={setMappedControls} mappedControls={mappedControls} />
            {isCreateSubcontrol ? (
              <SubcontrolAssociationSection isEditing={false} isCreate={true} isEditAllowed={true} />
            ) : (
              <ControlAssociationSection isEditing={false} isCreate={true} isEditAllowed={true} />
            )}
          </div>
        </div>
      </form>
    </FormProvider>
  )
}
