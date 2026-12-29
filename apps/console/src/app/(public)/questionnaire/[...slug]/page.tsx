import { notFound } from 'next/navigation'

export { metadata } from '../not-found'

const UnknownQuestionnaire = () => notFound()

export default UnknownQuestionnaire
