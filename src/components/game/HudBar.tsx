'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { css } from 'styled-system/css'
import { Flag, PixelButton, SealedCounter, frameStyle, useFullscreen } from '@/components/ui'
import { sfx } from '@/game/sound'
import { useSession } from '@/stores/session'
import { useRoom } from '@/room/room'

/** 위쪽 정보: 나침반 옆 이름표와 봉인 개수, 오른쪽 줄에 매단 깃발 메뉴 */
export function HudBar({ code, sealed, waiting }: { code: string; sealed: number; waiting: number }) {
  const soundOn = useSession((s) => s.soundOn)
  const nickname = useSession((s) => s.profile?.nickname)
  const link = useRoom((s) => s.link)
  const notice = link === 'offline' ? (waiting ? `연결 끊김 · ${waiting}장 대기` : '연결 끊김') : waiting && link !== 'local' ? `${waiting}장 올리는 중` : null
  const router = useRouter()
  const [tuning, setTuning] = useState(false)
  const { mode, toggle } = useFullscreen()

  return (
    <>
      <div
        className={css({ position: 'absolute', top: '15px', zIndex: 24, display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: '5px', pointerEvents: 'none' })}
        style={{ left: 'calc(94px + env(safe-area-inset-left))' }}
      >
        <div className={css({ position: 'relative', filter: 'drop-shadow(0 3px 4px rgba(20,10,4,0.4))' })}>
          {/* 이름표 뒤로 접힌 리본 끝 */}
          <span
            aria-hidden
            className={css({
              position: 'absolute',
              right: '-13px',
              top: '5px',
              width: '26px',
              height: '31px',
              bg: '#A8482C',
              clipPath: 'polygon(0 0, 100% 0, 62% 50%, 100% 100%, 0 100%)',
            })}
          />
          <div
            style={{ ...frameStyle('cloth'), boxShadow: 'none' }}
            className={css({
              position: 'relative',
              height: '33px',
              display: 'flex',
              alignItems: 'baseline',
              gap: '8px',
              paddingLeft: '30px',
              paddingRight: '14px',
              lineHeight: '30px',
              whiteSpace: 'nowrap',
              fontFamily: 'title',
            })}
          >
            <span className={css({ fontSize: '15px', color: '#46281A', maxWidth: '116px', overflow: 'hidden', textOverflow: 'ellipsis' })}>{nickname}</span>
            <span className={css({ fontSize: '11px', color: '#7A5433' })}>{code} 캠프</span>
          </div>
        </div>
        <div className={css({ display: 'flex', gap: '6px', paddingLeft: '26px' })}>
          <SealedCounter count={sealed} />
          {notice && (
            <span
              role="status"
              style={frameStyle('bubble')}
              className={css({ fontSize: '12px', color: '#FFD9A0', paddingInline: '9px', minHeight: '27px', display: 'inline-flex', alignItems: 'center', whiteSpace: 'nowrap' })}
            >
              {notice}
            </span>
          )}
        </div>
      </div>

      <nav
        aria-label="메뉴"
        className={css({ position: 'absolute', top: 0, zIndex: 30, display: 'flex', gap: '7px', paddingTop: '5px', pointerEvents: 'none' })}
        style={{ right: 'calc(14px + env(safe-area-inset-right))' }}
      >
        {/* 깃발을 매단 줄 */}
        <svg
          viewBox="0 0 100 10"
          preserveAspectRatio="none"
          aria-hidden
          className={css({ position: 'absolute', top: 0, left: '-40px', right: '-80px', width: 'calc(100% + 120px)', height: '10px' })}
        >
          <path d="M0 0Q50 14 100 0" fill="none" stroke="#5A3A24" strokeWidth="2.6" vectorEffect="non-scaling-stroke" />
        </svg>
        <Flag icon="hanger" text="꾸미기" color="#B5452F" onClick={() => router.push(`/r/${code}/join`)} />
        <Flag icon={soundOn ? 'sound' : 'mute'} text="소리" label="소리 조절" color="#2F6B58" onClick={() => setTuning((v) => !v)} />
        {mode !== 'none' && (
          <Flag
            icon={mode === 'full' ? 'shrink' : 'full'}
            text={mode === 'full' ? '작게' : '크게'}
            label={mode === 'full' ? '화면 줄이기' : '전체 화면'}
            color="#B77A22"
            onClick={toggle}
          />
        )}
        {tuning && <SoundPanel onClose={() => setTuning(false)} />}
      </nav>
    </>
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
          top: '68px',
          right: 0,
          width: '282px',
          padding: '16px 18px 18px',
          color: 'cream',
          pointerEvents: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: '4px',
        })}
      >
        {row('배경음', 'music')}
        {row('효과음', 'sfx')}
        <PixelButton variant="secondary" onClick={toggleSound} className={css({ marginTop: '6px', fontSize: '15px' })}>
          {soundOn ? '모두 끄기' : '다시 켜기'}
        </PixelButton>
      </section>
    </>
  )
}
