'use client'

import { createOrganizationStyles } from './create-organization.styles'
import { Panel, PanelHeader } from '@theopenlane/ui/panel'
import { useNotification } from '@/hooks/useNotification'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { Form, FormItem, FormLabel, FormField, FormControl, FormMessage } from '@theopenlane/ui/form'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@theopenlane/ui/tooltip'
import { Input } from '@theopenlane/ui/input'
import { Button } from '@theopenlane/ui/button'
import { useRouter } from 'next/navigation'
import { z } from 'zod'
import { InfoIcon } from 'lucide-react'
import { useCreateOrganization, useGetOrganizationsForCurrentUser } from '@/lib/graphql-hooks/organization'
import { useEnterOrganization } from '@/hooks/useEnterOrganization'
import { ClientError } from 'graphql-request'
import { parseErrorMessage } from '@/utils/graphQlErrorMatcher'
import Skeleton from '@/components/shared/skeleton/skeleton'

const formSchema = z.object({
  name: z
    .string()
    .min(2, {
      message: 'Name must be at least 2 characters',
    })
    .max(32, {
      message: 'Please use 32 characters at maximum.',
    }),
  displayName: z.string().min(2, {
    message: 'Display name must be at least 2 characters',
  }),
})

export const CreateOrganizationForm = () => {
  const { push } = useRouter()
  const { errorNotification } = useNotification()
  const enterOrganization = useEnterOrganization()
  const { data, isLoadingOrganizations } = useGetOrganizationsForCurrentUser()
  const isFirstOrg = data?.organizations.edges?.length === 1
  const heading = isFirstOrg ? 'Create your first organization' : 'Create another organization'
  const { isPending, mutateAsync: createOrg } = useCreateOrganization()

  const { container } = createOrganizationStyles()
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: '',
      displayName: '',
    },
  })

  const { setValue } = form

  const createOrganization = async ({ name, displayName }: { name: string; displayName?: string }) => {
    try {
      const response = await createOrg({
        input: {
          name: name,
          displayName: displayName,
        },
      })

      const status = await enterOrganization(response.data.createOrganization.organization.id)

      if (status === 'switched') {
        push('/dashboard')
      }

      if (status === 'failed') {
        form.reset()
      }
    } catch (error: unknown) {
      let errorMessage: string | undefined
      if (error instanceof ClientError) {
        errorMessage = parseErrorMessage(error.response.errors)
      }
      errorNotification({
        title: errorMessage ?? 'Failed to create organization. Please try again.',
      })
    }
  }

  const onSubmit = (data: z.infer<typeof formSchema>) => {
    createOrganization({ name: data.name, displayName: data.displayName })
  }

  return (
    <div className={container()}>
      <Panel>
        <PanelHeader
          heading={isLoadingOrganizations ? <Skeleton height={20} className="w-full max-w-[280px] rounded-md" /> : heading}
          subheading={!isLoadingOrganizations && isFirstOrg ? 'To get started create a organization for your business or department.' : null}
        />
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    Name
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger className="bg-transparent">
                          <InfoIcon size={14} className="mx-1" />
                        </TooltipTrigger>
                        <TooltipContent side="right">Name must be unique, with a maximum length of 32 characters</TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  </FormLabel>
                  <FormControl>
                    <Input {...field} onChangeCapture={(e) => setValue('displayName', (e.target as HTMLInputElement).value)} />
                  </FormControl>
                  <FormMessage reserveSpace={false} />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="displayName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    Display name
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger className="bg-transparent">
                          <InfoIcon size={14} className="mx-1" />
                        </TooltipTrigger>
                        <TooltipContent side="right">Non-unique user-friendly name for the organization; usually the same as the name</TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  </FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage reserveSpace={false} />
                </FormItem>
              )}
            />
            <Button type="submit">{isPending ? 'Creating organization' : 'Create organization'}</Button>
          </form>
        </Form>
      </Panel>
    </div>
  )
}
