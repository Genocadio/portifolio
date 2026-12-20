import { getPortfolioData } from './data'
import { getPublicChatConfig } from '@/lib/ai-chat'
import { PortfolioClient } from './portfolio-client'

export const dynamic = 'force-dynamic'

export default async function Home() {
  const data = await getPortfolioData()
  const chatAvailable = getPublicChatConfig(data).available

  return <PortfolioClient chatAvailable={chatAvailable} data={data} />
}
