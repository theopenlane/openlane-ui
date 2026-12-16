import * as React from 'react'
import * as CheckboxPrimitive from '@radix-ui/react-checkbox'
import { Check, Minus } from 'lucide-react'
import { cn } from '../../lib/utils'
import { checkboxStyles } from './checkbox.styles'

const { root, indicator, checkIcon } = checkboxStyles()

type TCheckboxProps = React.ComponentPropsWithoutRef<typeof CheckboxPrimitive.Root> & {
  stroke?: number
}

const Checkbox = ({ className, stroke = 2, ref, ...props }: TCheckboxProps & { ref?: React.Ref<React.ComponentRef<typeof CheckboxPrimitive.Root>> }) => {
  const Icon = props.checked === 'indeterminate' ? Minus : Check

  return (
    <CheckboxPrimitive.Root ref={ref} className={cn(root(), className)} {...props}>
      <CheckboxPrimitive.Indicator className={cn(indicator(), className)}>
        <Icon className={cn(checkIcon(), className)} strokeWidth={stroke} />
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  )
}

export { Checkbox }
