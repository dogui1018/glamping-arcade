import { ScreenShell, PixelWindow } from '@/components/ui'

export default async function Page({ params }: PageProps<'/r/[code]/games'>) {
  const { code } = await params
  return (
    <ScreenShell screenId="G-01" title="미니게임">
      <PixelWindow title={`ROOM ${code}`}>
        <p>준비 중이에요. 화면정의서 G-01를 참고해 주세요.</p>
      </PixelWindow>
    </ScreenShell>
  )
}
