'use client'

import React, { useId } from 'react'
import { Input } from '@theopenlane/ui/input'
import { Switch } from '@theopenlane/ui/switch'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@theopenlane/ui/select'
import { EmailTemplateType, isEmailTemplateType } from '@/lib/email-template-type'
import { getEnumLabel } from '@/components/shared/enum-mapper/common-enum'

interface EmailTemplateBasicFieldsProps {
  name: string
  onNameChange: (value: string) => void
  type: EmailTemplateType
  typeOptions: EmailTemplateType[]
  onTypeChange: (value: EmailTemplateType) => void
  typeLocked: boolean
  active: boolean
  onActiveChange: (active: boolean) => void
}

const typeHint = (type: EmailTemplateType, typeLocked: boolean): string | undefined => {
  if (typeLocked) return 'The type of a saved template cannot be changed.'
  if (type === EmailTemplateType.QUESTIONNAIRE) return 'Sent by questionnaire campaigns. Always includes the questionnaire access button.'
  return undefined
}

type EmailTemplateNameFieldProps = Pick<EmailTemplateBasicFieldsProps, 'name' | 'onNameChange'> & { placeholder?: string }

export const EmailTemplateNameField: React.FC<EmailTemplateNameFieldProps> = ({ name, onNameChange, placeholder = 'e.g. Welcome Email' }) => {
  const nameId = useId()

  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-sm font-medium" htmlFor={nameId}>
        Name<span className="text-destructive">*</span>
      </label>
      <Input id={nameId} value={name} onChange={(e) => onNameChange(e.target.value)} placeholder={placeholder} />
    </div>
  )
}

export const EmailTemplateBasicFields: React.FC<EmailTemplateBasicFieldsProps> = ({ name, onNameChange, type, typeOptions, onTypeChange, typeLocked, active, onActiveChange }) => {
  const typeId = useId()
  const activeId = useId()
  const hint = typeHint(type, typeLocked)

  return (
    <div className="grid items-start gap-4 md:grid-cols-[2fr_1fr_auto]">
      <EmailTemplateNameField name={name} onNameChange={onNameChange} />
      <div className="flex flex-col gap-1.5">
        <label className="text-sm font-medium" htmlFor={typeId}>
          Type
        </label>
        <Select value={type} onValueChange={(value) => isEmailTemplateType(value) && onTypeChange(value)} disabled={typeLocked}>
          <SelectTrigger id={typeId} className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {typeOptions.map((option) => (
              <SelectItem key={option} value={option}>
                {getEnumLabel(option)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
      </div>
      <div className="flex h-10 items-center gap-2 md:mt-6.5">
        <label className="text-sm font-medium" htmlFor={activeId}>
          Active
        </label>
        <Switch id={activeId} checked={active} onCheckedChange={onActiveChange} />
      </div>
    </div>
  )
}
