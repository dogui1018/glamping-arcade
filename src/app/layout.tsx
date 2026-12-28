import type { Metadata, Viewport } from 'next'
// 글씨체: 제목과 본문은 나눔스퀘어라운드, 친구가 적은 글은 손글씨 감자꽃마을 (모두 무료, 우리 서버에서 받아요)
import './fonts.css'
import '@fontsource/gamja-flower/index.css'
import './globals.css'
import { InstallGuide, ResumeFullscreen, ToastViewport, ViewportHeal } from '@/components/ui'

export const metadata: Metadata = {
  title: '글램핑 오락실 2027',
  description: '새해 글램핑 추억 기록과 엔딩 스테이지',
  manifest: '/app.webmanifest',
  icons: { icon: '/icons/app-192.png', apple: '/icons/apple-180.png' },
  // 아이폰 홈 화면에 추가하면 주소창 없이 꽉 찬 화면으로 열려요
  appleWebApp: { capable: true, title: '글램핑 오락실', statusBarStyle: 'black-translucent' },
  other: { 'apple-mobile-web-app-capable': 'yes' },
}

export const viewport: Viewport = {
  themeColor: '#1F140C',
  colorScheme: 'light dark', // 다크 모드를 스스로 챙긴다고 알려서 휴대폰이 색을 바꾸지 않게 (globals.css)
  width: 'device-width',
  initialScale: 1,
  // 글을 쓰거나 버튼을 빨리 두 번 눌러도 화면이 확대되지 않게
  minimumScale: 1,
  maximumScale: 1,
  userScalable: false,
  // 노치와 둥근 모서리까지 채우고, 버튼은 안전한 자리(safe-area)에 둬요
  viewportFit: 'cover',
}

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="ko">
      <body>
        {children}
        <ToastViewport />
        <InstallGuide />
        <ResumeFullscreen />
        <ViewportHeal />
      </body>
    </html>
  )
}
