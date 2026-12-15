'use client'

import { css, cx } from 'styled-system/css'
import { gameStore, useGameStore } from '@/game/store'
import { SPOTS } from '@/game/spots'

const round = css({
  width: '64px',
  height: '64px',
  borderRadius: '50%',
  borderWidth: 'thick',
  borderStyle: 'solid',
  borderColor: 'fg.default',
  boxShadow: 'pixel',
  textStyle: 'title',
  touchAction: 'none',
  userSelect: 'none',
  cursor: 'pointer',
  _active: { transform: 'translate(4px, 4px)', boxShadow: 'none' },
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
          className={css({
            alignSelf: 'center',
            bg: 'bg.panel',
            borderWidth: 'thin',
            borderStyle: 'solid',
            borderColor: 'accent.spark',
            color: 'accent.spark',
            textStyle: 'caption',
            paddingInline: '3',
            paddingBlock: '1',
            whiteSpace: 'nowrap',
          })}
        >
          A: {spot.prompt}
        </div>
      )}
      <button type="button" aria-label="B 닫기" className={cx(round, css({ bg: 'bg.panel', color: 'fg.default', marginBottom: '0' }))} onPointerDown={() => gameStore.getState().pressB()}>
        B
      </button>
      <button
        type="button"
        aria-label="A 상호작용"
        className={cx(round, css({ marginBottom: '6' }))}
        style={{ background: hot ? 'var(--colors-accent-fire)' : 'var(--colors-bg-panel-alt)', color: hot ? 'var(--colors-bg-night)' : 'var(--colors-fg-default)' }}
        onPointerDown={() => gameStore.getState().pressA()}
      >
        A
      </button>
    </div>
  )
}
