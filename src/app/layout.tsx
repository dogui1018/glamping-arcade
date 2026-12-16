import type { Metadata, Viewport } from 'next'
// 디자인 시안(Stitch)의 글꼴: 제목 Jua, 본문 Noto Sans KR (패키지에 들어 있어 외부 요청 없이 써요)
import '@fontsource/jua/index.css'
import '@fontsource/noto-sans-kr/400.css'
import '@fontsource/noto-sans-kr/700.css'
import './globals.css'
import { ToastViewport } from '@/components/ui'

export const metadata: Metadata = {
  title: '글램핑 오락실 2027',
  description: '새해 글램핑 추억 기록과 엔딩 스테이지',
}

export const viewport: Viewport = {
  themeColor: '#130E30',
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="ko">
      <body>
        {children}
        <ToastViewport />
      </body>
    </html>
  )
}
