import type { ImagesBinding, R2Bucket } from '@cloudflare/workers-types'

export type TReadOnlyBucket = Pick<R2Bucket, 'get'>

export type TStorageBindings = { files?: TReadOnlyBucket; images?: ImagesBinding }

export const storageBindings: TStorageBindings = {}
