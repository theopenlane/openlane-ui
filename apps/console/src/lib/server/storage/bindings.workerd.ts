import { env } from 'cloudflare:workers'
import type { TStorageBindings } from './bindings'

export const storageBindings: TStorageBindings = { files: env.FILES, images: env.IMAGES }
