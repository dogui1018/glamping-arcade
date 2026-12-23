'use client'

import { useEffect, useRef, useState } from 'react'
import { css } from 'styled-system/css'
import { ActionButtons } from '@/components/game/ActionButtons'
import { Joystick } from '@/components/game/Joystick'
import { RotateOverlay } from '@/components/game/RotateOverlay'
import { SpotWindow } from '@/components/game/SpotWindow'
import { CAPPED, type Outfit3D } from '@/three/people'
import type { World } from '@/three/world'

const NAMES = { mina: '미나', jun: '준', hiker: '등산객', driver: '드라이버', elfa: '요정 A', elfb: '요정 B', witch: '마녀' }
const ROWS: { key: keyof Outfit3D; label: string; options: [string, string][] }[] = [
  {
    key: 'head',
    label: '머리',
    options: [
      ['mina', '청록 단발+캡'],
      ['jun', '파란 머리+캡'],
      ['driver', '짧은 머리'],
      ['hiker', '수염'],
      ['elfa', '금발 묶음'],
      ['elfb', '주황 머리'],
      ['witch', '분홍 단발'],
    ],
  },
  {
    key: 'hat',
    label: '모자',
    options: [
      ['none', '없음'],
      ['hiker', '파란 캡'],
      ['elfa', '초록 방울 모자'],
      ['witch', '마녀 모자'],
    ],
  },
  { key: 'top', label: '상의', options: Object.entries(NAMES) },
  { key: 'bottom', label: '하의', options: Object.entries(NAMES) },
  {
    key: 'glasses',
    label: '안경',
    options: [
      ['none', '없음'],
      ['mina', '뿔테'],
      ['witch', '동그란'],
      ['driver', '선글라스'],
    ],
  },
  {
    key: 'bag',
    label: '가방',
    options: [
      ['none', '없음'],
      ['mina', '미나 가방'],
      ['jun', '준 가방'],
      ['hiker', '등산 배낭'],
    ],
  },
]
const START: Outfit3D = { head: 'jun', hat: 'none', top: 'jun', bottom: 'jun', glasses: 'none', bag: 'jun' }

const chip = css({
  paddingInline: '3',
  paddingBlock: '1.5',
  borderRadius: '10px',
  fontSize: '13px',
  fontWeight: 700,
  cursor: 'pointer',
  bg: 'rgba(28,24,58,0.85)',
  color: '#FFF3DC',
  border: '1px solid rgba(255,255,255,0.25)',
  whiteSpace: 'nowrap',
})

export function Trial3D() {
  const box = useRef<HTMLDivElement>(null)
  const world = useRef<World | null>(null)
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading')
  const [open, setOpen] = useState(false)
  const [look, setLook] = useState<Outfit3D>(START)

  useEffect(() => {
    let live = true
    import('@/three/world')
      .then(({ createWorld }) => createWorld(box.current!, '도국', START))
      .then((w) => {
        if (!live) return w.dispose()
        world.current = w
        setState('ready')
      })
      .catch((e) => {
        console.error(e)
        if (live) setState('error')
      })
    return () => {
      live = false
      world.current?.dispose()
      world.current = null
    }
  }, [])

  const step = (row: (typeof ROWS)[number], d: number) => {
    const i = row.options.findIndex(([v]) => v === look[row.key])
    const next = { ...look, [row.key]: row.options[(i + d + row.options.length) % row.options.length][0] } as Outfit3D
    setLook(next)
    world.current?.dress(next)
  }

  return (
    <div
      className={css({ position: 'fixed', inset: 0, overflow: 'hidden', touchAction: 'none', userSelect: 'none', WebkitUserSelect: 'none', bg: '#1b1a42', fontFamily: 'body' })}
      onContextMenu={(e) => e.preventDefault()}
    >
      <div ref={box} className={css({ position: 'absolute', inset: 0 })} />
      {state !== 'ready' && (
        <p
          className={css({
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontFamily: 'title',
            fontSize: '20px',
            color: '#FFF3DC',
          })}
        >
          {state === 'loading' ? '캠프를 차리는 중…' : '3D 화면을 열지 못했어요. 새로고침해 주세요.'}
        </p>
      )}
      <div className={css({ position: 'absolute', top: '3', left: '3', zIndex: 30, display: 'flex', gap: '2', alignItems: 'flex-start' })}>
        <button type="button" className={chip} onClick={() => setOpen((o) => !o)}>
          👕 옷 갈아입기
        </button>
        {(
          [
            ['Waving', '👋 인사'],
            ['Cheering', '🎉 환호'],
            ['Sit_Floor_Idle', '🔥 앉기'],
          ] as const
        ).map(([c, t]) => (
          <button key={c} type="button" className={chip} onClick={() => world.current?.emote(c)}>
            {t}
          </button>
        ))}
      </div>
      {open && (
        <div
          className={css({
            position: 'absolute',
            top: '64px',
            left: '3',
            zIndex: 30,
            padding: '3',
            borderRadius: '14px',
            bg: 'rgba(28,24,58,0.92)',
            color: '#FFF3DC',
            display: 'grid',
            gap: '1.5',
            width: '270px',
          })}
        >
          {ROWS.map((r) => {
            const off = r.key === 'hat' && CAPPED.includes(look.head)
            return (
              <div
                key={r.key}
                className={css({ display: 'grid', gridTemplateColumns: '40px 32px 1fr 32px', alignItems: 'center', gap: '1', fontSize: '13px', fontWeight: 700 })}
                style={{ opacity: off ? 0.45 : 1 }}
              >
                <span>{r.label}</span>
                <button
                  type="button"
                  aria-label={`${r.label} 이전`}
                  disabled={off}
                  className={css({ cursor: 'pointer', fontSize: '16px', height: '30px' })}
                  onClick={() => step(r, -1)}
                >
                  ◀
                </button>
                <span className={css({ textAlign: 'center' })}>{off ? '캡을 쓴 머리예요' : r.options.find(([v]) => v === look[r.key])![1]}</span>
                <button
                  type="button"
                  aria-label={`${r.label} 다음`}
                  disabled={off}
                  className={css({ cursor: 'pointer', fontSize: '16px', height: '30px' })}
                  onClick={() => step(r, 1)}
                >
                  ▶
                </button>
              </div>
            )
          })}
        </div>
      )}
      <Joystick />
      <ActionButtons />
      <SpotWindow />
      <RotateOverlay />
    </div>
  )
}
