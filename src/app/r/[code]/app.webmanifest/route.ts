import { appManifest } from '@/config/app'

/** 방 안에서 홈 화면에 추가하면, 아이콘을 눌렀을 때 그 방이 바로 열려요 */
export async function GET(_: Request, { params }: RouteContext<'/r/[code]/app.webmanifest'>) {
  const code = (await params).code.toUpperCase()
  return Response.json(appManifest(/^[A-Z0-9]{4,12}$/.test(code) ? `/r/${code}` : '/'), { headers: { 'content-type': 'application/manifest+json' } })
}
