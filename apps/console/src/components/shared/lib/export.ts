import { openlaneAPIUrl } from '@repo/dally/auth'
import { currentAccessToken } from '@/lib/graphqlClient'

const FILE_LINK_PREFIX = `${openlaneAPIUrl}/v1/storage/files/`

// fetchFile sends the access token only to core file links; signed storage URLs reject an Authorization header
export const fetchFile = async (url: string, init: RequestInit = {}): Promise<Response> => {
  if (!url.startsWith(FILE_LINK_PREFIX)) return fetch(url, init)

  return fetch(url, { ...init, headers: { Authorization: `Bearer ${await currentAccessToken()}` } })
}

export const fileDownload = async (presignedURL: string, fileName: string, errorNotification: (args: { title: string; variant: 'error' | 'default' }) => void) => {
  try {
    const response = await fetchFile(presignedURL)
    if (!response.ok) throw new Error('Failed to fetch file')

    const blob = await response.blob()
    const url = window.URL.createObjectURL(blob)

    const link = document.createElement('a')
    link.href = url
    link.setAttribute('download', fileName)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)

    window.URL.revokeObjectURL(url)
  } catch {
    errorNotification({
      title: 'An error occurred while downloading file. Please try again.',
      variant: 'error',
    })
  }
}
