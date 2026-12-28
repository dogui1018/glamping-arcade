'use client'

import { css } from 'styled-system/css'
import { gameStore, useGameStore } from '@/game/store'
import { SPOTS } from '@/game/spots'
import { Coin, aroundHand, frameStyle } from '@/components/ui'

/** 창이 닫혀 있을 때 B 자리는 점프예요. 코나미 커맨드의 B 입력도 겸해요 */
const jumpOrB = () => {
  gameStore.getState().pressB()
  gameStore.getState().jump()
}

/** 오른손의 큰 손 버튼(A)과 점프 또는 닫기(B), 스팟 근처에서 뜨는 안내(SpotPrompt) */
export function ActionButtons() {
  const near = useGameStore((s) => s.nearSpot)
  const open = useGameStore((s) => s.openSpot)
  const wheel = useGameStore((s) => s.wheel) // 동작 원판이 펼쳐져 있으면 그 자리의 버튼은 비켜요
  const spot = SPOTS.find((s) => s.id === near)
  const hot = !!spot && !open
  if (open && open !== 'admin') return null // 어딘가에 다가가 있으면 그곳 버튼만 보여요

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
          bg: 'rgba(38,24,15,0.7)',
          borderRadius: '8px',
          paddingInline: '3',
          paddingBlock: '1',
          whiteSpace: 'nowrap',
          pointerEvents: 'none',
          '@media (hover: hover) and (pointer: fine)': { display: 'block' },
        })}
      >
        방향키·WASD 이동 · Shift 달리기 · Space 점프 · F 상호작용 · T 말하기 · R 동작 · Esc 닫기 · 마우스로 끌어 둘러보기
      </p>
      {hot && !wheel && (
        <div
          role="status"
          style={{ ...frameStyle('bubble'), right: `calc(${62 + 98 + 26 + 12}px + env(safe-area-inset-right))` }}
          className={css({
            position: 'absolute',
            bottom: 'calc(20px + env(safe-area-inset-bottom))',
            zIndex: 30,
            color: '#FFE9BF',
            fontFamily: 'title',
            fontSize: '14px',
            paddingInline: '14px',
            paddingBlock: '6px',
            whiteSpace: 'nowrap',
            pointerEvents: 'none',
            '@media (hover: hover) and (pointer: fine)': { bottom: 'calc(48px + env(safe-area-inset-bottom))' },
          })}
        >
          <span className={css({ display: 'none', '@media (hover: hover) and (pointer: fine)': { display: 'inline' } })}>F: </span>
          {spot.prompt}
        </div>
      )}
      {!wheel && (
        <>
          {open ? (
            <Coin icon="close" label="B 닫기" size={52} style={{ ...aroundHand(-98, 26, 52), zIndex: 30 }} onPointerDown={() => gameStore.getState().pressB()} />
          ) : (
            <Coin icon="jump" label="점프" size={52} style={{ ...aroundHand(-98, 26, 52), zIndex: 30 }} onPointerDown={jumpOrB} />
          )}
          <Coin
            icon="hand"
            label="A 상호작용"
            size={82}
            hot={hot}
            className={hot ? css({ animation: 'emberGlow 1.4s ease-in-out infinite' }) : undefined}
            style={{ ...aroundHand(0, 0, 82), zIndex: 30, borderWidth: 3 }}
            onPointerDown={() => gameStore.getState().pressA()}
          />
        </>
      )}
    </>
  )
}
