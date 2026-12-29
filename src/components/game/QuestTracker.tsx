'use client'

import { useEffect, useRef, useState } from 'react'
import { css } from 'styled-system/css'
import { Portrait } from '@/components/party/Portrait'
import { PixelButton, frameStyle, toast } from '@/components/ui'
import { defaultLook, isPartyId, normalizeLook, type Look } from '@/characters/look'
import { gameStore, useGameStore } from '@/game/store'
import { sfx } from '@/game/sound'
import { FULL, QUESTS, SHEEP, allDone, useQuest, type QuestId } from '@/quest/quests'
import { CATCH } from '@/game/fishing'
import { dexCount, useFish } from '@/quest/fish'
import { useProgress } from '@/quest/useProgress'
import { eul } from '@/party/games'
import { useRoom } from '@/room/room'
import { useSession } from '@/stores/session'
import { Pouch, sawIntro } from './SheepHud'

/** 선물 창에 보여줄 것과, 바로 입힐 것. 다른 옷은 그대로 둬요 */
type PrizeId = QuestId | 'fish'
const WEAR: Record<PrizeId, Partial<Look>> = { photo: { neck: 'camera' }, game: { hat: 'crown' }, bless: { hat: 'ram' }, fish: { hat: 'fish' } }
const prizeOf = (id: PrizeId) => {
  if (id === 'fish') return { reward: '물고기 모자', say: '낚시 도감 아홉 칸을 모두 채웠어요. 이제 호수의 주인이에요!' }
  const q = QUESTS.find((x) => x.id === id)!
  return { reward: q.reward, say: `${SHEEP}: ${q.done}` }
}

/** 왼쪽 지도 아래의 작은 진행 표시. 누르면 복순이에게 가요. 채웠을 때 알림과 선물 창도 여기서 띄워요 */
export function QuestTracker({ code }: { code: string }) {
  const progress = useProgress(code)
  const board = useQuest((s) => s.board)
  const ready = useQuest((s) => s.code === code)
  const myId = useSession((s) => s.rooms[code]?.memberId)
  const ended = useRoom((s) => s.status?.open ?? false)
  const busy = useGameStore((s) => !!s.openSpot || s.stageClear)
  const fishAll = useFish((s) => s.code === code && dexCount(s.dex) === CATCH.length)
  const [prize, setPrize] = useState<PrizeId | null>(null)

  // 처음 들어온 친구에게는 복순이가 먼저 말을 걸어요
  useEffect(() => {
    if (ready && !ended && !sawIntro(code) && !gameStore.getState().openSpot) gameStore.getState().openSpotWindow('sheep')
  }, [ready, ended, code])

  // 이미 알려준 것은 이 휴대폰에 적어 두고 다시 알리지 않아요
  useEffect(() => {
    if (!ready || ended || busy || prize) return
    const key = `glamping-quest-told-${code}`
    let told: string[] = []
    try {
      told = JSON.parse(localStorage.getItem(key) ?? '[]') as string[]
    } catch {}
    const tell = (id: string) => {
      try {
        localStorage.setItem(key, JSON.stringify([...told, id]))
      } catch {}
    }
    if (fishAll && !told.includes('fish')) {
      tell('fish')
      sfx.win()
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setPrize('fish')
      return
    }
    for (const q of QUESTS) {
      const { n, done } = progress[q.id]
      if (done && !told.includes(q.id)) {
        tell(q.id)
        sfx.win()

        setPrize(q.id)
        return
      }
      if (!done && n >= q.half[0] && !told.includes(`${q.id}-half`)) {
        tell(`${q.id}-half`)
        toast(`${SHEEP}: ${q.half[1]}`, 'info')
        return
      }
    }
    if (allDone(progress) && !told.includes('all')) {
      tell('all')
      toast(`${SHEEP}: ${FULL}`, 'success')
      gameStore.setState((s) => ({ boomTick: s.boomTick + 1 }))
    }
  }, [progress, ready, ended, busy, prize, code, fishAll])

  // 누가 나에게 덕담을 쓰면 알려줘요. 내용은 엔딩 때 열려요
  const received = board.find((r) => r.id === myId)?.received
  const before = useRef<number>(undefined)
  useEffect(() => {
    if (received === undefined) return
    if (before.current !== undefined && received > before.current) toast('누가 나에게 덕담을 남겼어요. 엔딩 때 열려요!', 'success')
    before.current = received
  }, [received])

  if (busy) return null
  if (prize) return <Prize id={prize} onClose={() => setPrize(null)} />
  if (ended || !ready) return null
  return (
    <button
      type="button"
      aria-label={`복주머니 진행 보기: ${QUESTS.map((q) => `${q.pouch} ${progress[q.id].n}/${progress[q.id].goal}`).join(', ')}`}
      onClick={() => gameStore.getState().openSpotWindow('sheep')}
      style={{ left: 'calc(10px + env(safe-area-inset-left))' }}
      className={css({ position: 'absolute', top: '106px', zIndex: 25, width: '112px', height: '54px', cursor: 'pointer', _active: { transform: 'translateY(1px)' } })}
    >
      {/* 나침반 아래에 줄로 매단 복주머니 */}
      <svg viewBox="0 0 112 22" width="112" height="22" aria-hidden className={css({ position: 'absolute', top: 0, left: 0 })}>
        <path d="M8 1Q56 20 104 1M22 6v9M56 10v9M90 6v9" fill="none" stroke="#5A3A24" strokeWidth="3.6" strokeLinecap="round" />
        <path d="M8 1Q56 20 104 1M22 6v9M56 10v9M90 6v9" fill="none" stroke="#D3AC74" strokeWidth="2" strokeLinecap="round" />
      </svg>
      {QUESTS.map((q, i) => (
        <span
          key={q.id}
          className={css({ position: 'absolute', width: '36px', height: '36px', filter: 'drop-shadow(0 2px 3px rgba(20,10,4,0.45))' })}
          style={{ left: 4 + i * 34, top: i === 1 ? 15 : 11 }}
        >
          <Pouch color={q.color} full={progress[q.id].n / progress[q.id].goal} size={36} plain />
          <span
            className={css({
              position: 'absolute',
              insetInline: '-4px',
              top: '16px',
              textAlign: 'center',
              fontFamily: 'title',
              fontSize: '12px',
              lineHeight: '14px',
              color: '#FFF8E6',
              textShadow: '1px 1px 0 #46281A, -1px 1px 0 #46281A, 1px -1px 0 #46281A, -1px -1px 0 #46281A, 0 2px 2px #46281A',
            })}
          >
            {progress[q.id].done ? '완료' : `${progress[q.id].n}/${progress[q.id].goal}`}
          </span>
        </span>
      ))}
    </button>
  )
}

/** 주머니를 채웠을 때 선물 창 */
function Prize({ id, onClose }: { id: PrizeId; onClose: () => void }) {
  const q = prizeOf(id)
  const profile = useSession((s) => s.profile)
  const setProfile = useSession((s) => s.setProfile)
  useEffect(() => () => void import('@/three/portrait').then((p) => p.closeStudio()), [])
  const base = profile && isPartyId(profile.character) ? normalizeLook(profile.character, profile.look) : defaultLook('p1')
  const look = { ...base, ...WEAR[id], colors: { ...base.colors, ...(WEAR[id].hat && { hat: '' as const }) } }
  return (
    <div className={css({ position: 'absolute', inset: 0, zIndex: 46, display: 'grid', placeItems: 'center', bg: 'rgba(22,13,7,0.6)', padding: '12px' })}>
      <section
        role="dialog"
        aria-label={`${q.reward} 받기`}
        style={frameStyle('dialog')}
        className={css({ display: 'flex', alignItems: 'center', gap: '18px', padding: '16px 22px', color: 'cream', maxWidth: '520px' })}
      >
        <span className={css({ borderRadius: '18px', background: 'radial-gradient(circle at 50% 45%, #FFE08A, #C97A3C)', padding: '6px', flexShrink: 0 })}>
          <Portrait look={look} crop={id === 'photo' ? 'top' : 'head'} className={css({ width: '118px', height: '118px', display: 'block' })} />
        </span>
        <div className={css({ display: 'flex', flexDirection: 'column', gap: '8px' })}>
          <strong className={css({ fontFamily: 'title', fontSize: '20px', color: 'spark' })}>{eul(q.reward)} 받았어요!</strong>
          <p className={css({ fontSize: '14px', lineHeight: 1.5 })}>{q.say}</p>
          <div className={css({ display: 'flex', gap: '8px' })}>
            <PixelButton variant="secondary" onClick={onClose}>
              나중에
            </PixelButton>
            <PixelButton
              onClick={() => {
                if (profile) setProfile({ ...profile, look })
                onClose()
              }}
            >
              바로 착용하기
            </PixelButton>
          </div>
        </div>
      </section>
    </div>
  )
}
