import { useEffect, useRef } from 'react'

export const usePageRestored = (onRestored: () => void) => {
  const onRestoredRef = useRef(onRestored)

  useEffect(() => {
    onRestoredRef.current = onRestored
  })

  useEffect(() => {
    const handlePageShow = (event: PageTransitionEvent) => {
      if (event.persisted) onRestoredRef.current()
    }

    window.addEventListener('pageshow', handlePageShow)
    return () => window.removeEventListener('pageshow', handlePageShow)
  }, [])
}
