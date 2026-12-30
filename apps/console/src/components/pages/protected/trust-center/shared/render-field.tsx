'use client'

import { Input } from '@theopenlane/ui/input'
import { Textarea } from '@theopenlane/ui/textarea'
import { type FieldValues, type Path, type UseFormRegister } from 'react-hook-form'
import { type TrustCenterSetting } from '@/lib/graphql-hooks/trust-center'

interface RenderBrandFieldProps<TForm extends FieldValues> {
  name: Path<TForm>
  label: string
  component: 'input' | 'textarea'
  isReadOnly: boolean
  setting: TrustCenterSetting
  register: UseFormRegister<TForm>
}

export const RenderBrandField = <TForm extends FieldValues>({ name, label, component, isReadOnly, setting, register }: RenderBrandFieldProps<TForm>) => {
  if (isReadOnly) {
    const value = setting?.[name as keyof TrustCenterSetting]
    const displayValue = typeof value === 'string' || typeof value === 'number' ? value : null

    return (
      <div className="py-2">
        <p className="text-sm text-foreground wrap-break-word">{displayValue || <span className="text-muted-foreground italic">No information provided</span>}</p>
      </div>
    )
  }

  const Component = component === 'input' ? Input : Textarea

  return <Component {...register(name)} placeholder={label} className="w-full" />
}
