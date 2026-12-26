import type { Metadata, Viewport } from 'next'
// 글씨체: 제목과 본문은 나눔스퀘어라운드, 친구가 적은 글은 손글씨 감자꽃마을 (모두 무료, 우리 서버에서 받아요)
import './fonts.css'
import '@fontsource/gamja-flower/index.css'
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
