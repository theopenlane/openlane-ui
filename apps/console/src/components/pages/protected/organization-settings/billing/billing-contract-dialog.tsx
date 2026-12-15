'use client'
import React, { useState } from 'react'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@theopenlane/ui/dialog'
import { Input } from '@theopenlane/ui/input'
import { Label } from '@theopenlane/ui/label'
import { useOrganization } from '@/hooks/useOrganization'
import { useGetOrganizationSetting, useUpdateOrganization } from '@/lib/graphql-hooks/organization'
import { useNotification } from '@/hooks/useNotification'
import { useQueryClient } from '@tanstack/react-query'
import { parseErrorMessage } from '@/utils/graphQlErrorMatcher'
import { SaveButton } from '@/components/shared/save-button/save-button'
import { type TAddress } from '@repo/codegen/src/address'
import { ADDRESS_DETAIL_FIELDS, ADDRESS_LINE1_FIELD, EMPTY_ADDRESS } from '@/utils/address'
import { AddressAutocompleteInput } from '@/components/shared/address-autocomplete-input/address-autocomplete-input'
import { Button } from '@theopenlane/ui/button'

const BillingContactDialog = () => {
  const queryClient = useQueryClient()
  const { currentOrgId } = useOrganization()
  const { data: setting } = useGetOrganizationSetting(currentOrgId)
  const { isPending, mutateAsync: updateOrg } = useUpdateOrganization()
  const { successNotification, errorNotification } = useNotification()
  const [open, setOpen] = useState(false)
  const [fullName, setFullName] = useState('')
  const [address, setAddress] = useState<TAddress>(EMPTY_ADDRESS)
  const storedAddress: TAddress = setting?.organization.setting?.billingAddress ?? EMPTY_ADDRESS
  const storedContact = setting?.organization.setting?.billingContact || ''

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    const storedParts = new Map(Object.entries(storedAddress))
    const addressChanged = Object.entries(address).some(([key, value]) => value !== storedParts.get(key))
    const contactChanged = fullName !== storedContact

    if (!addressChanged && !contactChanged) {
      setOpen(false)
      return
    }

    try {
      await updateOrg({
        updateOrganizationId: currentOrgId ?? '',
        input: {
          updateOrgSettings: {
            ...(addressChanged && { billingAddress: address }),
            ...(contactChanged && { billingContact: fullName }),
          },
        },
      })
      queryClient.invalidateQueries({ queryKey: ['organizationSetting', currentOrgId] })
      successNotification({
        title: `Successfully saved your billing address!`,
      })
      setOpen(false)
    } catch (error) {
      const errorMessage = parseErrorMessage(error)
      errorNotification({
        title: 'Error',
        description: errorMessage,
      })
    }
  }

  const handleOpenChange = (next: boolean) => {
    if (next) {
      setAddress(storedAddress)
      setFullName(storedContact)
    }
    setOpen(next)
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange} aria-describedby={undefined}>
      <DialogTrigger asChild>
        <Button variant="link" className="text-sm">
          Edit
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[455px]">
        <DialogHeader>
          <DialogTitle className="text-2xl font-semibold">Billing Address</DialogTitle>
        </DialogHeader>

        <form className="space-y-4" onSubmit={handleSubmit}>
          <div>
            <Label htmlFor="full-name">Full name</Label>
            <Input id="full-name" placeholder="Full name" value={fullName} onChange={(e) => setFullName(e.target.value)} />
          </div>
          <div className="relative">
            <Label htmlFor={ADDRESS_LINE1_FIELD.part}>{ADDRESS_LINE1_FIELD.label}</Label>
            <AddressAutocompleteInput
              id={ADDRESS_LINE1_FIELD.part}
              value={address.line1}
              onChange={(line1) => setAddress((prev) => ({ ...prev, line1 }))}
              onAddressResolved={setAddress}
              onResolveError={() =>
                errorNotification({
                  title: 'Error',
                  description: 'Could not load the details for the selected address, please fill it in manually.',
                })
              }
            />
          </div>

          {ADDRESS_DETAIL_FIELDS.map(({ part, label, placeholder }) => (
            <div key={part}>
              <Label htmlFor={part}>{label}</Label>
              <Input id={part} value={address[part]} onChange={(e) => setAddress((prev) => ({ ...prev, [part]: e.target.value }))} placeholder={placeholder} />
            </div>
          ))}

          <DialogFooter>
            <SaveButton className="w-full" isSaving={isPending} disabled={isPending} />
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export default BillingContactDialog
