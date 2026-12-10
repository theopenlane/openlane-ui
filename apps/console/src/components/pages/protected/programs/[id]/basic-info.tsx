'use client'

import { onActivateKeyDown } from '@repo/ui/lib/a11y'
import { useGetProgramBasicInfo, useUpdateProgram } from '@/lib/graphql-hooks/program'
import { Card } from '@repo/ui/cardpanel'
import { useParams } from 'next/navigation'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useForm, useWatch, Controller, FormProvider, type Path, type FieldValues, type UseFormReturn } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { Input } from '@repo/ui/input'
import { Button } from '@repo/ui/button'
import { useNotification } from '@/hooks/useNotification'
import { useQueryClient } from '@tanstack/react-query'
import MultipleSelector, { type Option } from '@repo/ui/multiple-selector'
import { Textarea } from '@repo/ui/textarea'
import { Pencil } from 'lucide-react'
import { parseErrorMessage } from '@/utils/graphQlErrorMatcher'
import { orClear, useDirtyInput, type TFieldMappers, passthrough } from '@/hooks/useDirtyInput'
import { ProgramProgramStatus, type GetProgramBasicInfoQuery, type UpdateProgramInput } from '@repo/codegen/src/schema'
import { useGetOrgMemberships, useUserSelect } from '@/lib/graphql-hooks/member'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@repo/ui/select'
import { AuthorDisplay } from '@/components/shared/user-display/author-cell'
import { useAccountRoles } from '@/lib/query-hooks/permissions'
import { canEdit } from '@/lib/authz/utils'
import { useStandardsSelect } from '@/lib/graphql-hooks/standard'
import { Label } from '@repo/ui/label'
import { BookText } from 'lucide-react'
import { docsHelpAvailable } from '@repo/dally/ai'
import { useDocsHelpNavigate } from '@/components/shared/docs-help/docs-help-context'
import { useGetTags } from '@/lib/graphql-hooks/tag-definition'
import TagChip from '@/components/shared/tag-chip.tsx/tag-chip'
import { SaveButton } from '@/components/shared/save-button/save-button'
import { CancelButton } from '@/components/shared/cancel-button.tsx/cancel-button'
import { useGetCustomTypeEnums } from '@/lib/graphql-hooks/custom-type-enum'
import { CustomTypeEnumValue } from '@/components/shared/custom-type-enum-chip/custom-type-enum-chip'
import { ObjectTypes } from '@repo/codegen/src/type-names'
import { objectToSnakeCase } from '@/utils/strings'
import { useSession } from 'next-auth/react'
import { isSoc2Framework } from '@/constants/trust-services-categories'
import { SOC_2_FRAMEWORK_NAME } from '@/constants/trust-services-category-names'
import TrustServicesCategoriesField from './trust-services-categories-field'
import { FormMessage } from '@repo/ui/form'

const formSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  description: z.string().optional(),
  tags: z.array(z.string()).optional(),
  programOwnerID: z.string().optional(),
  frameworkName: z.string().optional(),
})

type FormValues = z.infer<typeof formSchema>

const PROGRAM_BASIC_INFO_UPDATE_FIELDS = {
  description: orClear('clearDescription'),
  tags: orClear('clearTags'),
  programOwnerID: orClear('clearProgramOwner'),
  frameworkName: orClear('clearFrameworkName'),
  name: passthrough,
} satisfies TFieldMappers<FormValues, UpdateProgramInput>

const toFormValues = (program: GetProgramBasicInfoQuery['program']): FormValues => ({
  name: program.name ?? '',
  description: program.description ?? '',
  tags: program.tags ?? [],
  programOwnerID: program.programOwnerID ?? '',
  frameworkName: program.frameworkName ?? '',
})

const BasicInformation = () => {
  const { data: session } = useSession()
  const navigateDocs = useDocsHelpNavigate()
  const { id } = useParams<{ id: string }>()
  const { data } = useGetProgramBasicInfo(id)
  const { mutateAsync: updateProgram, isPending } = useUpdateProgram()
  const ownerID = data?.program.programOwnerID
  const { members } = useGetOrgMemberships({ where: { userID: ownerID, includeDeleted: true }, enabled: !!ownerID })
  const { userOptions } = useUserSelect({})
  const ownerMemberships = members.filter((member) => member && member.user?.id === ownerID)
  const programOwner = ownerMemberships.find((member) => !member.isDeleted) ?? ownerMemberships[0]
  const programOwnerDisplayName = programOwner?.user.displayName
  const program = data?.program
  const frameworkName = program?.frameworkName

  const { enumOptions } = useGetCustomTypeEnums({
    where: {
      objectType: objectToSnakeCase(ObjectTypes.PROGRAM),
      field: 'kind',
    },
  })

  const { data: permission } = useAccountRoles(ObjectTypes.PROGRAM, id)
  const isEditAllowed = canEdit(permission?.roles, session)
  const canManageCategories = isEditAllowed && program?.status !== ProgramProgramStatus.ARCHIVED

  const [isEditing, setIsEditing] = useState(false)

  const queryClient = useQueryClient()
  const { successNotification, errorNotification } = useNotification()

  const { standardOptions } = useStandardsSelect({})
  const standardOptionsNormalized = standardOptions.map((s) => ({ label: s.label, value: s.value }))
  const { tagOptions } = useGetTags()

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: program?.name ?? '',
      description: program?.description ?? '',
      tags: program?.tags ?? [],
    },
  })
  const buildDirtyInput = useDirtyInput(form)
  const tags = useWatch({ control: form.control, name: 'tags' })
  const tagValues = useMemo(() => (tags ?? []).map((tag) => ({ label: tag, value: tag })), [tags])

  const isEditingRef = useRef(isEditing)
  useEffect(() => {
    isEditingRef.current = isEditing
  }, [isEditing])

  useEffect(() => {
    if (program && !isEditingRef.current) {
      form.reset(toFormValues(program))
    }
  }, [program, form])

  const handleCancel = () => {
    form.reset(program ? toFormValues(program) : undefined)
    setIsEditing(false)
  }

  const onSubmit = async (values: FormValues) => {
    try {
      const input = await buildDirtyInput<UpdateProgramInput>(values, PROGRAM_BASIC_INFO_UPDATE_FIELDS)

      if (Object.keys(input).length === 0) {
        form.reset()
        setIsEditing(false)
        return
      }

      await updateProgram({ updateProgramId: id, input })

      successNotification({
        title: 'Program updated',
        description: 'Basic information updated successfully.',
      })

      queryClient.invalidateQueries({ queryKey: ['programs', id] })
      form.reset(values)
      setIsEditing(false)
    } catch (error) {
      const errorMessage = parseErrorMessage(error)
      errorNotification({
        title: 'Error',
        description: errorMessage,
      })
    }
  }

  return (
    <Card className="p-8 flex-1">
      <FormProvider {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-3 ">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-semibold">Basic information</h2>
            {!isEditing && isEditAllowed && (
              <Button
                disabled={program?.status === ProgramProgramStatus.ARCHIVED}
                className="h-8! p-2!"
                variant="secondary"
                type="button"
                icon={<Pencil />}
                iconPosition="left"
                onClick={() => setIsEditing(true)}
              >
                Edit
              </Button>
            )}
            {isEditing && (
              <div className="flex gap-2">
                <SaveButton disabled={isPending} />
                <CancelButton onClick={handleCancel}></CancelButton>
              </div>
            )}
          </div>
          {/* Name */}
          <div className="flex flex-col border-b pb-3 w-full">
            <div className="flex items-center">
              <Label className="block w-56 shrink-0">Name</Label>
              <div className="flex flex-col w-full">
                {isEditing ? <Controller name="name" control={form.control} render={({ field }) => <Input {...field} className="w-full" />} /> : <span>{program?.name || '—'}</span>}
                <FormMessage error={form.formState.errors.name} />
              </div>
            </div>
          </div>
          {/* Type */}
          <div className="flex border-b pb-3 items-center">
            <Label className="block w-56 shrink-0">Type</Label>
            <div className="flex w-full flex-wrap items-center gap-3">
              <CustomTypeEnumValue value={program?.programKindName || ''} options={enumOptions ?? []} placeholder="-" />
              {docsHelpAvailable && program?.programKindName === 'Gap Analysis' && (
                <button
                  type="button"
                  onClick={() => navigateDocs({ title: 'Gap Analysis', query: 'gap analysis', prefer: 'gapanalysis' })}
                  className="inline-flex items-center gap-1.5 text-sm text-[var(--color-info)] hover:underline underline-offset-4"
                >
                  What is a gap analysis?
                  <BookText size={12} />
                </button>
              )}
            </div>
          </div>
          {/* Framework */}
          <FrameworkField form={form} program={program} isEditing={isEditing} isEditAllowed={isEditAllowed} standardOptionsNormalized={standardOptionsNormalized} name="frameworkName" />
          {isSoc2Framework(frameworkName) && <TrustServicesCategoriesField programId={id} frameworkName={SOC_2_FRAMEWORK_NAME} canManage={canManageCategories} />}
          {/* Tags */}
          {(isEditing || (program?.tags && program.tags.length > 0)) && (
            <div className="flex border-b pb-3 items-center">
              <Label className="block w-56 shrink-0">Tags</Label>
              <div className="text-sm text-left flex gap-2 w-full">
                {isEditing ? (
                  <Controller
                    name="tags"
                    control={form.control}
                    render={({ field }) => (
                      <MultipleSelector
                        options={tagOptions}
                        placeholder="Add tag..."
                        creatable
                        className="w-full"
                        commandProps={{ className: 'w-full' }}
                        value={tagValues}
                        onChange={(selected) => {
                          const values = selected.map((s) => s.value)
                          field.onChange(values)
                        }}
                      />
                    )}
                  />
                ) : (
                  program?.tags?.map((tag, i) => <TagChip key={i} tag={tag} />)
                )}
              </div>
            </div>
          )}
          {/* Description */}
          <div className="flex border-b pb-3 items-center">
            <Label className="block w-56 shrink-0">Description</Label>
            <div className="flex-1">
              <Controller
                name="description"
                control={form.control}
                render={({ field }) =>
                  isEditing ? (
                    <Textarea {...field} value={field.value ?? ''} placeholder="Add a description..." />
                  ) : (
                    <p className={`${!program?.description && 'text-neutral-400!'}`}>{program?.description || '—'}</p>
                  )
                }
              />
            </div>
          </div>
          {/* Program Owner */}
          <div className="flex pb-3 items-center">
            <Label className="block w-56 shrink-0">Program Owner</Label>
            <div className="flex-1">
              <Controller
                name="programOwnerID"
                control={form.control}
                render={({ field }) =>
                  isEditing ? (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger className="">
                        {userOptions.find((u) => u.value === field.value)?.label || (field.value && field.value === programOwner?.user.id && programOwnerDisplayName) || 'Select owner'}
                      </SelectTrigger>
                      <SelectContent>
                        {userOptions.map((user) => (
                          <SelectItem key={user.value} value={user.value}>
                            {user.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : programOwner?.isDeleted ? (
                    <AuthorDisplay author={{ kind: 'removed', displayName: programOwner.user.displayName }} />
                  ) : (
                    <p className={`${!programOwnerDisplayName && 'text-neutral-400!'}`}>{programOwnerDisplayName || '—'}</p>
                  )
                }
              />
            </div>
          </div>
        </form>
      </FormProvider>
    </Card>
  )
}

export default BasicInformation

interface FrameworkFieldProps<T extends FieldValues> {
  form: UseFormReturn<T>
  program?: { frameworkName?: string | null }
  isEditing: boolean
  isEditAllowed: boolean
  standardOptionsNormalized: Option[]
  name: Path<T>
}

export const FrameworkField = <T extends FieldValues>({ form, program, isEditing, isEditAllowed, standardOptionsNormalized, name }: FrameworkFieldProps<T>) => {
  const [query, setQuery] = useState(program?.frameworkName || '')
  const [showSuggestions, setShowSuggestions] = useState(false)

  const filteredSuggestions = standardOptionsNormalized.filter((opt) => opt.label.toLowerCase().includes(query.toLowerCase()))
  useEffect(() => {
    setQuery(program?.frameworkName || '')
  }, [isEditing, program])

  return (
    <div className="flex border-b pb-3 items-center relative">
      <Label className="block w-56 shrink-0">Framework</Label>
      <div className="flex-1 relative">
        <Controller
          name={name}
          control={form.control}
          render={({ field }) => {
            const isEditable = isEditing && isEditAllowed
            const value = field.value || ''

            return isEditable ? (
              <div className="relative ">
                <Input
                  value={query || value}
                  onChange={(e) => {
                    const val = e.target.value
                    setQuery(val)
                    setShowSuggestions(true)
                    field.onChange(val)
                  }}
                  onFocus={() => setShowSuggestions(true)}
                  onBlur={() => setTimeout(() => setShowSuggestions(false), 150)} // allow click before closing
                  placeholder="Enter framework name"
                />

                {showSuggestions && filteredSuggestions.length > 0 && (
                  <ul className="absolute z-10 mt-1 w-full max-h-48 overflow-auto rounded-md border bg-popover p-1 shadow-popover">
                    {filteredSuggestions.map((opt) => {
                      const selectSuggestion = () => {
                        field.onChange(opt.label)
                        setQuery(opt.label)
                        setShowSuggestions(false)
                      }

                      return (
                        <li
                          key={opt.value}
                          role="option"
                          aria-selected={false}
                          tabIndex={0}
                          onMouseDown={selectSuggestion}
                          onKeyDown={onActivateKeyDown(selectSuggestion)}
                          className="cursor-pointer rounded-sm px-2 py-1 text-sm hover:bg-popover-accent"
                        >
                          {opt.label}
                        </li>
                      )
                    })}
                  </ul>
                )}
              </div>
            ) : (
              <p className={`${!program?.frameworkName && 'text-neutral-400!'}`}>{program?.frameworkName || '—'}</p>
            )
          }}
        />
      </div>
    </div>
  )
}
