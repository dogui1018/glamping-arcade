import { GameScreen } from '@/components/game/GameScreen'
import { CHARACTERS } from '@/game/constants'

/**
 * W-01 글램핑장 맵 (프로토타입).
 * 입장(H-03)이 연결되기 전까지는 주소로 캐릭터와 닉네임을 정해요: ?c=0~7&name=도국
 */
export default async function Page({ params, searchParams }: PageProps<'/r/[code]'>) {
  const { code } = await params
  const sp = await searchParams
  const c = Number(sp.c ?? 0)
  const charIndex = Number.isInteger(c) && c >= 0 && c < CHARACTERS.length ? c : 0
  const nickname = (typeof sp.name === 'string' ? sp.name : '나').slice(0, 10)
  return <GameScreen code={code.toUpperCase()} charIndex={charIndex} nickname={nickname} />
}
