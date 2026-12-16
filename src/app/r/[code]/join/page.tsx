import { JoinScreen } from '@/components/character/JoinScreen'

/** H-03 입장과 캐릭터 고르기 */
export default async function Page({ params }: PageProps<'/r/[code]/join'>) {
  const { code } = await params
  return <JoinScreen code={code.toUpperCase()} />
}
