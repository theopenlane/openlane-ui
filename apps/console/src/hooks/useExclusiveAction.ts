import { useRef, useState } from 'react'

export const useExclusiveAction = <TAction extends string>() => {
  const inFlightRef = useRef(false)
  const [pending, setPending] = useState<TAction | null>(null)

  const runExclusive = async (action: TAction, run: () => Promise<void>) => {
    if (inFlightRef.current) {
      return
    }

    inFlightRef.current = true
    setPending(action)

    try {
      await run()
    } finally {
      inFlightRef.current = false
      setPending(null)
    }
  }

  return { pending, runExclusive }
}
