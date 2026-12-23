'use client'

import { useSyncExternalStore } from 'react'
import { css } from 'styled-system/css'
import { IconButton, SealedCounter, frameStyle } from '@/components/ui'
import { useSession } from '@/stores/session'
import { useRoom } from '@/room/room'

const canFullscreen = () => typeof document !== 'undefined' && !!document.documentElement.requestFullscreen

/** 위쪽 정보 줄: 방 이름, 봉인 개수, 전체 화면 */
export function HudBar({ roomName, sealed, waiting }: { roomName: string; sealed: number; waiting: number }) {
  const fullscreenOk = useSyncExternalStore(
    () => () => {},
    canFullscreen,
    () => false,
  )
  const soundOn = useSession((s) => s.soundOn)
  const link = useRoom((s) => s.link)
  const notice = link === 'offline' ? (waiting ? `연결 끊김 · ${waiting}장 대기` : '연결 끊김') : waiting && link !== 'local' ? `${waiting}장 올리는 중` : null
  const toggleSound = useSession((s) => s.toggleSound)

  return (
    <div
      className={css({ position: 'absolute', top: '2', zIndex: 30, display: 'flex', alignItems: 'center', gap: '3', pointerEvents: 'none' })}
      style={{ left: 'calc(12px + env(safe-area-inset-left))', right: 'calc(12px + env(safe-area-inset-right))' }}
    >
      <span
        style={frameStyle('bubble')}
        className={css({ fontFamily: 'title', fontSize: '13px', color: 'cream', paddingInline: '3', minHeight: '32px', display: 'inline-flex', alignItems: 'center' })}
      >
        {roomName}
      </span>
      <SealedCounter count={sealed} />
      {notice && (
        <span
          role="status"
          style={frameStyle('bubble')}
          className={css({ textStyle: 'caption', color: 'cream', paddingInline: '3', minHeight: '32px', display: 'inline-flex', alignItems: 'center', whiteSpace: 'nowrap' })}
        >
          {notice}
        </span>
      )}
      <span className={css({ flex: 1 })} />
      <IconButton
        icon={soundOn ? 'sound_on' : 'sound_off'}
        label={soundOn ? '소리 끄기' : '소리 켜기'}
        size={38}
        className={css({ pointerEvents: 'auto' })}
        onClick={toggleSound}
      />
      {fullscreenOk && (
        <button
          type="button"
          style={frameStyle('purple')}
          className={css({
            pointerEvents: 'auto',
            fontFamily: 'title',
            fontSize: '13px',
            color: 'cream',
            textShadow: '0 1px 2px rgba(40,20,60,0.6)',
            paddingInline: '3',
            height: '38px',
            cursor: 'pointer',
          })}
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
