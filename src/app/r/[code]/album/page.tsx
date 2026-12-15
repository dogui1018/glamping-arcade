import { ScreenShell, PixelWindow } from '@/components/ui'

export default async function Page({ params }: PageProps<'/r/[code]/album'>) {
  const { code } = await params
  return (
    <ScreenShell screenId="E-07" title="앨범">
      <PixelWindow title={`ROOM ${code}`}>
        <p>준비 중이에요. 화면정의서 E-07를 참고해 주세요.</p>
      </PixelWindow>
    </ScreenShell>
  )
}
