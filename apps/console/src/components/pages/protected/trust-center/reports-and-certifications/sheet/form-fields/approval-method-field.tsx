'use client'

import { useFormContext } from 'react-hook-form'
import { Label } from '@theopenlane/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@theopenlane/ui/select'
import { TrustCenterDocAccessGrantApprovalMethod } from '@repo/codegen/src/schema'
import { enumToOptions, getEnumLabel } from '@/components/shared/enum-mapper/common-enum'
import { FormMessage } from '@theopenlane/ui/form'

interface Props {
  isEditing: boolean
}

export const ApprovalMethodField = ({ isEditing }: Props) => {
  const {
    setValue,
    watch,
    formState: { errors },
  } = useFormContext()
  const approvalMethod: string = watch('approvalMethod')

  return (
    <div className="flex flex-col gap-2">
      <Label>Approval</Label>
      {isEditing ? (
        <>
          <Select value={approvalMethod || ''} onValueChange={(val) => setValue('approvalMethod', val as TrustCenterDocAccessGrantApprovalMethod, { shouldValidate: true, shouldDirty: true })}>
            <SelectTrigger>
              <SelectValue placeholder="Select approval" />
            </SelectTrigger>
            <SelectContent>
              {enumToOptions(TrustCenterDocAccessGrantApprovalMethod).map(({ value, label }) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <FormMessage error={errors.approvalMethod} />
          <p className="text-xs text-muted-foreground">Manual documents are left out of full access and every request for one is approved by a person.</p>
        </>
      ) : (
        <p className="text-base text-muted-foreground mt-1">{approvalMethod ? getEnumLabel(approvalMethod) : '—'}</p>
      )}
    </div>
  )
}
