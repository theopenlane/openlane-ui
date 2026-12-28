import { env } from 'cloudflare:workers'

export const storageBindings = { files: env.FILES, images: env.IMAGES }
