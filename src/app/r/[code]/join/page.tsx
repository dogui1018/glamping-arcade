import { ScreenShell, PixelWindow } from '@/components/ui'

export default async function Page({ params }: PageProps<'/r/[code]/join'>) {
  const { code } = await params
  return (
    <ScreenShell screenId="H-03" title="입장">
      <PixelWindow title={`ROOM ${code}`}>
        <p>준비 중이에요. 화면정의서 H-03를 참고해 주세요.</p>
      </PixelWindow>
    </ScreenShell>
  )
}
