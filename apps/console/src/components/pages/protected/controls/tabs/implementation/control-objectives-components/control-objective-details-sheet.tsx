'use client'

import React, { useState, useCallback } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Controller } from 'react-hook-form'
import { ChevronDown, ChevronRight } from 'lucide-react'
import { Input } from '@theopenlane/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@theopenlane/ui/select'
import { Label } from '@theopenlane/ui/label'
import PlateEditor from '@/components/shared/plate/plate-editor'
import { usePlateHydration } from '@/components/shared/plate/usePlateHydration'
import { ControlObjectiveControlSource, ControlObjectiveObjectiveStatus, type ControlObjectiveFieldsFragment, type UpdateControlObjectiveInput } from '@repo/codegen/src/schema'
import { useGetControlObjectiveById, useUpdateControlObjective, useDeleteControlObjective } from '@/lib/graphql-hooks/control-objective'
import { ControlObjectiveCard } from './control-objective-card'
import { LinkControlsModal } from './link-controls-modal'
import { GenericDetailsSheet, type RenderFieldsProps } from '@/components/shared/crud-base/generic-sheet'
import { ObjectTypes } from '@repo/codegen/src/type-names'
import useFormSchema, { type TFormData } from './form/use-form-schema'
import { ControlObjectiveSourceOptions, ControlObjectiveStatusOptions } from '@/components/shared/enum-mapper/control-objective-enum'
import { omit, type TFieldMappers, passthrough } from '@/hooks/useDirtyInput'
import { CONTROL_OBJECTIVE_UPDATE_FIELDS, revisionBumpExtras } from './form/control-objective-update-fields'
import { VersionBump } from '@/lib/enums/revision-enum'
import { enumToOptions } from '@/components/shared/enum-mapper/common-enum'
import { FormMessage } from '@theopenlane/ui/form'
import { SummarySheetSkeleton } from '@/components/shared/sheet-skeleton/detail-sheet-skeletons'

type Props = {
  queryParamKey?: string
  entityId?: string | null
  onClose?: () => void
}

const versionBumpOptions = enumToOptions(VersionBump)

const DETAILS_SHEET_UPDATE_FIELDS = {
  ...CONTROL_OBJECTIVE_UPDATE_FIELDS,
  revision: omit,
  controlIDs: omit,
  subcontrolIDs: omit,
  RevisionBump: passthrough,
  name: passthrough,
} satisfies TFieldMappers<TFormData, UpdateControlObjectiveInput>

const ControlObjectiveDetailsSheet: React.FC<Props> = ({ queryParamKey = 'controlObjectiveId', entityId: entityIdProp, onClose: onCloseProp }) => {
  const router = useRouter()
  const searchParams = useSearchParams()
  const entityIdFromUrl = searchParams.get(queryParamKey)
  const entityId = entityIdProp !== undefined ? entityIdProp : entityIdFromUrl

  const [detailsOpen, setDetailsOpen] = useState(true)

  const { data: node, isLoading } = useGetControlObjectiveById(entityId)
  const { form } = useFormSchema()
  const hydrate = usePlateHydration(form)

  const baseUpdateMutation = useUpdateControlObjective()
  const baseDeleteMutation = useDeleteControlObjective()

  const updateMutation = {
    isPending: baseUpdateMutation.isPending,
    mutateAsync: async (params: { id: string; input: UpdateControlObjectiveInput }) => baseUpdateMutation.mutateAsync({ updateControlObjectiveId: params.id, input: params.input }),
  }

  const deleteMutation = {
    isPending: baseDeleteMutation.isPending,
    mutateAsync: async ({ ids }: { ids: string[] }) => {
      await Promise.all(ids.map((id) => baseDeleteMutation.mutateAsync({ deleteControlObjectiveId: id })))
      return { deletedIDs: ids, notDeletedIDs: [] }
    },
  }

  const handleClose = () => {
    if (onCloseProp) {
      onCloseProp()
      return
    }
    const params = new URLSearchParams(searchParams.toString())
    params.delete(queryParamKey)
    router.replace(`${window.location.pathname}?${params.toString()}`)
  }

  const normalizeData = useCallback(
    (data: ControlObjectiveFieldsFragment): Partial<TFormData> => ({
      name: data.name ?? '',
      desiredOutcome: data.desiredOutcome ?? '',
      status: data.status ?? ControlObjectiveObjectiveStatus.DRAFT,
      source: data.source ?? ControlObjectiveControlSource.USER_DEFINED,
      controlObjectiveType: data.controlObjectiveType ?? '',
      category: data.category ?? '',
      subcategory: data.subcategory ?? '',
      revision: data.revision ?? '',
      RevisionBump: data.status === ControlObjectiveObjectiveStatus.DRAFT ? VersionBump.DRAFT : undefined,
    }),
    [],
  )

  const renderFields = useCallback(
    ({ isEditing, data, isFormInitialized }: RenderFieldsProps<ControlObjectiveFieldsFragment, UpdateControlObjectiveInput>) => {
      if (!isEditing) return null
      const {
        control,
        formState: { errors },
      } = form
      return (
        <div className="p-4 border rounded-lg">
          <div className="border-b flex items-center pb-2.5">
            <Label className="w-36 self-start">
              Name <span className="text-red-500">*</span>
            </Label>
            <div className="flex flex-col">
              <Controller name="name" control={control} render={({ field }) => <Input {...field} />} />
              <FormMessage error={errors.name} />
            </div>
          </div>

          <div className="border-b flex items-center py-2.5">
            <Label className="self-start whitespace-nowrap min-w-36">Desired outcome</Label>
            <Controller
              control={control}
              name="desiredOutcome"
              render={({ field }) => (
                <div className="flex-1 min-w-0">
                  <PlateEditor initialValue={isFormInitialized ? (data?.desiredOutcome ?? undefined) : undefined} onChange={field.onChange} onHydrate={hydrate(field.name)} />
                </div>
              )}
            />
          </div>

          <div className="border-b flex items-center py-2.5">
            <Label className="min-w-36">Status</Label>
            <Controller
              name="status"
              control={control}
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger className="w-60">
                    <SelectValue placeholder="Select status" />
                  </SelectTrigger>
                  <SelectContent>
                    {ControlObjectiveStatusOptions.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </div>

          <div className="border-b flex items-center py-2.5">
            <Label className="min-w-36">Source</Label>
            <Controller
              name="source"
              control={control}
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger className="w-60">
                    <SelectValue placeholder="Select source" />
                  </SelectTrigger>
                  <SelectContent>
                    {ControlObjectiveSourceOptions.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </div>

          <div className="border-b flex items-center py-2.5">
            <Label className="min-w-36">Type</Label>
            <div>
              <Controller name="controlObjectiveType" control={control} render={({ field }) => <Input className="w-60" {...field} />} />
              <p className="text-xs mt-2">For example: compliance, financial, operational</p>
            </div>
          </div>

          <div className="border-b flex items-center py-2.5">
            <Label className="min-w-36">Category</Label>
            <Controller name="category" control={control} render={({ field }) => <Input className="w-60" {...field} />} />
          </div>

          <div className="border-b flex items-center py-2.5">
            <Label className="min-w-36">Subcategory</Label>
            <Controller name="subcategory" control={control} render={({ field }) => <Input className="w-60" {...field} />} />
          </div>

          <div className="flex items-center py-2.5">
            <Label className="min-w-36">Revision</Label>
            <div className="flex flex-col">
              <Controller
                name="RevisionBump"
                control={control}
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger className="w-60">
                      <SelectValue placeholder="Select revision type" />
                    </SelectTrigger>
                    <SelectContent>
                      {versionBumpOptions.map(({ value, label }) => (
                        <SelectItem key={value} value={value}>
                          {label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              <p className="text-xs mt-2">Current version: {data?.revision ?? 'v0.0.1'}</p>
            </div>
          </div>
        </div>
      )
    },
    [form, hydrate],
  )

  const extraContent = node ? (
    <div className="mt-4">
      <button className="flex items-center gap-1 text-sm font-medium w-full text-left mb-2" onClick={() => setDetailsOpen((o) => !o)}>
        {detailsOpen ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
        Details
      </button>
      {detailsOpen && <ControlObjectiveCard obj={node} actions={<LinkControlsModal controlObjectiveData={node} aria-label="Set associations" />} />}
    </div>
  ) : null

  return (
    <GenericDetailsSheet
      objectType={ObjectTypes.CONTROL_OBJECTIVE}
      form={form}
      entityId={entityId}
      data={node}
      isFetching={isLoading}
      skeleton={<SummarySheetSkeleton columnCount={5} />}
      deleteMutation={deleteMutation}
      update={{ mutation: updateMutation, fields: DETAILS_SHEET_UPDATE_FIELDS, buildChangeExtras: revisionBumpExtras }}
      normalizeData={normalizeData}
      getName={(data) => data.name}
      renderFields={renderFields}
      extraContent={extraContent}
      onClose={handleClose}
    />
  )
}

export default ControlObjectiveDetailsSheet
