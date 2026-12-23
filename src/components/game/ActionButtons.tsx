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
  textShadow: '0 1px 2px rgba(40,20,60,0.6)',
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
    <>
      {/* 컴퓨터에서는 키보드 안내를 보여줘요 */}
      <p
        className={css({
          display: 'none',
          position: 'absolute',
          bottom: '3',
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 20,
          textStyle: 'caption',
          color: 'cream',
          bg: 'rgba(20,18,43,0.7)',
          borderRadius: '8px',
          paddingInline: '3',
          paddingBlock: '1',
          whiteSpace: 'nowrap',
          pointerEvents: 'none',
          '@media (hover: hover) and (pointer: fine)': { display: 'block' },
        })}
      >
        방향키·WASD 이동 · Space 상호작용 · Esc 닫기
      </p>
      <div
        className={css({ position: 'absolute', bottom: '4', zIndex: 30, display: 'flex', alignItems: 'end', gap: '3' })}
        style={{ right: 'calc(16px + env(safe-area-inset-right))' }}
      >
        {hot && (
          <div
            role="status"
            style={frameStyle('bubble')}
            className={css({
              alignSelf: 'center',
              color: 'spark',
              fontFamily: 'title',
              fontSize: '14px',
              paddingInline: '4',
              paddingBlock: '6px',
              whiteSpace: 'nowrap',
            })}
          >
            <span className={css({ '@media (hover: hover) and (pointer: fine)': { display: 'none' } })}>A</span>
            <span className={css({ display: 'none', '@media (hover: hover) and (pointer: fine)': { display: 'inline' } })}>Space</span>: {spot.prompt}
          </div>
        )}
        <button type="button" aria-label="B 닫기" className={round} style={frameStyle('purple')} onPointerDown={() => gameStore.getState().pressB()}>
          B
        </button>
        <button
          type="button"
          aria-label="A 상호작용"
          className={cx(round, css({ marginBottom: '6' }))}
          style={frameStyle(hot ? 'gold' : 'purple')}
          onPointerDown={() => gameStore.getState().pressA()}
        >
          A
        </button>
      </div>
    </>
  )
}
