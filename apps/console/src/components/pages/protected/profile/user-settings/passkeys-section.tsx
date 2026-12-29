'use client'

import { useTheme } from 'next-themes'
import { useNotification } from '@/hooks/useNotification'
import { useCreatePasskey } from '@/hooks/usePasskey'
import { type GetUserProfileQuery, type Webauthn } from '@repo/codegen/src/schema'
import { Badge } from '@theopenlane/ui/badge'
import { Button } from '@theopenlane/ui/button'
import { Panel, PanelHeader } from '@theopenlane/ui/panel'
import { useMemo } from 'react'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@theopenlane/ui/dialog'
import { useDeletePasskey, useGetPasskeys } from '@/lib/graphql-hooks/passkey'
import rawData from '@/lib/passkeys.json' with { type: 'json' }
import { CancelButton } from '@/components/shared/cancel-button.tsx/cancel-button'

type PasskeyEntry = {
  name?: string
  icon_dark?: string
  icon_light?: string
}

type PasskeysData = Record<string, PasskeyEntry>

const passkeysData = rawData as PasskeysData

const getPasskeyData = (id: string): PasskeyEntry => {
  const passkey = passkeysData[id]

  return {
    name: passkey?.name || '',
    icon_dark: passkey?.icon_dark || '',
    icon_light: passkey?.icon_light || '',
  }
}

const PasskeySection = ({ userData }: { userData: GetUserProfileQuery | undefined }) => {
  const { handleConfigure, loading } = useCreatePasskey(userData?.user.email)
  const { data: passkeys } = useGetPasskeys()

  const passKeyConfig = useMemo(() => {
    if (!userData?.user.setting.isWebauthnAllowed) {
      return {
        badge: <Badge variant="secondary">Recommended</Badge>,
        text: <p className="text-sm text-muted-foreground">With Passkeys, you can securely sign into your account using just your fingerprint, face, screen lock, or security key</p>,
        buttons: [],
      }
    }

    return {
      badge: <Badge variant="default">Enabled</Badge>,
      text: <p className="text-sm">Be sure to keep your screen locks private and security keys safe, so only you can use them.</p>,
      buttons: [],
    }
  }, [userData?.user.setting.isWebauthnAllowed])

  return (
    <Panel>
      <PanelHeader heading="Passkeys and Security Keys" noBorder />
      <div className="flex w-full justify-between">
        <div className="flex w-full justify-between">
          <div className="rounded-lg bg-card border flex-1">
            <div className="flex flex-col">
              <div className="p-3 border-b">
                <div className="flex items-center justify-between mb-2">
                  <h2 className="text-sm font-medium">Passkeys {passKeyConfig?.badge}</h2>
                </div>
                <div className="flex items-center justify-between">
                  <span>{passKeyConfig?.text}</span>
                  <Button variant="primary" onClick={handleConfigure} loading={loading} disabled={loading}>
                    {passkeys?.webauthns?.edges?.length ? 'Add another Passkey' : 'Add passkey'}
                  </Button>
                </div>
              </div>
              {userData?.user.setting.isWebauthnAllowed && (
                <div className="divide-y">
                  {passkeys?.webauthns?.edges?.map((passkey) => {
                    const key = passkey?.node as Webauthn
                    return <PasskeyItem passkey={key} key={key.id} />
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </Panel>
  )
}

const PasskeyItem = ({ passkey }: { passkey: Webauthn }) => {
  const { successNotification, errorNotification } = useNotification()
  const passkeyData = getPasskeyData(passkey.aaguid)
  const { resolvedTheme } = useTheme()

  const iconSrc = resolvedTheme === 'dark' ? passkeyData.icon_dark : passkeyData.icon_light

  const { mutateAsync: deletePasskey } = useDeletePasskey()

  const removePasskeys = async () => {
    try {
      await deletePasskey({ deleteWebauthnId: passkey.id })
      successNotification({
        title: `Your passkeys have been removed`,
      })
    } catch {
      errorNotification({
        title: 'Failed to delete your passkey device',
      })
    }
  }
  return (
    <div className="flex items-center justify-between p-3 border-b last:border-b-0">
      <div className="flex items-center gap-2">
        {iconSrc && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={iconSrc} alt="Passkey icon" className="w-5 h-5" />
        )}
        <div>
          <p className="font-medium">{passkeyData.name || 'Passkey device'}</p>
          <p className="text-sm text-muted-foreground">Added on {new Date(passkey.createdAt).toLocaleDateString()}</p>
        </div>
      </div>
      <Dialog>
        <DialogTrigger asChild>
          <Button variant="destructiveOutline">Remove</Button>
        </DialogTrigger>
        <DialogContent className="sm:max-w-[455px]">
          <DialogHeader>
            <DialogTitle className="text-2xl font-semibold">Remove your Passkey</DialogTitle>
            <DialogDescription className="pt-2">
              Are you sure you want to remove this passkey? You will no longer be able to use this passkey to authenticate anymore as this operation cannot be reversed
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end space-x-4 pt-4">
            <DialogClose asChild>
              <CancelButton />
            </DialogClose>
            <Button variant="destructive" onClick={removePasskeys}>
              Remove Passkey
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default PasskeySection
