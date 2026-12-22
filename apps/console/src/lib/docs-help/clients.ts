import { promisify } from 'node:util'
import { gunzip } from 'node:zlib'
import type { gaxios } from 'google-auth-library'
import { docsHelpEnabled, googleProjectID, docsRagCorpusID } from '@repo/dally/ai'
import { crc32cBase64 } from '@/lib/google/crc32c'
import { getGoogleAuth } from '@/lib/google/google-auth'
import { getVertexGenAI, type ScreenedGenAI } from '@/lib/google/vertex-genai'
import { delay } from '@/utils/async'

const GCS_BUCKETS_URL = 'https://storage.googleapis.com/storage/v1/b'
const GCS_DOWNLOAD_DEADLINE_MS = 10_000 // 10s

const GZIP_MAGIC = [0x1f, 0x8b]

const gunzipAsync = promisify(gunzip)

export const getDocsGenAI = (): ScreenedGenAI | null => (docsHelpEnabled && googleProjectID && docsRagCorpusID ? getVertexGenAI() : null)

const decodeObject = async (headers: Headers, body: Buffer): Promise<string> => {
  const storedEncoding = headers.get('x-goog-stored-content-encoding')
  const isCompressed = headers.get('content-encoding') === 'gzip' && body.length > 1 && body[0] === GZIP_MAGIC[0] && body[1] === GZIP_MAGIC[1]
  if (storedEncoding === 'identity' || (storedEncoding === 'gzip' && isCompressed)) {
    const expected = /(?:^|,)\s*crc32c=([^,]+)/.exec(headers.get('x-goog-hash') ?? '')?.[1]
    if (!expected || crc32cBase64(body) !== expected) throw new Error('storage returned a page whose crc32c does not match')
  }
  const bytes = isCompressed ? await gunzipAsync(body) : body
  return bytes.toString('utf8')
}

// fetch the full extracted page file from the corpus bucket
export const fetchGcsFile = async (gsUri: string, signal?: AbortSignal): Promise<string | null> => {
  const match = /^gs:\/\/([^/]+)\/(.+)$/.exec(gsUri)
  if (!match || signal?.aborted) return null

  const deadline = new AbortController()
  const deadlineTimer = setTimeout(() => deadline.abort(new DOMException('GCS page download deadline exceeded', 'AbortError')), GCS_DOWNLOAD_DEADLINE_MS)
  const downloadSignal = signal ? AbortSignal.any([signal, deadline.signal]) : deadline.signal

  try {
    const options: gaxios.GaxiosOptions & { compress: boolean } = {
      url: `${GCS_BUCKETS_URL}/${encodeURIComponent(match[1])}/o/${encodeURIComponent(match[2])}?alt=media`,
      method: 'GET',
      responseType: 'arraybuffer',
      headers: { 'Accept-Encoding': 'gzip', 'Cache-Control': 'no-store' },
      compress: false,
      signal: downloadSignal,
      retry: true,
      retryConfig: {
        retryBackoff: (_error, delayMs) => delay(delayMs, downloadSignal),
      },
    }
    const response = await getGoogleAuth().request<ArrayBuffer>(options)
    const text = await decodeObject(response.headers, Buffer.from(response.data))
    downloadSignal.throwIfAborted()
    return text
  } catch (err) {
    if (!signal?.aborted) {
      const reason = deadline.signal.aborted ? deadline.signal.reason : err
      console.error('docs-help full-page fetch error:', reason instanceof Error ? reason.message : reason)
    }
    return null
  } finally {
    clearTimeout(deadlineTimer)
  }
}
