import { ScreenShell, PixelWindow } from '@/components/ui'

export default async function Page({ params }: PageProps<'/r/[code]/admin'>) {
  const { code } = await params
  return (
    <ScreenShell screenId="A-01" title="관리자">
      <PixelWindow title={`ROOM ${code}`}>
        <p>준비 중이에요. 화면정의서 A-01를 참고해 주세요.</p>
      </PixelWindow>
    </ScreenShell>
  )
}
