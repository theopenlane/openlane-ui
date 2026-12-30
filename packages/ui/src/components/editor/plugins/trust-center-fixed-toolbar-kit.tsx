'use client'

import { createPlatePlugin } from 'platejs/react'

import { FixedToolbar } from '@theopenlane/ui/components/ui/fixed-toolbar.tsx'
import { TrustCenterToolbarButtons } from '@theopenlane/ui/components/ui/trust-center-toolbar-buttons.tsx'

export const TrustCenterFixedToolbarKit = [
  createPlatePlugin({
    key: 'trust-center-fixed-toolbar',
    render: {
      beforeEditable: () => (
        <FixedToolbar>
          <TrustCenterToolbarButtons />
        </FixedToolbar>
      ),
    },
  }),
]
