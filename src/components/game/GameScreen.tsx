'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useSession, useSessionHydrated } from '@/stores/session'
import { css } from 'styled-system/css'
import { DialogBox, PixelButton, SceneScreen } from '@/components/ui'
import { gameStore, useGameStore } from '@/game/store'
import { useMemo } from 'react'
import { isPartyId } from '@/characters/look'
import { memoryStore, useMemories } from '@/memories/local'
import { connectRoom } from '@/room/room'
import { useSealedCount } from '@/room/useSealedCount'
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
  const ready = !!profile && isPartyId(profile.character) && profile.nickname.length > 0
  useEffect(() => {
    if (hydrated && !ready) router.replace(`/r/${code}/join`)
  }, [hydrated, ready, code, router])

  if (!hydrated || !profile || !ready) return null
  return <GameView code={code} profile={profile} />
}

function GameView({ code, profile }: { code: string; profile: NonNullable<ReturnType<typeof useSession.getState>['profile']> }) {
  const me = useMemo(() => ({ nickname: profile.nickname, character: profile.character, look: profile.look }), [profile])
  const dialog = useGameStore((s) => s.dialog)
  const stageClear = useGameStore((s) => s.stageClear)
  const sealed = useSealedCount()
  const waiting = useMemories((s) => s.items.filter((m) => m.status === 'pending').length)
  useEffect(() => {
    memoryStore.getState().load(code)
  }, [code])
  useEffect(() => connectRoom(code, profile), [code, profile])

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
      <HudBar roomName={`ROOM ${code}`} sealed={sealed} waiting={waiting} />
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
        <div className={css({ position: 'absolute', inset: 0, zIndex: 50, bg: 'rgba(10,8,30,0.8)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '3' })}>
          <SceneScreen
            scene="scene_newyear"
            onBack={() => gameStore.getState().dismissStageClear()}
            text={'2027년 새해가 밝았어요! 함께 불꽃놀이를 감상해요!'}
            aside={
              <PixelButton onClick={() => gameStore.getState().dismissStageClear()} className={css({ fontSize: '15px' })}>
                추억 보러 가기
              </PixelButton>
            }
          >
            <Confetti />
          </SceneScreen>
        </div>
      )}

      <SpotWindow />
      <RotateOverlay />
    </div>
  )
}

/** 새해 화면 위로 떨어지는 색종이 (시트의 연출 요소) */
function Confetti() {
  return (
    <div aria-hidden className={css({ position: 'absolute', inset: '-20% -10% 0', pointerEvents: 'none', overflow: 'hidden' })}>
      {['fx_confetti', 'fx_confetti2', 'fx_confetti', 'fx_confetti2'].map((k, i) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={i}
          src={`/game/ui/${k}.png`}
          alt=""
          className={css({ position: 'absolute', width: '22%', animation: 'confettiFall 3.2s linear infinite' })}
          style={{ left: `${8 + i * 22}%`, animationDelay: `${i * 0.8}s` }}
        />
      ))}
    </div>
  )
}
