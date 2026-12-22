import type { Metadata, Viewport } from 'next'
import localFont from 'next/font/local'
import './globals.css'
import { ToastViewport } from '@/components/ui'

const galmuri11 = localFont({ src: '../fonts/Galmuri11.woff2', variable: '--font-galmuri11', display: 'swap' })
const galmuri11Bold = localFont({ src: '../fonts/Galmuri11-Bold.woff2', variable: '--font-galmuri11-bold', display: 'swap' })
const galmuri14 = localFont({ src: '../fonts/Galmuri14.woff2', variable: '--font-galmuri14', display: 'swap' })

export const metadata: Metadata = {
  title: '글램핑 오락실 2027',
  description: '새해 글램핑 추억 기록과 엔딩 스테이지',
}

export const viewport: Viewport = {
  themeColor: '#14122B',
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="ko" className={`${galmuri11.variable} ${galmuri11Bold.variable} ${galmuri14.variable}`}>
      <body className="scanline">
        {children}
        <ToastViewport />
      </body>
    </html>
  )
}
