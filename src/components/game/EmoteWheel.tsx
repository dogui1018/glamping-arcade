'use client'

import { useEffect, useRef, useState } from 'react'
import { css } from 'styled-system/css'
import { Coin, Icon, aroundHand, frameStyle } from '@/components/ui'
import { EMOTES, type Choice } from '@/game/emotes'
import { gameStore, useGameStore } from '@/game/store'

/** 원판에서 단추가 놓이는 반지름, 단추 크기, 원판 크기 */
const [RING, SIZE, PLATE] = [91, 50, 246]

/** 동작 단추. 누르면 나무 원판이 펼쳐지고, 둘레의 동작을 고르면 바로 해요 */
export function EmoteWheel({
  onPick,
  onOpen,
  onToggle,
}: {
  onPick: (e: Choice) => void
  /** 처음 펼칠 때 동작을 미리 불러와요 */ onOpen: () => void
  onToggle: (open: boolean) => void
}) {
  const [open, setOpen] = useState(false)
  const running = useGameStore((s) => s.running)
  const plate = useRef<HTMLDivElement>(null)
  const latest = useRef({ onOpen, onToggle })
  useEffect(() => {
    latest.current = { onOpen, onToggle }
  })
  useEffect(() => {
    latest.current.onToggle(open)
    if (!open) return
    latest.current.onOpen()
    // 원판 바깥(조이스틱도)을 누르면 닫혀요
    const out = (e: PointerEvent) => !plate.current?.contains(e.target as Node) && setOpen(false)
    window.addEventListener('pointerdown', out, true)
    return () => window.removeEventListener('pointerdown', out, true)
  }, [open])
  useEffect(() => () => latest.current.onToggle(false), [])
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.repeat || /INPUT|TEXTAREA/.test((e.target as HTMLElement)?.tagName ?? '') || gameStore.getState().openSpot) return
      if (e.code === 'KeyR') setOpen((v) => !v)
      if (e.code === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [])

  if (!open) return <Coin icon="face" label="동작 고르기" title="동작 고르기 (R)" size={48} style={{ ...aroundHand(-54, -62, 48), zIndex: 30 }} onClick={() => setOpen(true)} />
  return (
    <div
      ref={plate}
      role="dialog"
      aria-label="동작 고르기"
      className={css({
        position: 'absolute',
        zIndex: 34,
        borderRadius: '50%',
        transformOrigin: '72% 66%',
        animation: 'wheelOpen 180ms cubic-bezier(0.2, 1.3, 0.5, 1)',
        '@media (max-height: 335px)': { scale: '0.86', transformOrigin: '100% 100%' },
        '@media (prefers-reduced-motion: reduce)': { animation: 'none' },
      })}
      style={{
        right: 'calc(8px + env(safe-area-inset-right))',
        bottom: 'calc(8px + env(safe-area-inset-bottom))',
        width: PLATE,
        height: PLATE,
        background: 'radial-gradient(circle, rgba(74,46,28,0.9) 0 24%, rgba(52,32,19,0.86) 60%, rgba(66,41,25,0.92))',
        border: '3px solid #C9954F',
        boxShadow: '0 10px 26px rgba(20,10,4,0.5), inset 0 0 0 2px rgba(20,10,4,0.5)',
      }}
    >
      {EMOTES.map((e, i) => {
        const a = (i / EMOTES.length) * Math.PI * 2
        return (
          <button
            key={e.id}
            type="button"
            aria-label={e.label}
            title={e.label}
            aria-pressed={e.id === 'Run' ? running : undefined}
            onClick={() => {
              onPick(e.id)
              setOpen(false)
            }}
            className={css({
              position: 'absolute',
              left: '50%',
              top: '50%',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '1px',
              color: '#FFF4DC',
              cursor: 'pointer',
              touchAction: 'manipulation',
              _active: { filter: 'brightness(0.85)' },
              _focusVisible: { outline: '2.5px solid token(colors.spark) !important', outlineOffset: '2px !important' },
            })}
            style={{
              ...frameStyle(e.id === 'Run' && running ? 'ember' : 'wood'),
              outlineOffset: -4,
              borderRadius: '50%',
              width: SIZE,
              height: SIZE,
              margin: `${-Math.cos(a) * RING - SIZE / 2}px 0 0 ${Math.sin(a) * RING - SIZE / 2}px`,
            }}
          >
            <Icon name={e.icon} size={22} />
            <span className={css({ fontFamily: 'title', fontSize: '10.5px', lineHeight: '12px', whiteSpace: 'nowrap', textShadow: '0 1px 1px rgba(50,20,6,0.6)' })}>{e.text}</span>
          </button>
        )
      })}
      <Coin icon="close" label="동작 닫기" size={48} hot style={{ position: 'absolute', left: '50%', top: '50%', margin: '-24px 0 0 -24px' }} onClick={() => setOpen(false)} />
    </div>
  )
}
