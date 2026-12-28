import type { Metadata } from 'next'
import { GameScreen } from '@/components/game/GameScreen'

export async function generateMetadata({ params }: PageProps<'/r/[code]'>): Promise<Metadata> {
  return { manifest: `/r/${(await params).code.toUpperCase()}/app.webmanifest` }
}

/** W-01 글램핑장 맵. 캐릭터가 없으면 H-03 꾸미기 화면으로 보내요. */
export default async function Page({ params }: PageProps<'/r/[code]'>) {
  const { code } = await params
  return <GameScreen code={code.toUpperCase()} />
}
