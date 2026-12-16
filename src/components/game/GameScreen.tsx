'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useSession, useSessionHydrated } from '@/stores/session'
import { css } from 'styled-system/css'
import { DialogBox } from '@/components/ui'
import { gameStore, useGameStore } from '@/game/store'
import { useMemo } from 'react'
import { isCharId } from '@/game/characters'
import { memoryStore, useMemories } from '@/memories/local'
import { GameCanvas } from './GameCanvas'
import { Joystick } from './Joystick'
import { ActionButtons } from './ActionButtons'
import { HudBar } from './HudBar'
import { SpotWindow } from './SpotWindow'
import { RotateOverlay } from './RotateOverlay'

/** W-01 게임 화면: Phaser 캔버스 위에 React 조작 UI를 겹쳐요. */
export function GameScreen({ code }: { code: string }) {
  const hydrated = useSessionHydrated()
  const profile = useSession((s) => s.profile)
  const router = useRouter()

  // 캐릭터를 아직 안 골랐으면 입장 화면(H-03)으로
  const ready = !!profile && isCharId(profile.character) && profile.nickname.length > 0
  useEffect(() => {
    if (hydrated && !ready) router.replace(`/r/${code}/join`)
  }, [hydrated, ready, code, router])

  if (!hydrated || !profile || !ready) return null
  return <GameView code={code} profile={profile} />
}

function GameView({ code, profile }: { code: string; profile: NonNullable<ReturnType<typeof useSession.getState>['profile']> }) {
  const me = useMemo(() => ({ nickname: profile.nickname, character: profile.character }), [profile])
  const dialog = useGameStore((s) => s.dialog)
  const stageClear = useGameStore((s) => s.stageClear)
  const sealed = useMemories((s) => s.items.length)
  useEffect(() => {
    memoryStore.getState().load(code)
  }, [code])

  return (
    <div
      className={css({
        position: 'fixed',
        inset: 0,
        overflow: 'hidden',
        touchAction: 'none',
        userSelect: 'none',
        WebkitUserSelect: 'none',
        bg: 'bg.night',
      })}
      onContextMenu={(e) => e.preventDefault()}
    >
      <GameCanvas me={me} />
      <HudBar roomName={`ROOM ${code}`} sealed={sealed} />
      <Joystick />
      <ActionButtons />

      {dialog && (
        <div
          className={css({
            position: 'absolute',
            left: '50%',
            bottom: '4',
            transform: 'translateX(-50%)',
            width: 'min(520px, 52vw)',
            zIndex: 25,
          })}
        >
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
          <span
            className={css({
              textStyle: 'hero',
              color: 'accent.spark',
              animation: 'blink 1s steps(2) infinite',
            })}
          >
            STAGE CLEAR!
          </span>
          <span className={css({ textStyle: 'title' })}>출구 게이트로 모여주세요</span>
          <span className={css({ textStyle: 'caption', color: 'fg.muted' })}>화면을 누르면 계속</span>
        </button>
      )}

      <SpotWindow />
      <RotateOverlay />
    </div>
  )
}
