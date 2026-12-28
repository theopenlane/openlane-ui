import type { ImagesBinding, R2Bucket } from '@cloudflare/workers-types'

export const storageBindings: { files?: R2Bucket; images?: ImagesBinding } = {}
