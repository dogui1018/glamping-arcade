import { ScreenShell, PixelWindow } from '@/components/ui'

export default async function Page({ params }: PageProps<'/r/[code]/ending'>) {
  const { code } = await params
  return (
    <ScreenShell screenId="E-00" title="엔딩 스테이지">
      <PixelWindow title={`ROOM ${code}`}>
        <p>준비 중이에요. 화면정의서 E-00를 참고해 주세요.</p>
      </PixelWindow>
    </ScreenShell>
  )
}
