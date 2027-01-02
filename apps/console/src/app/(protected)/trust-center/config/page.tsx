import ConfigPage from '@/components/pages/protected/trust-center/config/config-page'
import { type Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Config | Trust Center',
}

const Page: React.FC = () => {
  return <ConfigPage />
}

export default Page
