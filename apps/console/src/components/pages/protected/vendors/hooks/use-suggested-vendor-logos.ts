import { useMemo } from 'react'
import { useGetSubprocessors } from '@/lib/graphql-hooks/subprocessor'
import { storedLogoUrl } from '@/lib/stored-image'
import { buildVendorLogoProxyUrl, toVendorLogoHost } from '@/lib/vendor-logo'

export type SuggestedLogoSource = 'subprocessor' | 'favicon'

export interface SuggestedLogo {
  id: string
  name: string
  previewUrls: string[]
  originalUrls: string[]
  source: SuggestedLogoSource
}

const isUrl = (url?: string | null): url is string => !!url

export const deriveVendorNameFromDomain = (domain: string): string | null => {
  const host = toVendorLogoHost(domain)
  if (!host) return null
  const label = host.replace(/^www\./, '').split('.')[0]
  if (!label) return null
  return label.charAt(0).toUpperCase() + label.slice(1)
}

interface UseSuggestedVendorLogosArgs {
  vendorName: string
  vendorDisplayName?: string | null
  domains?: string[] | null
  enabled?: boolean
}

export const useSuggestedVendorLogos = ({ vendorName, vendorDisplayName, domains, enabled = true }: UseSuggestedVendorLogosArgs): SuggestedLogo[] => {
  const searchTerms = useMemo(() => {
    const terms = [vendorName]
    if (vendorDisplayName && vendorDisplayName.toLowerCase() !== vendorName.toLowerCase()) {
      terms.push(vendorDisplayName)
    }
    return terms
  }, [vendorName, vendorDisplayName])

  const { subprocessors: nameResults } = useGetSubprocessors({
    where: { nameContainsFold: searchTerms[0] },
    enabled: enabled && !!searchTerms[0],
  })

  const { subprocessors: displayNameResults } = useGetSubprocessors({
    where: searchTerms[1] ? { nameContainsFold: searchTerms[1] } : undefined,
    enabled: enabled && !!searchTerms[1],
  })

  const subprocessors = useMemo(() => [...(nameResults ?? []), ...(displayNameResults ?? [])], [nameResults, displayNameResults])

  return useMemo(() => {
    const seen = new Set<string>()
    const results: SuggestedLogo[] = []

    for (const sp of subprocessors) {
      if (!sp || seen.has(sp.id)) continue
      const previewUrls = [storedLogoUrl(sp.logoFileID), sp.logoRemoteURL].filter(isUrl)
      if (previewUrls.length === 0) continue
      seen.add(sp.id)
      results.push({ id: sp.id, name: sp.name, previewUrls, originalUrls: [storedLogoUrl(sp.logoFileID, 'original'), sp.logoRemoteURL].filter(isUrl), source: 'subprocessor' })
    }

    for (const domain of domains ?? []) {
      const host = toVendorLogoHost(domain)
      if (!host || seen.has(host)) continue
      seen.add(host)
      const faviconUrls = [buildVendorLogoProxyUrl(host)]
      results.push({ id: `favicon:${host}`, name: host, previewUrls: faviconUrls, originalUrls: faviconUrls, source: 'favicon' })
    }

    return results
  }, [domains, subprocessors])
}
