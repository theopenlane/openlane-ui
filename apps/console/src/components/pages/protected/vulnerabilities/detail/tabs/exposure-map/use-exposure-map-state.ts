import { useState } from 'react'

export type TExposureView = 'map' | 'list'

export const useExposureMapState = (initialView: TExposureView) => {
  const [openOnly, setOpenOnly] = useState(true)
  const [scopes, setScopes] = useState<string[]>([])
  const [view, setView] = useState<TExposureView>(initialView)

  return { openOnly, setOpenOnly, scopes, setScopes, view, setView }
}

export type TExposureMapState = ReturnType<typeof useExposureMapState>
