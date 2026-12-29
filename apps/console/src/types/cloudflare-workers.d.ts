declare module 'cloudflare:workers' {
  import type { ImagesBinding } from '@cloudflare/workers-types'
  import type { TReadOnlyBucket } from '@/lib/server/storage/bindings'

  export const env: { FILES?: TReadOnlyBucket; IMAGES?: ImagesBinding }
}
