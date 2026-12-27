import { useQuery, useQueryClient } from '@tanstack/react-query'
import { TRUST_CENTER_QUERY_KEY } from '@/lib/graphql-hooks/trust-center'
import { type TTrustCenterStatus, type TTrustCenterStatusResponse } from '@/types/trust-center-status'

type TUseTrustCenterStatusParams = {
  trustCenterId: string
  publicUrl: string
  isPublicUrlVerified: boolean
}

const fetchTrustCenterStatus = async (trustCenterId: string): Promise<TTrustCenterStatusResponse> => {
  const response = await fetch(`/api/trust-center-status?${new URLSearchParams({ id: trustCenterId })}`)
  if (!response.ok) throw new Error('Failed to check the trust center status')

  return response.json()
}

export const useTrustCenterStatus = ({ trustCenterId, publicUrl, isPublicUrlVerified }: TUseTrustCenterStatusParams): TTrustCenterStatus | undefined => {
  const queryClient = useQueryClient()

  const { data, isError, isPlaceholderData } = useQuery({
    queryKey: ['trust-center-status', trustCenterId, publicUrl, isPublicUrlVerified],
    queryFn: async () => {
      const checked = await fetchTrustCenterStatus(trustCenterId)
      if (checked.publicUrl === publicUrl && checked.isPublicUrlVerified === isPublicUrlVerified) return checked.status

      queryClient.invalidateQueries({ queryKey: TRUST_CENTER_QUERY_KEY })
      return null
    },
    staleTime: 0,
    refetchOnWindowFocus: true,
  })

  if (isError) return 'UNKNOWN'
  return isPlaceholderData ? undefined : (data ?? undefined)
}
