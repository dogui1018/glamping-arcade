import { ScreenShell, PixelWindow } from '@/components/ui'

export default async function Page({ params }: PageProps<'/r/[code]/games/manito'>) {
  const { code } = await params
  return (
    <ScreenShell screenId="G-02" title="마니또 뽑기">
      <PixelWindow title={`ROOM ${code}`}>
        <p>준비 중이에요. 화면정의서 G-02를 참고해 주세요.</p>
      </PixelWindow>
    </ScreenShell>
  )
}
