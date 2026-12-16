import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '../../lib/utils'

const badgeVariants = cva('inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs transition-colors focus:outline-hidden  h-fit', {
  variants: {
    variant: {
      default: 'border-transparent btn-secondary',
      secondary: 'border-transparent bg-secondary hover:bg-secondary/80 transition-colors duration-500',
      outline: 'text-foreground',
      primary: 'bg-primary/10 text-primary-text',
      gold: 'border-transparent bg-gold-trial text-white',
      destructive: 'border-transparent error text-white bg-red-700',
      select: 'border-transparent bg-border text-paragraph',
      green: 'text-success-text border-success/24 bg-success/16',
      blue: 'bg-info/16 border-info/24 text-info-text',
      warning: 'text-warning-text border-warning/24 bg-warning/16',
      red: 'text-destructive-text border-destructive/24 bg-destructive/16',
      purple: 'bg-purple-500/10 border-purple-500/20 text-purple-600 dark:text-purple-400',
      white: 'text-foreground border-foreground/24 bg-foreground/16',
      document: 'rounded-sm text-document-chip bg-homepage-card-item-transparent border border-switch-bg-inactive h-5 py-2 px-1.5 font-normal leading-4',
    },
  },
  defaultVariants: {
    variant: 'default',
  },
})

export interface BadgeProps extends React.HTMLAttributes<HTMLDivElement>, VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />
}

Badge.displayName = 'Badge'

export { Badge, badgeVariants }
