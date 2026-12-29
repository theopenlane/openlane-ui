import { getUnrefreshedCredentials } from '@/lib/server/server-credentials'
import { findStoredImage, readStoredImage } from '@/lib/server/storage/stored-image'
import { isStoredImageSize, isStoredImageSource } from '@/lib/stored-image'
import { isUlid } from '@/lib/validators'

const IMAGE_HEADERS = {
  'Cache-Control': 'private, no-cache',
  'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; sandbox",
  'Cross-Origin-Resource-Policy': 'same-origin',
  Vary: 'Cookie',
  'X-Content-Type-Options': 'nosniff',
}

const ETAG_VERSION = 'v1'

const failure = (status: number) => new Response(null, { status, headers: { 'Cache-Control': 'no-store' } })

const matchesETag = (ifNoneMatch: string | null, etag: string) => !!ifNoneMatch?.split(',').some((candidate) => candidate.trim().replace(/^W\//, '') === etag)

type TRouteContext = { params: Promise<{ source: string; fileId: string }> }

export const GET = async (request: Request, { params }: TRouteContext): Promise<Response> => {
  const { source, fileId } = await params
  const size = new URL(request.url).searchParams.get('size') ?? 'display'
  if (!isStoredImageSource(source) || !isStoredImageSize(size) || !isUlid(fileId)) return failure(404)

  const credentials = await getUnrefreshedCredentials(request)
  if (!credentials) return failure(401)

  try {
    const file = await findStoredImage(source, fileId, credentials)
    if (!file) return failure(404)

    const etag = `"${ETAG_VERSION}-${fileId}-${size}"`
    if (matchesETag(request.headers.get('if-none-match'), etag)) return new Response(null, { status: 304, headers: { ...IMAGE_HEADERS, ETag: etag } })

    const image = await readStoredImage(file, size, credentials)
    if (!image) return failure(404)

    return new Response(image.body, { headers: { ...IMAGE_HEADERS, ...(image.resizeFailed ? {} : { ETag: etag }), 'Content-Type': image.mimeType } })
  } catch (error) {
    console.error('[stored-image] could not load image:', error)
    return failure(502)
  }
}
