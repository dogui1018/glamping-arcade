'use client'

import { useSyncExternalStore } from 'react'
import { css } from 'styled-system/css'
import { SealedCounter } from '@/components/ui'

const canFullscreen = () => typeof document !== 'undefined' && !!document.documentElement.requestFullscreen

/** 위쪽 정보 줄: 방 이름, 봉인 개수, 전체 화면 */
export function HudBar({ roomName, sealed }: { roomName: string; sealed: number }) {
  const fullscreenOk = useSyncExternalStore(() => () => {}, canFullscreen, () => false)

  return (
    <div
      className={css({ position: 'absolute', top: '2', zIndex: 30, display: 'flex', alignItems: 'center', gap: '3', pointerEvents: 'none' })}
      style={{ left: 'calc(12px + env(safe-area-inset-left))', right: 'calc(12px + env(safe-area-inset-right))' }}
    >
      <span className={css({ textStyle: 'caption', bg: 'rgba(20,18,43,0.75)', paddingInline: '2', paddingBlock: '1' })}>{roomName}</span>
      <SealedCounter count={sealed} />
      <span className={css({ flex: 1 })} />
      {fullscreenOk && (
        <button
          type="button"
          className={css({ pointerEvents: 'auto', textStyle: 'caption', bg: 'bg.panel', borderWidth: 'thin', borderStyle: 'solid', borderColor: 'fg.muted', paddingInline: '2', paddingBlock: '1', cursor: 'pointer' })}
          onClick={async () => {
            try {
              await document.documentElement.requestFullscreen()
              // 안드로이드 크롬만 지원. 안 되면 조용히 넘어가요.
              await (screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> }).lock?.('landscape')
            } catch {}
          }}
        >
          전체 화면
        </button>
      )}
    </div>
  )
}
