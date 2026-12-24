'use client'

import { DashboardLayout } from '@/components/layouts/dashboard/dashboard'
import ErrorPage from '@/components/shared/error/error-page'

export default function NotFoundPage() {
  return <DashboardLayout error={<ErrorPage />} />
}
