declare module 'cloudflare:workers' {
  import type { ImagesBinding, R2Bucket } from '@cloudflare/workers-types'

  export const env: { FILES?: R2Bucket; IMAGES?: ImagesBinding }
}
