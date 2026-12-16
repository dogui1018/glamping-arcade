'use client'

import { useSyncExternalStore } from 'react'
import { css } from 'styled-system/css'
import { IconButton, SealedCounter, frameStyle } from '@/components/ui'
import { useSession } from '@/stores/session'

const canFullscreen = () => typeof document !== 'undefined' && !!document.documentElement.requestFullscreen

/** 위쪽 정보 줄: 방 이름, 봉인 개수, 전체 화면 */
export function HudBar({ roomName, sealed }: { roomName: string; sealed: number }) {
  const fullscreenOk = useSyncExternalStore(() => () => {}, canFullscreen, () => false)
  const soundOn = useSession((s) => s.soundOn)
  const toggleSound = useSession((s) => s.toggleSound)

  return (
    <div
      className={css({ position: 'absolute', top: '2', zIndex: 30, display: 'flex', alignItems: 'center', gap: '3', pointerEvents: 'none' })}
      style={{ left: 'calc(12px + env(safe-area-inset-left))', right: 'calc(12px + env(safe-area-inset-right))' }}
    >
      <span style={frameStyle('bubble', 0.4)} className={css({ fontFamily: 'title', fontSize: '13px', color: 'cream', paddingInline: '1' })}>
        {roomName}
      </span>
      <SealedCounter count={sealed} />
      <span className={css({ flex: 1 })} />
      <IconButton icon={soundOn ? 'sound_on' : 'sound_off'} label={soundOn ? '소리 끄기' : '소리 켜기'} size={38} className={css({ pointerEvents: 'auto' })} onClick={toggleSound} />
      {fullscreenOk && (
        <button
          type="button"
          style={frameStyle('purple', 0.45)}
          className={css({ pointerEvents: 'auto', fontFamily: 'title', fontSize: '13px', color: 'cream', textShadow: '0 2px 0 #14122B', paddingInline: '1', cursor: 'pointer' })}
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
