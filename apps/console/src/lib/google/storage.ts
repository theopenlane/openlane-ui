import { getGoogleAuth } from '@/lib/google/google-auth'

const GCS_UPLOAD_URL = 'https://storage.googleapis.com/upload/storage/v1/b'

export const uploadJsonObject = async (bucket: string, name: string, value: object): Promise<void> => {
  await getGoogleAuth().request({
    url: `${GCS_UPLOAD_URL}/${encodeURIComponent(bucket)}/o?uploadType=media&name=${encodeURIComponent(name)}`,
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(value, null, 2),
  })
}
