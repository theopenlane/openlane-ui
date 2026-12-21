'use client'

import { MemberDisplay } from '@/components/shared/user-display/author-cell'
import { useOrgMemberMap } from '@/lib/graphql-hooks/member'
import React, { useMemo, useRef } from 'react'
import { useFormContext, Controller } from 'react-hook-form'
import { EmptyValue } from '@/components/shared/empty-value/empty-value'
import { usePersistFormField, type TPersistOptions } from '@/components/shared/crud-base/persist-form-field'
import { BookText, CalendarCheck2, Circle, CircleUser, Folder, Tag, UserRoundPen } from 'lucide-react'

import { Select, SelectTrigger, SelectContent, SelectItem } from '@theopenlane/ui/select'
import { CalendarPopover } from '@theopenlane/ui/calendar-popover'
import MultipleSelector from '@theopenlane/ui/multiple-selector'
import { formatDate } from '@/utils/date'
import { type TaskQuery, type TaskTaskStatus, type UpdateTaskInput } from '@repo/codegen/src/schema'
import { useOrganizationMemberOptions } from '@/lib/graphql-hooks/organization'
import { StatusLine } from '@/components/shared/status-line/status-line'
import { useQueryErrorNotification } from '@/hooks/useQueryErrorNotification'
import { type EditTaskFormData } from '../../../hooks/use-form-schema'
import { TaskStatusIconMapper, TaskStatusOptions } from '@/components/shared/enum-mapper/task-enum'
import RelatedObjects from './related-objects'
import useClickOutsideWithPortal from '@/hooks/useClickOutsideWithPortal'
import useEscapeKey from '@/hooks/useEscapeKey'
import { HoverPencilWrapper } from '@/components/shared/hover-pencil-wrapper/hover-pencil-wrapper'
import { useGetTags } from '@/lib/graphql-hooks/tag-definition'
import TagChip from '@/components/shared/tag-chip.tsx/tag-chip'
import { TASK_KIND_ENUM, useCreatableEnumOptions } from '@/lib/graphql-hooks/custom-type-enum'
import { CustomTypeEnumValue } from '@/components/shared/custom-type-enum-chip/custom-type-enum-chip'
import { getEnumLabel } from '@/components/shared/enum-mapper/common-enum'
import { CreatableCustomTypeEnumSelect } from '@/components/shared/custom-type-enum-select/creatable-custom-type-enum-select'
import { FormMessage } from '@theopenlane/ui/form'

type PropertiesProps = {
  isEditing: boolean
  taskData: TaskQuery['task'] | undefined
  internalEditing: keyof EditTaskFormData | null
  setInternalEditing: (field: keyof EditTaskFormData | null) => void
  handleUpdate?: (val: UpdateTaskInput, options?: TPersistOptions) => Promise<void> | void
  isEditAllowed: boolean
  isTemplate: boolean
}

const allProperties = ['assigneeID', 'due', 'status', 'taskKindName', 'tags']

const Properties: React.FC<PropertiesProps> = ({ isEditing, taskData, internalEditing, setInternalEditing, handleUpdate, isEditAllowed, isTemplate }) => {
  const { control, formState, watch, resetField } = useFormContext<EditTaskFormData>()
  const isEditingAssignee = isEditing || internalEditing === 'assigneeID'
  const { orgMembers, isPending: isMembersPending, error: membersError } = useOrganizationMemberOptions({ enabled: isEditingAssignee })
  useQueryErrorNotification({ error: isEditingAssignee ? membersError : null, description: 'Failed to load members' })
  const persistField = usePersistFormField<EditTaskFormData>()

  const { userMap } = useOrgMemberMap([taskData?.assigneeID])
  const assigneeID = watch('assigneeID')
  const assignee = assigneeID ? userMap[assigneeID] : undefined

  const getAssigneeLabel = (assigneeId: string | null | undefined) => {
    if (!assigneeId) return undefined
    const memberLabel = orgMembers?.find((member) => member.value === assigneeId)?.label
    if (memberLabel) return memberLabel
    if (userMap[assigneeId]) return userMap[assigneeId].displayName
    return assigneeId === taskData?.assignee?.id ? taskData.assignee.displayName : undefined
  }

  const statusOptions = TaskStatusOptions
  const { tagOptions } = useGetTags()

  const { enumOptions: taskKindOptions, onCreateOption: createTaskKind } = useCreatableEnumOptions({
    ...TASK_KIND_ENUM,
    isEditAllowed,
  })

  const tags = watch('tags')
  const tagValues = useMemo(() => {
    return (tags ?? [])
      .filter((item): item is string => typeof item === 'string')
      .map((item) => ({
        value: item,
        label: item,
      }))
  }, [tags])

  const renderTags = () => {
    const hasTags = taskData?.tags && taskData.tags.length > 0

    return (
      <div className={`${isEditAllowed ? 'cursor-pointer' : 'cursor-not-allowed'} flex flex-wrap gap-2`}>
        {hasTags ? taskData?.tags?.map((tag, i) => tag && <TagChip tag={tag} key={i} />) : <EmptyValue />}
      </div>
    )
  }

  const triggerRef = useRef<HTMLDivElement>(null)
  const popoverRef = useRef<HTMLDivElement>(null)

  const blurTags = () => {
    const current = taskData?.tags || []
    const next = tagValues.map((item) => item.value)
    const changed = current.length !== next.length || current.some((val) => !next.includes(val))

    if (changed && handleUpdate) {
      void persistField('tags', next, (options) => handleUpdate({ tags: next }, options))
    }
  }

  useClickOutsideWithPortal(
    () => {
      setInternalEditing(null)

      if (internalEditing === 'tags') {
        blurTags()
      }
    },
    {
      refs: { triggerRef, popoverRef },
      enabled: !!internalEditing && allProperties.includes(internalEditing),
    },
  )

  useEscapeKey(
    () => {
      if (!internalEditing) {
        return
      }
      if (['assigneeID', 'due', 'status', 'taskKindName'].includes(internalEditing)) {
        setInternalEditing(null)
      }
      if (internalEditing === 'tags') {
        resetField('tags')
        setInternalEditing(null)
      }
    },
    { enabled: !!internalEditing && allProperties.includes(internalEditing) },
  )

  return (
    <div className="flex flex-col gap-4">
      {/* Assigner */}
      <div className="flex items-center gap-4">
        <CircleUser className="text-primary" size={16} />
        <p className="text-sm w-[120px]">Assigner</p>
        <p className="capitalize text-sm cursor-not-allowed">{taskData?.assigner?.displayName}</p>
      </div>

      {/* Assignee */}
      <div className="flex items-center gap-4">
        <UserRoundPen className="text-primary" size={16} />
        <p className="text-sm w-[120px] shrink-0">Assignee</p>

        {isEditingAssignee ? (
          <Controller
            name="assigneeID"
            control={control}
            render={({ field }) => (
              <div className="w-[250px]" ref={triggerRef}>
                <Select
                  required
                  value={field.value || 'unassigned'}
                  onValueChange={(value) => {
                    const newValue = value === 'unassigned' ? null : value
                    setInternalEditing(null)
                    if (isEditing || !handleUpdate) {
                      field.onChange(newValue)
                      return
                    }
                    if (newValue === (field.value ?? null)) {
                      return
                    }
                    void persistField('assigneeID', newValue, (options) => handleUpdate(newValue ? { assigneeID: newValue } : { clearAssignee: true }, options))
                  }}
                >
                  <SelectTrigger className="w-full">{getAssigneeLabel(field.value) || (field.value ? 'Select' : 'Not Assigned')}</SelectTrigger>
                  <SelectContent ref={popoverRef}>
                    <SelectItem value="unassigned">Not Assigned</SelectItem>
                    {isMembersPending && !membersError && (
                      <div className="px-2 py-1.5">
                        <StatusLine>Loading members...</StatusLine>
                      </div>
                    )}
                    {orgMembers?.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage error={formState.errors.assigneeID} />
              </div>
            )}
          />
        ) : (
          <HoverPencilWrapper
            showPencil={isEditAllowed}
            className={`${isEditAllowed ? 'cursor-pointer' : 'cursor-not-allowed'} capitalize text-sm pr-5`}
            onPencilClick={() => isEditAllowed && !isEditing && setInternalEditing('assigneeID')}
          >
            <div onDoubleClick={() => isEditAllowed && !isEditing && setInternalEditing('assigneeID')}>
              <MemberDisplay isDeleted={assignee?.isDeleted} displayName={assignee?.displayName}>
                {getAssigneeLabel(assigneeID) ?? 'Unassigned'}
              </MemberDisplay>
            </div>
          </HoverPencilWrapper>
        )}
      </div>

      {/* Due Date */}
      {!isTemplate && (
        <div className="flex items-center gap-4">
          <CalendarCheck2 className="text-primary" size={16} />
          <p className="text-sm w-[120px]">Due Date</p>

          {isEditing || internalEditing === 'due' ? (
            <Controller
              name="due"
              control={control}
              render={({ field }) => (
                <div className="w-[250px]" ref={triggerRef}>
                  <CalendarPopover
                    contentRef={popoverRef}
                    field={{
                      ...field,
                      onChange: (newDate) => {
                        setInternalEditing(null)
                        if (isEditing || !handleUpdate) {
                          field.onChange(newDate)
                          return
                        }
                        void persistField('due', newDate, (options) => handleUpdate(newDate ? { due: newDate } : { clearDue: true }, options))
                      },
                    }}
                    disabledFrom={new Date()}
                    buttonClassName="w-full flex justify-between items-center"
                  />
                  <FormMessage error={formState.errors.due} />
                </div>
              )}
            />
          ) : (
            <HoverPencilWrapper
              showPencil={isEditAllowed}
              className={`${isEditAllowed ? 'cursor-pointer' : 'cursor-not-allowed'} text-sm pr-5`}
              onPencilClick={() => isEditAllowed && !isEditing && setInternalEditing('due')}
            >
              <p onDoubleClick={() => isEditAllowed && !isEditing && setInternalEditing('due')}>{formatDate(taskData?.due) || 'No due date'}</p>
            </HoverPencilWrapper>
          )}
        </div>
      )}

      {/* Status */}
      {!isTemplate && (
        <div className="flex items-center gap-4">
          <Circle className="text-primary" size={16} />
          <p className="text-sm w-[120px]">Status</p>

          {isEditing || internalEditing === 'status' ? (
            <Controller
              name="status"
              control={control}
              render={({ field }) => (
                <div className="w-[250px]" ref={triggerRef}>
                  <Select
                    value={field.value}
                    onValueChange={(value) => {
                      const status = value as TaskTaskStatus
                      setInternalEditing(null)
                      if (isEditing || !handleUpdate) {
                        field.onChange(status)
                        return
                      }
                      void persistField('status', status, (options) => handleUpdate({ status }, options))
                    }}
                  >
                    <SelectTrigger className="w-full">{getEnumLabel(field.value as TaskTaskStatus)}</SelectTrigger>
                    <SelectContent ref={popoverRef}>
                      {statusOptions.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {getEnumLabel(option.value as TaskTaskStatus)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage error={formState.errors.status} />
                </div>
              )}
            />
          ) : (
            <HoverPencilWrapper
              showPencil={isEditAllowed}
              className={`${isEditAllowed ? 'cursor-pointer' : 'cursor-not-allowed'} flex items-center space-x-2 text-sm pr-5`}
              onPencilClick={() => isEditAllowed && !isEditing && setInternalEditing('status')}
            >
              <div className="flex items-center space-x-2" onDoubleClick={() => isEditAllowed && !isEditing && setInternalEditing('status')}>
                {taskData?.status ? (
                  <>
                    {TaskStatusIconMapper[taskData.status]}
                    <p>{getEnumLabel(taskData.status)}</p>
                  </>
                ) : (
                  'No status'
                )}
              </div>
            </HoverPencilWrapper>
          )}
        </div>
      )}

      {/* Task Type */}
      <div className="flex items-center gap-4">
        <Folder className="text-primary" size={16} />
        <p className="text-sm w-[120px]">Task Type</p>

        {isEditing || internalEditing === 'taskKindName' ? (
          <Controller
            name="taskKindName"
            control={control}
            render={({ field }) => (
              <div className="w-[250px]" ref={triggerRef}>
                <CreatableCustomTypeEnumSelect
                  itemLabel="task type"
                  value={field.value}
                  options={taskKindOptions}
                  onCreateOption={createTaskKind}
                  contentRef={popoverRef}
                  onValueChange={(value) => {
                    setInternalEditing(null)
                    if (isEditing || !handleUpdate) {
                      field.onChange(value)
                      return
                    }
                    void persistField('taskKindName', value, (options) => handleUpdate({ taskKindName: value }, options))
                  }}
                  placeholder="Select"
                />
                <FormMessage error={formState.errors.taskKindName} />
              </div>
            )}
          />
        ) : (
          <HoverPencilWrapper
            showPencil={isEditAllowed}
            className={`${isEditAllowed ? 'cursor-pointer' : 'cursor-not-allowed'} text-sm pr-5`}
            onPencilClick={() => isEditAllowed && !isEditing && setInternalEditing('taskKindName')}
          >
            <div onDoubleClick={() => isEditAllowed && !isEditing && setInternalEditing('taskKindName')}>
              <CustomTypeEnumValue value={taskData?.taskKindName ?? ''} options={taskKindOptions} placeholder="No category" />
            </div>
          </HoverPencilWrapper>
        )}
      </div>

      {/* Tags */}
      <div className="flex items-center gap-4">
        <Tag className="text-primary" size={16} />
        <p className="text-sm w-[120px] shrink-0">Tags</p>

        {isEditing || internalEditing === 'tags' ? (
          <Controller
            name="tags"
            control={control}
            render={({ field }) => (
              <div className="min-w-0 grow basis-62.5" ref={triggerRef}>
                <MultipleSelector
                  options={tagOptions}
                  hideClearAllButton
                  placeholder="Add tag..."
                  creatable
                  commandProps={{ className: 'w-full' }}
                  value={tagValues}
                  onChange={(selectedOptions) => {
                    const newTags = selectedOptions.map((opt) => opt.value)
                    field.onChange(newTags)
                  }}
                />
                <FormMessage error={formState.errors.tags} />
              </div>
            )}
          />
        ) : (
          <HoverPencilWrapper
            showPencil={isEditAllowed}
            className={`${isEditAllowed ? 'cursor-pointer' : 'cursor-not-allowed'} pr-5`}
            onPencilClick={() => isEditAllowed && !isEditing && setInternalEditing('tags')}
          >
            <div onDoubleClick={() => isEditAllowed && !isEditing && setInternalEditing('tags')}>{renderTags()}</div>
          </HoverPencilWrapper>
        )}
      </div>

      {/* Related Objects */}
      {!isEditing && (
        <div className="flex items-center gap-4">
          <BookText className="text-primary w-4 h-4 shrink-0" />
          <p className="text-sm w-[120px]">Related Objects</p>
          <RelatedObjects taskData={taskData} />
        </div>
      )}
    </div>
  )
}

export default Properties
