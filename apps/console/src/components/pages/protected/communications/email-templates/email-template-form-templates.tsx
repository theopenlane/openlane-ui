'use client'

import React from 'react'
import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { descriptionId, errorId, orderProperties } from '@rjsf/utils'
import type { ArrayFieldItemTemplateProps, ArrayFieldTemplateProps, FieldErrorProps, FieldTemplateProps, ObjectFieldTemplateProps, RJSFSchema, TemplatesType } from '@rjsf/utils'
import { GripVertical, Plus, RotateCcw, X } from 'lucide-react'
import { Button } from '@theopenlane/ui/button'
import { FormMessage } from '@theopenlane/ui/form'
import { cn } from '@theopenlane/ui/lib/utils'
import { ReorderContext } from '@/components/shared/reorder-context/reorder-context'
import { isFieldAtDefault, resetFieldsToDefault, type TConfigData } from './email-template-defaults'
import { COLOR_FORMAT, fieldLabelId, type TConfigFormContext } from './email-template-form-context'
import { emailFieldHint, emailFieldItemLabel, emailFieldLabel } from './email-template-layout'

type TFieldPath = FieldTemplateProps['fieldPathId']['path']

const FIELD_WIDTH_CLASS = {
  full: 'col-span-6',
  half: 'col-span-6 @sm:col-span-3',
  third: 'col-span-6 @sm:col-span-3 @lg:col-span-2',
}

const ITEM_COLUMNS_CLASS = 'grid min-w-0 flex-1 grid-cols-1 gap-3 @md:auto-cols-fr @md:grid-flow-col @md:grid-cols-none'

const reorderHandleId = (itemId: string): string => `${itemId}__reorder`

const lastName = (path: TFieldPath): string => String(path.findLast((segment) => typeof segment === 'string') ?? '')

const isArrayItem = (path: TFieldPath): boolean => typeof path.at(-1) === 'number'

const FieldTemplate: React.FC<FieldTemplateProps<TConfigData, RJSFSchema, TConfigFormContext>> = ({ id, fieldPathId, label, schema, required, hidden, displayLabel, children, errors }) => {
  const { path } = fieldPathId
  if (hidden) return <div className="hidden">{children}</div>
  if (path.length === 0) return children

  const name = lastName(path)
  const isItem = isArrayItem(path)
  const isTableCell = path.length > 2
  const showLabel = displayLabel && schema.format !== COLOR_FORMAT
  const hint = displayLabel && !isItem && !isTableCell ? emailFieldHint(name, schema.description) : undefined

  return (
    <div className={cn('flex min-w-0 flex-col gap-1.5', schema.format === COLOR_FORMAT && '[&_label]:font-medium')}>
      {showLabel && (
        <label id={fieldLabelId(id)} htmlFor={id} className={cn('text-sm font-medium', isItem && 'sr-only', isTableCell && '@md:sr-only')}>
          {isItem ? `${emailFieldLabel(name)} ${Number(path.at(-1)) + 1}` : emailFieldLabel(name, label)}
          {required && !isItem && (
            <span className="text-destructive" aria-hidden>
              *
            </span>
          )}
        </label>
      )}
      {children}
      {hint && (
        <p id={descriptionId(id)} className="text-xs text-muted-foreground">
          {hint}
        </p>
      )}
      {errors}
    </div>
  )
}

const FieldErrorTemplate: React.FC<FieldErrorProps> = ({ errors = [], fieldPathId }) => (
  <FormMessage id={errorId(fieldPathId)} error={errors.filter((error): error is string => typeof error === 'string').map((message) => ({ message }))} />
)

const ObjectFieldTemplate: React.FC<ObjectFieldTemplateProps<TConfigData, RJSFSchema, TConfigFormContext>> = ({ properties, fieldPathId, registry, formData = {}, schema }) => {
  if (fieldPathId.path.length > 0) {
    return (
      <div className={ITEM_COLUMNS_CLASS}>
        {properties.map((property) => (
          <React.Fragment key={property.name}>{property.content}</React.Fragment>
        ))}
      </div>
    )
  }

  const { activeSection, defaultValues, onDataChange } = registry.formContext
  if (!activeSection) return null

  const contentByName = new Map(properties.map((property) => [property.name, property.content]))
  const isChangedColor = (field: string) => {
    const property = schema.properties?.[field]
    return !!defaultValues && typeof property === 'object' && property.format === COLOR_FORMAT && !isFieldAtDefault(formData, defaultValues, field)
  }
  const changedColors = activeSection.fields.map((field) => field.name).filter(isChangedColor)
  const resetFields = (fields: string[]) => {
    if (!defaultValues || !onDataChange) return
    onDataChange(resetFieldsToDefault(formData, defaultValues, fields))
  }

  return (
    <div className="flex flex-col gap-4">
      {(activeSection.hint || changedColors.length > 0) && (
        <div className="flex min-h-5 items-center justify-between gap-2">
          <p className="text-xs text-muted-foreground">{activeSection.hint}</p>
          {changedColors.length > 0 && (
            <Button type="button" variant="link" className="shrink-0" icon={<RotateCcw size={14} />} iconPosition="left" onClick={() => resetFields(changedColors)}>
              Reset colors
            </Button>
          )}
        </div>
      )}
      <div className="grid grid-cols-6 gap-4">
        {activeSection.fields.map(({ name, width }) => (
          <div key={name} className={cn('relative min-w-0', FIELD_WIDTH_CLASS[width])}>
            {contentByName.get(name)}
            {changedColors.includes(name) && (
              <Button
                type="button"
                variant="icon"
                size="icon-xs"
                className="absolute right-0 top-0"
                icon={<RotateCcw />}
                descriptiveTooltipText={`Reset ${emailFieldLabel(name)} to default`}
                onClick={() => resetFields([name])}
              />
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

const ItemColumnHeadings: React.FC<{ labels: string[] }> = ({ labels }) => (
  <div aria-hidden className="hidden gap-1 text-xs font-medium text-muted-foreground @md:flex">
    <span className="w-6 shrink-0" />
    <div className={ITEM_COLUMNS_CLASS}>
      {labels.map((label) => (
        <span key={label}>{label}</span>
      ))}
    </div>
    <span className="w-6 shrink-0" />
  </div>
)

const ArrayFieldTemplate: React.FC<ArrayFieldTemplateProps<TConfigData, RJSFSchema, TConfigFormContext>> = ({
  items,
  fieldPathId,
  title,
  schema,
  uiSchema,
  required,
  canAdd,
  disabled,
  readonly,
  onAddClick,
  registry,
}) => {
  const { activeSection, onMoveItem } = registry.formContext
  const name = lastName(fieldPathId.path)
  const label = emailFieldLabel(name, title)
  const itemLabel = emailFieldItemLabel(name)
  const hint = emailFieldHint(name, schema.description)
  const isOnlyField = activeSection?.fields.length === 1
  const headingId = fieldLabelId(fieldPathId.$id)

  const itemSchema = schema.items && typeof schema.items === 'object' && !Array.isArray(schema.items) ? registry.schemaUtils.retrieveSchema(schema.items) : undefined
  const itemUiSchema = uiSchema?.items && typeof uiSchema.items === 'object' ? uiSchema.items : undefined
  const itemFields = orderProperties(Object.keys(itemSchema?.properties ?? {}), itemUiSchema?.['ui:order'])
  const itemIds = items.map((_, index) => String(index))

  const moveItem = (from: number, to: number) => {
    onMoveItem?.(name, from, to)
    document.getElementById(reorderHandleId(`${fieldPathId.$id}_${to}`))?.focus()
  }

  return (
    <div role="group" aria-labelledby={headingId} aria-describedby={hint ? descriptionId(fieldPathId) : undefined} className="flex flex-col gap-2">
      <div className={cn('flex flex-col gap-0.5', isOnlyField && 'sr-only')}>
        <span id={headingId} className="text-sm font-medium">
          {label}
          {required && (
            <span className="text-destructive" aria-hidden>
              *
            </span>
          )}
        </span>
        {hint && (
          <span id={descriptionId(fieldPathId)} className="text-xs text-muted-foreground">
            {hint}
          </span>
        )}
      </div>
      {items.length > 0 && itemFields.length > 0 && <ItemColumnHeadings labels={itemFields.map((field) => emailFieldLabel(field))} />}
      <ReorderContext itemIds={itemIds} itemLabel={itemLabel} onMove={moveItem} restoreFocus={false}>
        <SortableContext items={itemIds} strategy={verticalListSortingStrategy}>
          <div className={cn('flex flex-col gap-2', itemFields.length > 0 && 'divide-y divide-border @md:divide-y-0 *:pb-3 @md:*:pb-0')}>{items}</div>
        </SortableContext>
      </ReorderContext>
      {canAdd && (
        <Button type="button" variant="transparent" className="self-start" icon={<Plus size={14} />} iconPosition="left" disabled={disabled || readonly} onClick={onAddClick}>
          {`Add ${itemLabel}`}
        </Button>
      )}
    </div>
  )
}

const ArrayFieldItemTemplate: React.FC<ArrayFieldItemTemplateProps<TConfigData, RJSFSchema, TConfigFormContext>> = ({ children, buttonsProps, index, totalItems }) => {
  const { hasRemove, disabled, readonly, onRemoveItem, fieldPathId } = buttonsProps
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: String(index) })
  const itemName = `${emailFieldItemLabel(lastName(fieldPathId.path))} ${index + 1}`
  const isLocked = disabled || readonly

  return (
    <div ref={setNodeRef} style={{ transform: CSS.Translate.toString(transform), transition }} className={cn('flex items-start gap-1 rounded-md', isDragging && 'relative z-10 bg-card shadow-md')}>
      <Button
        type="button"
        variant="icon"
        size="icon-xs"
        ref={setActivatorNodeRef}
        className="mt-2 shrink-0 cursor-grab touch-none text-muted-foreground hover:text-foreground"
        {...attributes}
        {...listeners}
        id={reorderHandleId(fieldPathId.$id)}
        aria-label={`Reorder ${itemName}`}
        icon={<GripVertical />}
        disabled={isLocked || totalItems < 2}
      />
      <div className="min-w-0 flex-1">{children}</div>
      {hasRemove && (
        <Button type="button" variant="icon" size="icon-xs" className="mt-2 shrink-0 text-muted-foreground" aria-label={`Remove ${itemName}`} icon={<X />} disabled={isLocked} onClick={onRemoveItem} />
      )}
    </div>
  )
}

export const configFormTemplates: Partial<TemplatesType<TConfigData, RJSFSchema, TConfigFormContext>> = {
  FieldTemplate,
  FieldErrorTemplate,
  ObjectFieldTemplate,
  ArrayFieldTemplate,
  ArrayFieldItemTemplate,
}
