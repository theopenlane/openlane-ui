import CompanyPage from '@/components/pages/protected/trust-center/company/company-page'
import { type Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Company | Trust Center',
}

const Page: React.FC = () => {
  return <CompanyPage />
}

export default Page
