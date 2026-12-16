import { PartyScreen } from '@/components/party/PartyScreen'

/** H-03 입장: 4인 파티 커스터마이징 */
export default async function Page({ params }: PageProps<'/r/[code]/join'>) {
  const { code } = await params
  return <PartyScreen code={code.toUpperCase()} />
}
