import * as React from 'react'

import { cn } from '@theopenlane/ui/lib/utils'

const Card = ({ className, ref, ...props }: React.HTMLAttributes<HTMLDivElement> & { ref?: React.Ref<HTMLDivElement> }) => (
  <div ref={ref} className={cn('rounded-lg border bg-card [--surface:var(--color-card)] shadow-xs', className)} {...props} />
)

const CardHeader = ({ className, ref, ...props }: React.HTMLAttributes<HTMLDivElement> & { ref?: React.Ref<HTMLDivElement> }) => (
  <div ref={ref} className={cn('flex flex-col space-y-1.5 p-6', className)} {...props} />
)

type CardTitleProps = React.ComponentProps<'div'> & { as?: 'div' | 'h2' | 'h3' | 'p' }

const CardTitle = ({ as: Component = 'div', className, ...props }: CardTitleProps) => <Component className={cn('text-lg font-medium px-6 py-5', className)} {...props} />

const CardDescription = ({ className, ref, ...props }: React.HTMLAttributes<HTMLDivElement> & { ref?: React.Ref<HTMLDivElement> }) => (
  <div ref={ref} className={cn('text-sm text-muted-foreground px-6', className)} {...props} />
)

const CardContent = ({ className, ref, ...props }: React.HTMLAttributes<HTMLDivElement> & { ref?: React.Ref<HTMLDivElement> }) => <div ref={ref} className={cn('p-6 pt-6', className)} {...props} />

const CardFooter = ({ className, ref, ...props }: React.HTMLAttributes<HTMLDivElement> & { ref?: React.Ref<HTMLDivElement> }) => (
  <div ref={ref} className={cn('flex items-center p-6 pt-0', className)} {...props} />
)

export { Card, CardHeader, CardFooter, CardTitle, CardDescription, CardContent }
