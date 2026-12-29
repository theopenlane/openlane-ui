export { getDataUrlByteSize } from '@theopenlane/surveyjs-components'

export const toDataUrl = (base64: string, mimeType: string) => `data:${mimeType};base64,${base64}`

export const blobToDataUrl = (blob: Blob, mimeType: string) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(new Blob([blob], { type: mimeType }))
  })
