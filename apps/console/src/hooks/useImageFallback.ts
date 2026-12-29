import { useEffect, useRef, useState } from 'react'

export type TImageSource = string | null | undefined

const RETRY_DELAY_MS = 30 * 1000 // 30s

export const useImageFallback = (sources: readonly TImageSource[]) => {
  const [failedSources, setFailedSources] = useState<readonly string[]>([])
  const retryTimersRef = useRef(new Map<string, ReturnType<typeof setTimeout>>())
  const src = sources.find((source): source is string => !!source && !failedSources.includes(source))

  useEffect(() => {
    const retryTimers = retryTimersRef.current
    return () => {
      retryTimers.forEach((timer) => clearTimeout(timer))
      retryTimers.clear()
    }
  }, [])

  const retryOnce = (source: string) => {
    if (retryTimersRef.current.has(source)) return
    const retry = () => {
      const probe = new Image()
      probe.onload = () => setFailedSources((failed) => failed.filter((failedSource) => failedSource !== source))
      probe.src = source
    }
    retryTimersRef.current.set(source, setTimeout(retry, RETRY_DELAY_MS))
  }

  const onError = () => {
    if (!src) return
    setFailedSources((failed) => [...failed, src])
    retryOnce(src)
  }

  return { src, onError }
}
