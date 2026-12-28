import type { Metadata } from 'next'
import { PartyScreen } from '@/components/party/PartyScreen'

export async function generateMetadata({ params }: PageProps<'/r/[code]/join'>): Promise<Metadata> {
  return { manifest: `/r/${(await params).code.toUpperCase()}/app.webmanifest` }
}

/** H-03 입장: 4인 파티 커스터마이징 */
export default async function Page({ params }: PageProps<'/r/[code]/join'>) {
  const { code } = await params
  return <PartyScreen code={code.toUpperCase()} />
}
