'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useSession, useSessionHydrated } from '@/stores/session'
import { css } from 'styled-system/css'
import { PixelButton, SceneScreen, toast, useRoomIcon } from '@/components/ui'
import { gameStore, useGameStore } from '@/game/store'
import { isPartyId } from '@/characters/look'
import { memoryStore, useMemories } from '@/memories/local'
import { connectRoom, useRoom } from '@/room/room'
import { askLater, choosePin, needsPin } from '@/room/account'
import { NewPin } from '@/components/party/PinPad'
import { useSealedCount } from '@/room/useSealedCount'
import { GameWorld } from './GameWorld'
import { Joystick } from './Joystick'
import { ActionButtons } from './ActionButtons'
import { HudBar } from './HudBar'
import { QuestTracker } from './QuestTracker'
import { PartyInvite } from './PartyHud'
import { SpotWindow } from './SpotWindow'
import { watchMovie } from './watchMovie'
import { RotateOverlay } from './RotateOverlay'

/** W-01 게임 화면: 3D 캠프 위에 React 조작 UI를 겹쳐요. */
export function GameScreen({ code }: { code: string }) {
  useRoomIcon(code)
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
  const stageClear = useGameStore((s) => s.stageClear)
  const close = useGameStore((s) => !!s.openSpot && s.openSpot !== 'admin') // 어딘가에 다가가 있으면 이동 버튼은 숨겨요
  const sealed = useSealedCount()
  const waiting = useMemories((s) => s.items.filter((m) => m.status === 'pending').length)
  useEffect(() => {
    memoryStore.getState().load(code)
  }, [code])
  useEffect(() => connectRoom(code, profile), [code, profile])
  useEffect(() => {
    // 주소 끝에 ?admin을 붙이면 관리자 창이 바로 떠요
    if (new URLSearchParams(location.search).has('admin')) gameStore.getState().openSpotWindow('admin')
  }, [])

  // 번호를 아직 안 정한 친구에게 한 번 물어봐요 (예전에 들어온 친구, 나중에 정한다고 한 친구)
  const online = useRoom((s) => s.code === code && s.link === 'online')
  const [asking, setAsking] = useState(false)
  /** false면 서버에도 번호가 없는 것이 확실해요 */
  const noPin = useSession((s) => s.rooms[code]?.pinSet)
  useEffect(() => {
    if (!online || noPin !== false || !needsPin(code)) return
    const id = setTimeout(() => setAsking(needsPin(code)), 1500)
    return () => clearTimeout(id)
  }, [online, code, noPin])
  const hasPin = useSession((s) => !!s.rooms[code]?.pinSet || !!s.pinWait[code])

  // 엔딩은 서버만 열 수 있어요. 이 휴대폰에서 처음 볼 때만 새해 축하 화면을 띄워요.
  const open = useRoom((s) => s.code === code && !!s.status?.open)
  useEffect(() => {
    if (!open) return
    const key = `glamping-ending-seen-${code}`
    let first = true
    try {
      first = !localStorage.getItem(key)
      localStorage.setItem(key, '1')
    } catch {}
    gameStore.getState().openEnding(first)
    return () => gameStore.setState({ endingOpen: false, stageClear: false })
  }, [open, code])

  const toAlbum = () => {
    gameStore.getState().dismissStageClear()
    gameStore.getState().openSpotWindow('album')
  }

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
      <GameWorld code={code} me={profile} />
      {!close && <HudBar code={code} sealed={sealed} waiting={waiting} />}
      {!close && <Joystick />}
      <ActionButtons />

      {stageClear && (
        <div
          className={css({ position: 'absolute', inset: 0, zIndex: 50, bg: 'rgba(22,13,7,0.8)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '3' })}
        >
          <SceneScreen
            scene="newyear"
            onBack={() => gameStore.getState().dismissStageClear()}
            text={'2027년 새해가 왔어요! 함께 불꽃놀이를 감상해요!'}
            aside={
              <div className={css({ display: 'flex', gap: '10px' })}>
                <PixelButton variant="secondary" onClick={toAlbum} className={css({ fontSize: '15px' })}>
                  앨범 보기
                </PixelButton>
                <PixelButton onClick={watchMovie} className={css({ fontSize: '15px' })}>
                  영화 보기
                </PixelButton>
              </div>
            }
          >
            <Confetti />
          </SceneScreen>
        </div>
      )}

      <PartyInvite />
      <QuestTracker code={code} />
      <SpotWindow code={code} />
      {asking && !hasPin && !close && !stageClear && (
        <NewPin
          onDone={(pin) => {
            choosePin(code, pin)
            setAsking(false)
            toast('내 번호를 정했어요. 다른 휴대폰에서도 이어서 할 수 있어요', 'success')
          }}
          onLater={() => {
            askLater(code)
            setAsking(false)
          }}
        />
      )}
      <RotateOverlay />
    </div>
  )
}

/** 새해 화면 위로 떨어지는 색종이 */
function Confetti() {
  return (
    <div aria-hidden className={css({ position: 'absolute', inset: 0, pointerEvents: 'none', overflow: 'hidden' })}>
      {Array.from({ length: 36 }, (_, i) => (
        <span
          key={i}
          className={css({ position: 'absolute', top: '-6%', borderRadius: '2px', animation: 'confettiFall 3.6s linear infinite' })}
          style={{
            left: `${(i * 37) % 100}%`,
            width: 7 + (i % 3) * 3,
            height: 12 + (i % 4) * 3,
            background: ['#FF8FB8', '#8AD8FF', '#FFD76A', '#B79BFF', '#9AFFC8'][i % 5],
            animationDelay: `${-((i * 53) % 36) / 10}s`,
          }}
        />
      ))}
    </div>
  )
}
