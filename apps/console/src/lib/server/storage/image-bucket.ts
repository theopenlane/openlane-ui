import 'server-only'
import { storageBindings } from '#storage-bindings'
import type { TReadOnlyBucket } from './bindings'
import type { ImagesBinding, R2ObjectBody } from '@cloudflare/workers-types'

const DISPLAY_MAX_SIZE_PX = 256

const RESIZE_MIN_BYTES = 32 * 1024

const RESIZED_MIME_TYPE = 'image/webp'

type TBucketImage = { body: ArrayBuffer | ReadableStream<Uint8Array>; resizedMimeType?: string; resizeFailed?: boolean }

const streamObject = (object: R2ObjectBody): TBucketImage => {
  const reader = object.body.getReader()
  return {
    body: new ReadableStream<Uint8Array>({
      pull: async (controller) => {
        const { done, value } = await reader.read()
        if (done) controller.close()
        else controller.enqueue(value)
      },
      cancel: (reason) => reader.cancel(reason),
    }),
  }
}

const resizeForDisplay = async (images: ImagesBinding, object: R2ObjectBody): Promise<TBucketImage | null> => {
  try {
    const resized = await images.input(object.body).transform({ width: DISPLAY_MAX_SIZE_PX, height: DISPLAY_MAX_SIZE_PX, fit: 'scale-down' }).output({ format: RESIZED_MIME_TYPE })
    return { body: await resized.response().arrayBuffer(), resizedMimeType: RESIZED_MIME_TYPE }
  } catch (error) {
    console.warn('[stored-image] resize failed, serving the original:', error)
    return null
  }
}

const createImageBucket = (files: TReadOnlyBucket, images?: ImagesBinding) => ({
  read: async (storagePath: string, { allowResize }: { allowResize: boolean }): Promise<TBucketImage | null> => {
    const object = await files.get(storagePath)
    if (!object) return null
    if (!images || !allowResize || object.size < RESIZE_MIN_BYTES) return streamObject(object)

    const resized = await resizeForDisplay(images, object)
    if (resized) return resized

    const original = await files.get(storagePath)
    return original && { ...streamObject(original), resizeFailed: true }
  },
})

export const imageBucket = storageBindings.files ? createImageBucket(storageBindings.files, storageBindings.images) : null
