import React, { Suspense } from 'react'
import { LoaderCircle } from 'lucide-react'
import ConfirmLoginComponent from '@/components/pages/auth/confirm-login/confirm-login'
import { type Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Confirm your account',
}

const ConfirmLoginPage: React.FC = () => {
  return (
    <Suspense fallback={<LoaderCircle className="animate-spin" size={20} />}>
      <ConfirmLoginComponent />
    </Suspense>
  )
}

export default ConfirmLoginPage
