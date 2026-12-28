'use client'

import { useState, useSyncExternalStore } from 'react'
import { css } from 'styled-system/css'
import { IconButton, SealedCounter, frameStyle } from '@/components/ui'
import { sfx } from '@/game/sound'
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
  const [tuning, setTuning] = useState(false)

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
      <IconButton icon={soundOn ? 'sound_on' : 'sound_off'} label="소리 조절" size={38} className={css({ pointerEvents: 'auto' })} onClick={() => setTuning((v) => !v)} />
      {tuning && <SoundPanel onClose={() => setTuning(false)} />}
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

/** 배경음과 효과음 크기. 이 휴대폰에만 저장돼요 */
function SoundPanel({ onClose }: { onClose: () => void }) {
  const { soundOn, volume, setVolume, toggleSound } = useSession()
  const row = (label: string, key: 'music' | 'sfx') => (
    <label className={css({ display: 'grid', gridTemplateColumns: '52px 1fr 34px', alignItems: 'center', gap: '10px', fontSize: '14px' })}>
      {label}
      <input
        type="range"
        min={0}
        max={100}
        step={5}
        value={soundOn ? Math.round(volume[key] * 100) : 0}
        onChange={(e) => setVolume({ [key]: Number(e.target.value) / 100 })}
        onPointerUp={() => key === 'sfx' && sfx.pop()}
        className={css({ width: '100%', height: '32px', accentColor: '#FFB86B', cursor: 'pointer', touchAction: 'pan-y' })}
      />
      <span className={css({ textAlign: 'right', fontVariantNumeric: 'tabular-nums', color: 'fg.muted', fontSize: '13px' })}>{soundOn ? Math.round(volume[key] * 100) : 0}</span>
    </label>
  )
  return (
    <>
      <button type="button" aria-label="소리 조절 닫기" onClick={onClose} className={css({ position: 'fixed', inset: 0, pointerEvents: 'auto', cursor: 'default' })} />
      <section
        role="dialog"
        aria-label="소리 조절"
        style={frameStyle('dialog')}
        className={css({
          position: 'absolute',
          top: '46px',
          right: 0,
          width: '270px',
          padding: '12px 14px',
          color: 'cream',
          pointerEvents: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: '4px',
        })}
      >
        {row('배경음', 'music')}
        {row('효과음', 'sfx')}
        <button
          type="button"
          onClick={toggleSound}
          className={css({
            marginTop: '4px',
            minHeight: '38px',
            borderRadius: '10px',
            cursor: 'pointer',
            fontSize: '14px',
            fontWeight: 700,
            bg: 'rgba(143,116,216,0.45)',
            border: '1px solid rgba(185,162,242,0.7)',
          })}
        >
          {soundOn ? '모두 끄기' : '다시 켜기'}
        </button>
      </section>
    </>
  )
}
