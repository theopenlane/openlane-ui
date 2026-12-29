import { extensionForMimeType } from '@/components/shared/file-preview/preview-mime'
import { storedLogoUrl } from '@/lib/stored-image'

export const VENDOR_LOGO_DOMAIN_REGEX = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/

export const VENDOR_LOGO_SIZE = {
  default: 128,
  min: 16,
  max: 256,
} as const

export const toVendorLogoHost = (domain: string): string | null => {
  const trimmed = domain.trim().toLowerCase()
  if (!trimmed) return null
  try {
    const { hostname } = new URL(trimmed.includes('://') ? trimmed : `https://${trimmed}`)
    return VENDOR_LOGO_DOMAIN_REGEX.test(hostname) ? hostname : null
  } catch {
    return null
  }
}

export const buildVendorLogoProxyUrl = (host: string, size: number = VENDOR_LOGO_SIZE.default): string => `/api/vendor-logo?domain=${encodeURIComponent(host)}&sz=${size}`

const toLogoFile = async (response: Response): Promise<File> => {
  if (!response.ok) throw new Error('Failed to fetch logo')
  const blob = await response.blob()
  return new File([blob], `logo${extensionForMimeType(blob.type) ?? '.jpg'}`, { type: blob.type })
}

const fetchLogoAsFile = async (logoUrl: string): Promise<File> => toLogoFile(await fetch(logoUrl))

export const fetchFirstLogo = async ([logoUrl, ...remainingUrls]: readonly string[]): Promise<File> => {
  try {
    return await fetchLogoAsFile(logoUrl)
  } catch (error) {
    if (remainingUrls.length === 0) throw error
    return fetchFirstLogo(remainingUrls)
  }
}

export const fetchStoredLogo = async (fileId?: string | null): Promise<File | undefined> => {
  const logoUrl = storedLogoUrl(fileId, 'original')
  if (!logoUrl) return undefined
  const response = await fetch(logoUrl)
  return response.status === 404 ? undefined : toLogoFile(response)
}
