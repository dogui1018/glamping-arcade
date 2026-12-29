'use client'

import { useEffect, useRef, useState } from 'react'
import { css } from 'styled-system/css'
import type { Look } from '@/characters/look'
import type { Stage } from '@/three/stage'

const btn = css({
  paddingInline: '10px',
  position: 'relative',
  height: '34px',
  _after: { content: '""', position: 'absolute', inset: '-5px -2px' }, // 보이는 것보다 넓게 눌려요
  borderRadius: '8px',
  fontSize: '12px',
  fontWeight: 700,
  cursor: 'pointer',
  whiteSpace: 'nowrap',
  '@media (max-width: 760px)': { paddingInline: '7px' },
  bg: 'rgba(74,46,28,0.92)',
  color: '#FFF4DC',
  border: '1.5px solid #D9A75F',
})
const MOVES = [
  ['Idle_A', '서기'],
  ['Walking_A', '걷기'],
  ['Waving', '인사'],
  ['Cheering', '환호'],
] as const

/** 내 캐릭터가 크게 서 있는 무대. 끌어서 돌려 볼 수 있어요 */
export function PartyStage({ look, name }: { look: Look; name: string }) {
  const box = useRef<HTMLDivElement>(null)
  const stage = useRef<Stage | null>(null)
  const latest = useRef(look)
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading')
  const [move, setMove] = useState<(typeof MOVES)[number][0]>('Idle_A')

  useEffect(() => {
    let live = true
    import('@/three/stage')
      .then((m) => (live ? m.createStage(box.current!, latest.current) : null))
      .then((s) => {
        if (!s) return
        if (!live) return s.dispose()
        stage.current = s
        s.dress(latest.current)
        setState('ready')
      })
      .catch((e) => {
        console.error(e)
        if (live) setState('error')
      })
    return () => {
      live = false
      stage.current?.dispose()
      stage.current = null
    }
  }, [])
  useEffect(() => {
    latest.current = look
    stage.current?.dress(look)
  }, [look])

  return (
    <div className={css({ position: 'absolute', inset: 0 })}>
      <div
        ref={box}
        role="img"
        aria-label={`내 캐릭터 ${name}`}
        className={css({ position: 'absolute', inset: 0, touchAction: 'none', cursor: 'grab', _active: { cursor: 'grabbing' } })}
      />
      {state !== 'ready' && (
        <p className={css({ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', fontSize: '14px', textAlign: 'center', color: '#2F4A3C' })}>
          {state === 'loading' ? '불러오는 중…' : '3D 화면을 열지 못했어요. 새로고침해 주세요.'}
        </p>
      )}
      <div className={css({ position: 'absolute', insetInline: '2', bottom: '2', display: 'flex', gap: '1', justifyContent: 'center', flexWrap: 'wrap' })}>
        {MOVES.map(([id, label]) => (
          <button
            key={id}
            type="button"
            aria-pressed={move === id}
            className={btn}
            style={move === id ? { background: 'linear-gradient(180deg, #F79A4C, #D8562A)', borderColor: '#FFD9A0' } : undefined}
            onClick={() => {
              setMove(id)
              stage.current?.play(id)
            }}
          >
            {label}
          </button>
        ))}
        <button type="button" aria-label="캐릭터 돌리기" className={btn} onClick={() => stage.current?.turn(Math.PI / 2)}>
          ↻
        </button>
      </div>
    </div>
  )
}
