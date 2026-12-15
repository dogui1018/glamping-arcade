import { ScreenShell, PixelWindow } from '@/components/ui'

export default async function Page({ params }: PageProps<'/r/[code]'>) {
  const { code } = await params
  return (
    <ScreenShell screenId="H-04" title="로비">
      <PixelWindow title={`ROOM ${code}`}>
        <p>준비 중이에요. 화면정의서 H-04를 참고해 주세요.</p>
      </PixelWindow>
    </ScreenShell>
  )
}
