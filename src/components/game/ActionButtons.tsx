'use client'

import { css, cx } from 'styled-system/css'
import { gameStore, useGameStore } from '@/game/store'
import { SPOTS } from '@/game/spots'
import { frameStyle } from '@/components/ui'

const round = css({
  width: '60px',
  height: '56px',
  fontFamily: 'title',
  fontSize: '22px',
  color: 'cream',
  textShadow: '0 2px 0 #14122B',
  touchAction: 'none',
  userSelect: 'none',
  cursor: 'pointer',
  _active: { transform: 'translateY(3px)', filter: 'brightness(0.9)' },
})

/** 오른손 A(상호작용)·B(닫기) 버튼과, 스팟 근처에서 뜨는 안내(SpotPrompt) */
export function ActionButtons() {
  const near = useGameStore((s) => s.nearSpot)
  const open = useGameStore((s) => s.openSpot)
  const spot = SPOTS.find((s) => s.id === near)
  const hot = !!spot && !open

  return (
    <div
      className={css({ position: 'absolute', bottom: '4', zIndex: 30, display: 'flex', alignItems: 'end', gap: '3' })}
      style={{ right: 'calc(16px + env(safe-area-inset-right))' }}
    >
      {hot && (
        <div
          role="status"
          style={frameStyle('bubble', 0.45)}
          className={css({
            alignSelf: 'center',
            color: 'spark',
            fontFamily: 'title',
            fontSize: '14px',
            paddingInline: '2',
            whiteSpace: 'nowrap',
          })}
        >
          A: {spot.prompt}
        </div>
      )}
      <button type="button" aria-label="B 닫기" className={round} style={frameStyle('purple', 0.6)} onPointerDown={() => gameStore.getState().pressB()}>
        B
      </button>
      <button
        type="button"
        aria-label="A 상호작용"
        className={cx(round, css({ marginBottom: '6' }))}
        style={frameStyle(hot ? 'gold' : 'purple', 0.6)}
        onPointerDown={() => gameStore.getState().pressA()}
      >
        A
      </button>
    </div>
  )
}
