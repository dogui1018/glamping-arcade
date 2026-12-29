'use client'

import { useSyncExternalStore } from 'react'
import { create } from 'zustand'
import { css, cx } from 'styled-system/css'
import { frameStyle } from './Frame'
import { openInstallGuide } from './InstallGuide'

type Mode = 'none' | 'window' | 'full' | 'guide'
const watch = (cb: () => void) => {
  document.addEventListener('fullscreenchange', cb)
  return () => document.removeEventListener('fullscreenchange', cb)
}
/** 홈 화면 아이콘으로 열었는지. 이때는 이미 주소창 없이 꽉 차 있어요 */
export const asApp = () =>
  matchMedia('(display-mode: standalone)').matches ||
  (matchMedia('(display-mode: fullscreen)').matches && !document.fullscreenElement) ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true
const now = (): Mode => {
  if (document.fullscreenElement) return 'full'
  if (asApp()) return 'none'
  if (!document.documentElement.requestFullscreen) return /iPhone|iPod/.test(navigator.userAgent) ? 'guide' : 'none'
  return 'window'
}

const toggle = async () => {
  // 아이폰은 웹에서 전체 화면을 켤 수 없어서, 홈 화면에 추가하는 방법을 알려줘요
  if (now() === 'guide') return openInstallGuide()
  try {
    if (document.fullscreenElement) return await document.exitFullscreen()
    await document.documentElement.requestFullscreen()
    // 안드로이드 크롬만 지원. 안 되면 조용히 넘어가요.
    await (screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> }).lock?.('landscape')
  } catch {}
}

/**
 * 갤럭시는 사진첩이나 카메라를 열면 전체 화면과 가로 고정이 저절로 꺼져요. 다시 켜려면 손으로 한 번 눌러야 해서,
 * 사진을 고르러 가기 전에 기억해 두었다가 돌아오면 물어봐요 (ResumeFullscreen)
 */
export const useResume = create<{ ask: boolean }>()(() => ({ ask: false }))
let away = false
export function leavingForPhotos() {
  if (!document.fullscreenElement) return
  away = true
  const lost = () => {
    if (away && !document.fullscreenElement) useResume.setState({ ask: true })
  }
  const back = () => {
    if (document.hidden) return
    lost()
    // 돌아온 뒤 조금 늦게 꺼지는 폰도 있어요. 그다음부터는 스스로 끈 것으로 봐요
    setTimeout(() => {
      lost()
      away = false
      stop()
    }, 2500)
  }
  const stop = () => {
    document.removeEventListener('fullscreenchange', lost)
    document.removeEventListener('visibilitychange', back)
    removeEventListener('focus', back)
  }
  document.addEventListener('fullscreenchange', lost)
  document.addEventListener('visibilitychange', back)
  addEventListener('focus', back)
}

/** 전체 화면 상태. 이미 꽉 차 있거나 방법이 없으면 'none', 아이폰이면 'guide' */
export function useFullscreen() {
  return { mode: useSyncExternalStore<Mode>(watch, now, () => 'none'), toggle }
}

/** 전체 화면 켜고 끄기. 켜 두면 다른 화면으로 가도 이어져요 */
export function FullscreenButton({ className, style }: { className?: string; style?: React.CSSProperties }) {
  const { mode } = useFullscreen()
  if (mode === 'none') return null
  return (
    <button
      type="button"
      onClick={toggle}
      className={cx(
        css({
          pointerEvents: 'auto',
          flexShrink: 0,
          fontFamily: 'title',
          fontSize: '13px',
          color: 'cream',
          textShadow: '0 1px 2px rgba(40,20,8,0.6)',
          paddingInline: '4',
          height: '38px',
          cursor: 'pointer',
          whiteSpace: 'nowrap',
        }),
        className,
      )}
      style={{ ...frameStyle('wood'), ...style }}
    >
      {mode === 'full' ? '화면 줄이기' : '전체 화면'}
    </button>
  )
}
