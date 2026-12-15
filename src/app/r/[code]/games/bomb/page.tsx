import { ScreenShell, PixelWindow } from '@/components/ui'

export default async function Page({ params }: PageProps<'/r/[code]/games/bomb'>) {
  const { code } = await params
  return (
    <ScreenShell screenId="G-04" title="폭탄 돌리기">
      <PixelWindow title={`ROOM ${code}`}>
        <p>준비 중이에요. 화면정의서 G-04를 참고해 주세요.</p>
      </PixelWindow>
    </ScreenShell>
  )
}
