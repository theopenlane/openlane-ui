import ServicesPage from '@/components/pages/protected/trust-center/services/services-page'
import { type Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Services | Trust Center',
}

const Page: React.FC = () => {
  return <ServicesPage />
}

export default Page
