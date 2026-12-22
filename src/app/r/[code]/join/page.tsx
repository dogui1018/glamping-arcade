import { JoinScreen } from '@/components/avatar/JoinScreen'

/** H-03 입장과 캐릭터 꾸미기 */
export default async function Page({ params }: PageProps<'/r/[code]/join'>) {
  const { code } = await params
  return <JoinScreen code={code.toUpperCase()} />
}
