import { ScreenShell, PixelWindow } from '@/components/ui'

export default async function Page({ params }: PageProps<'/r/[code]/capture'>) {
  const { code } = await params
  return (
    <ScreenShell screenId="M-01" title="추억 남기기">
      <PixelWindow title={`ROOM ${code}`}>
        <p>준비 중이에요. 화면정의서 M-01를 참고해 주세요.</p>
      </PixelWindow>
    </ScreenShell>
  )
}
