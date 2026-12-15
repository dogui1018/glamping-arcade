'use client'

import { useMemo } from 'react'
import { css } from 'styled-system/css'
import { DialogBox } from '@/components/ui'
import { gameStore, useGameStore } from '@/game/store'
import { GameCanvas } from './GameCanvas'
import { Joystick } from './Joystick'
import { ActionButtons } from './ActionButtons'
import { HudBar } from './HudBar'
import { SpotWindow } from './SpotWindow'
import { RotateOverlay } from './RotateOverlay'

/** W-01 게임 화면: Phaser 캔버스 위에 React 조작 UI를 겹쳐요. */
export function GameScreen({ code, charIndex, nickname }: { code: string; charIndex: number; nickname: string }) {
  const player = useMemo(() => ({ charIndex, nickname }), [charIndex, nickname])
  const dialog = useGameStore((s) => s.dialog)
  const stageClear = useGameStore((s) => s.stageClear)

  return (
    <div
      className={css({ position: 'fixed', inset: 0, overflow: 'hidden', touchAction: 'none', userSelect: 'none', WebkitUserSelect: 'none', bg: 'bg.night' })}
      onContextMenu={(e) => e.preventDefault()}
    >
      <GameCanvas player={player} />
      <HudBar roomName={`ROOM ${code}`} sealed={0} />
      <Joystick />
      <ActionButtons />

      {dialog && (
        <div className={css({ position: 'absolute', left: '50%', bottom: '4', transform: 'translateX(-50%)', width: 'min(520px, 52vw)', zIndex: 25 })}>
          <DialogBox speaker={dialog.speaker} text={dialog.text} />
        </div>
      )}

      {stageClear && (
        <button
          type="button"
          onClick={() => gameStore.getState().dismissStageClear()}
          className={css({
            position: 'absolute',
            inset: 0,
            zIndex: 50,
            bg: 'rgba(20,18,43,0.85)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '4',
            cursor: 'pointer',
          })}
        >
          <span className={css({ textStyle: 'hero', color: 'accent.spark', animation: 'blink 1s steps(2) infinite' })}>STAGE CLEAR!</span>
          <span className={css({ textStyle: 'title' })}>출구 게이트로 모여주세요</span>
          <span className={css({ textStyle: 'caption', color: 'fg.muted' })}>화면을 누르면 계속</span>
        </button>
      )}

      <SpotWindow />
      <RotateOverlay />
    </div>
  )
}
