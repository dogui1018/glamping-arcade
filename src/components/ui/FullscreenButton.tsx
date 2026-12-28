'use client'

import { useSyncExternalStore } from 'react'
import { css, cx } from 'styled-system/css'
import { frameStyle } from './Frame'

const watch = (cb: () => void) => {
  document.addEventListener('fullscreenchange', cb)
  return () => document.removeEventListener('fullscreenchange', cb)
}
const now = () => (!document.documentElement.requestFullscreen ? 'none' : document.fullscreenElement ? 'full' : 'window')

/** 전체 화면 켜고 끄기. 안 되는 휴대폰(아이폰 사파리)에서는 보이지 않아요. 켜 두면 다른 화면으로 가도 이어져요 */
export function FullscreenButton({ className, style }: { className?: string; style?: React.CSSProperties }) {
  const mode = useSyncExternalStore(watch, now, () => 'none')
  if (mode === 'none') return null
  const toggle = async () => {
    try {
      if (document.fullscreenElement) return await document.exitFullscreen()
      await document.documentElement.requestFullscreen()
      // 안드로이드 크롬만 지원. 안 되면 조용히 넘어가요.
      await (screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> }).lock?.('landscape')
    } catch {}
  }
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
          textShadow: '0 1px 2px rgba(40,20,60,0.6)',
          paddingInline: '3',
          height: '38px',
          cursor: 'pointer',
          whiteSpace: 'nowrap',
        }),
        className,
      )}
      style={{ ...frameStyle('purple'), ...style }}
    >
      {mode === 'full' ? '화면 줄이기' : '전체 화면'}
    </button>
  )
}
