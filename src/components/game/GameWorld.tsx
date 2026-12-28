'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { css } from 'styled-system/css'
import { PARTY_IDS, defaultLook, isPartyId, normalizeLook, type Look } from '@/characters/look'
import { gameStore, useGameStore } from '@/game/store'
import { fishing } from '@/game/fishing'
import { scene3d } from '@/game/scene3d'
import { LAMP_NEW, packFish, packLamp, packRoast } from '@/game/together'
import { setSpeaker, shout } from '@/game/shout'
import { holdSound, muteSound, nearFire, setVolume, sfx, startSound, stopSound } from '@/game/sound'
import { joinLive, type LiveProfile } from '@/room/live'
import { syncNow, useRoom } from '@/room/room'
import { useSession, type Profile } from '@/stores/session'
import type { Emote, World } from '@/three/world'
import type { PartyStage } from '@/three/partyStage'
import { hear, inGame, leaveGame, party, setMe, setWire, useParty } from '@/party/engine'
import { toast } from '@/components/ui'
import { QUESTS, countGame, finishers, isGolden, refreshQuests, useQuest } from '@/quest/quests'
import { refreshFish, useFish } from '@/quest/fish'
import { refreshWishes, useWishes } from '@/quest/wishes'
import { useProgress } from '@/quest/useProgress'
import { MiniMap } from './MiniMap'

const EMOTES: [Emote, string, string][] = [
  ['Waving', '👋', '인사하기'],
  ['Cheering', '🎉', '환호하기'],
  ['Sit_Floor_Idle', '🔥', '앉기'],
  ['Sparkler', '🎇', '손폭죽 들기'],
]

const round = css({
  width: '40px',
  height: '38px',
  borderRadius: '12px',
  fontSize: '18px',
  cursor: 'pointer',
  bg: 'rgba(28,24,58,0.8)',
  border: '1px solid rgba(255,255,255,0.3)',
  _active: { transform: 'scale(0.92)' },
})

/** 한마디 적기: 내 머리 위 말풍선으로 6초 동안 보여요 */
function ChatBox({ onClose }: { onClose: () => void }) {
  const [text, setText] = useState('')
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        shout(text)
        onClose()
      }}
      className={css({ position: 'absolute', left: '50%', top: '54px', transform: 'translateX(-50%)', zIndex: 38, display: 'flex', gap: '8px', width: 'min(440px, 60vw)' })}
    >
      <input
        autoFocus
        aria-label="친구들에게 한마디"
        placeholder="친구들에게 한마디"
        maxLength={40}
        enterKeyHint="send"
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => e.key === 'Escape' && onClose()}
        onBlur={() => !text && onClose()}
        className={css({
          flex: 1,
          minWidth: 0,
          height: '42px',
          borderRadius: '14px',
          paddingInline: '14px',
          fontSize: '16px',
          bg: '#fffdf5',
          color: '#2a2140',
          outline: 'none',
          userSelect: 'text',
        })}
      />
      <button type="submit" className={css({ height: '42px', paddingInline: '16px', borderRadius: '14px', bg: '#FFB86B', color: '#3A2208', fontWeight: 700, cursor: 'pointer' })}>
        보내기
      </button>
    </form>
  )
}

/** 3D 캠프를 붙이고 떼는 래퍼. three.js는 이 화면에서만 불러와요. */
export function GameWorld({ code, me }: { code: string; me: Profile }) {
  const box = useRef<HTMLDivElement>(null)
  const [world, setWorld] = useState<World | null>(null)
  const [failed, setFailed] = useState(false)
  const members = useRoom((s) => s.status?.members)
  const myId = useSession((s) => s.rooms[code]?.memberId)

  useEffect(() => {
    let live = true
    let made: World | undefined
    Promise.all([import('@/three/world'), import('@/three/portrait')])
      .then(([w, p]) => {
        p.closeStudio()
        const id = isPartyId(me.character) ? me.character : 'p1'
        return live ? w.createWorld(box.current!, me.nickname, normalizeLook(id, me.look)) : undefined
      })
      .then((w) => {
        if (!w) return
        if (!live) return w.dispose()
        made = w
        setWorld(w)
      })
      .catch((e) => {
        console.error(e)
        if (live) setFailed(true)
      })
    return () => {
      live = false
      made?.dispose()
      setWorld(null)
    }
  }, [me])

  // 친구가 직접 알려준 이름과 모습이 서버 목록보다 새 것이라 먼저 써요. 그래서 바꾼 이름이 바로 보여요.
  const [told, setTold] = useState<Record<string, LiveProfile>>({})
  const friends = useMemo(() => {
    if (!members) return null
    const known = members.filter((m) => m.id !== myId)
    const extra = Object.keys(told).filter((id) => id !== myId && !members.some((m) => m.id === id))
    return [...known.map((m) => ({ ...m, ...told[m.id], id: m.id })), ...extra.map((id) => ({ ...told[id], id }))].map((m) => ({
      id: m.id,
      nickname: m.nickname,
      look: normalizeLook(isPartyId(m.character) ? m.character : 'p1', m.look),
    }))
  }, [members, told, myId])
  useEffect(() => {
    if (world && friends) world.setFriends(friends, myId ?? '')
  }, [world, friends, myId])

  // 같은 방 친구들과 움직임을 주고받아요
  const roomId = useRoom((s) => (s.code === code ? s.status?.room_id : undefined))
  useEffect(() => {
    if (!world || !roomId || !myId) return
    let asked = 0
    const live = joinLive(roomId, myId, {
      mine: world.mine,
      profile: { nickname: me.nickname, character: me.character, look: me.look ?? {} },
      onProfile: (id, p) => setTold((all) => (JSON.stringify(all[id]) === JSON.stringify(p) ? all : { ...all, [id]: p })),
      onAct: (id, act, text) => {
        if (act === 'jump') world.jump(id)
        if (act === 'say' && text) {
          world.say(text, id)
          sfx.pop()
        }
        if (act === 'boom') {
          world.boom()
          sfx.boom()
        }
        if (act === 'bell') {
          world.ring()
          sfx.bell(0.7)
        }
        if (act === 'fish' || act === 'roast' || act === 'lamp') world.friendDoing(id, act, text)
        if (act === 'quest') {
          void refreshQuests(code)
          void refreshFish(code)
          void refreshWishes(code)
        }
      },
      onMove: (id, m) => {
        // 방금 입장한 친구는 멤버 목록에 아직 없어요. 목록을 새로 받아요.
        if (world.friendMoved(id, m) || Date.now() - asked < 5000) return
        asked = Date.now()
        syncNow()
      },
      onLeave: world.friendLeft,
      onGame: hear,
    })
    wire.current = live.act
    setWire(live.game)
    return () => {
      wire.current = undefined
      setWire(null)
      live.leave()
    }
  }, [world, roomId, myId, me, code])

  // 점프, 말풍선, 폭죽: 내 화면에 바로 보이고 친구들에게도 보내요
  const wire = useRef<ReturnType<typeof joinLive>['act']>(undefined)
  useEffect(() => {
    if (!world) return
    setSpeaker((text) => {
      if (!text) return
      world.say(text)
      sfx.pop()
      wire.current?.('say', text)
    })
    let boomAt = 0
    const off = gameStore.subscribe((s, old) => {
      if (s.actionTick !== old.actionTick) {
        world.jump()
        sfx.jump()
        wire.current?.('jump')
      }
      if (s.boomTick !== old.boomTick && Date.now() - boomAt > 700) {
        boomAt = Date.now()
        world.boom()
        sfx.boom()
        wire.current?.('boom')
      }
      if (s.bellTick !== old.bellTick) {
        world.ring()
        sfx.bell()
        wire.current?.('bell')
      }
      if (s.lampTick !== old.lampTick) {
        const { color, text } = scene3d.getState().lamp
        const lamp = { color, text: text.trim() || '2027' }
        world.flyLamp(lamp)
        scene3d.setState({ holding: false })
        sfx.lamp()
        wire.current?.('lamp', packLamp(lamp))
      }
      if (s.sparkTick !== old.sparkTick) world.emote('Sparkler')
      if (s.questTick !== old.questTick) wire.current?.('quest')
      if (s.openSpot && s.openSpot !== old.openSpot) sfx.open()
    })
    // 낚시와 마시멜로의 지금 상황을 옆 친구에게도 보여줘요
    const offFish = fishing.subscribe((s, old) => {
      if (gameStore.getState().openSpot === 'fish' && (s.step !== old.step || s.loot !== old.loot)) wire.current?.('fish', packFish(s))
    })
    const offRoast = scene3d.subscribe((s, old) => {
      if (gameStore.getState().openSpot === 'fire' && s.roast !== old.roast) wire.current?.('roast', packRoast({ state: s.roast, heat: s.heat, speed: s.speed }))
    })
    const offLamp = scene3d.subscribe((s, old) => {
      if (gameStore.getState().openSpot === 'gate' && s.holding && !old.holding) wire.current?.('lamp', LAMP_NEW)
    })
    return () => {
      setSpeaker(null)
      off()
      offLamp()
      offFish()
      offRoast()
    }
  }, [world])

  // 레트로 TV: 게임에 들어가 있으면 캠프 대신 무대를 그려요
  useEffect(() => {
    setMe(myId ? { id: myId, name: me.nickname } : null)
    return () => {
      leaveGame()
      setMe(null)
    }
  }, [myId, me])
  const playing = useParty(inGame)
  const notice = useParty((s) => s.notice)
  useEffect(() => {
    if (!notice) return
    toast(notice, 'info')
    party.setState({ notice: '' })
  }, [notice])
  const looks = useRef<(id: string) => Look>(() => defaultLook('p1'))
  useEffect(() => {
    looks.current = (id) => {
      if (id === myId) return normalizeLook(isPartyId(me.character) ? me.character : 'p1', me.look)
      const bot = /^bot(\d)$/.exec(id)
      return friends?.find((f) => f.id === id)?.look ?? defaultLook(PARTY_IDS[(Number(bot?.[1] ?? 0) + 1) % 4])
    }
  }, [friends, myId, me])
  useEffect(() => {
    if (!world || !playing) return
    let stage: PartyStage | undefined
    let live = true
    let off = () => {}
    void import('@/three/partyStage').then((m) => {
      if (!live) return
      stage = new m.PartyStage((id) => looks.current(id))
      world.setStage(stage)
      const el = box.current!
      // 밀어서 둘러볼 때는 누른 것으로 치지 않아요
      let from = { x: 0, y: 0 }
      const press = (e: PointerEvent) => (from = { x: e.clientX, y: e.clientY })
      const tap = (e: PointerEvent) => {
        if (Math.hypot(e.clientX - from.x, e.clientY - from.y) > 14) return
        const r = el.getBoundingClientRect()
        stage?.tap(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2)
      }
      el.addEventListener('pointerdown', press)
      el.addEventListener('pointerup', tap)
      off = () => {
        el.removeEventListener('pointerdown', press)
        el.removeEventListener('pointerup', tap)
      }
    })
    return () => {
      live = false
      off()
      world.setStage(null)
      stage?.dispose()
    }
  }, [world, playing])

  // 친구가 한 명 이상 있는 판이 끝나면 웃음 주머니에 담아요 (로봇하고만 한 판은 빼요)
  useEffect(
    () =>
      party.subscribe((s, old) => {
        if (s.state?.phase !== 'over' || (old.state?.gid === s.state.gid && old.state.phase === 'over')) return
        if (!inGame(s) || s.state.players.filter((p) => !p.bot).length < 2) return
        countGame(code)
        gameStore.setState((g) => ({ questTick: g.questTick + 1 }))
      }),
    [code],
  )

  // 퀘스트 진행을 3D에: 동상 앞 복주머니, 금색 이름표, 황금 양
  const progress = useProgress(code)
  const board = useQuest((s) => s.board)
  useEffect(() => {
    world?.setQuests({ pouches: QUESTS.map((q) => progress[q.id].n / progress[q.id].goal), stars: finishers(board), me: myId, golden: isGolden(board) })
  }, [world, progress, board, myId])

  const top = useFish((s) => s.top)
  useEffect(() => world?.setTrophy(top), [world, top])

  const wishes = useWishes((s) => s.list)
  useEffect(() => world?.setWishes(wishes), [world, wishes])

  // 소리: 첫 터치나 키 입력 때 켜져요
  const soundOn = useSession((s) => s.soundOn)
  const close = useGameStore((s) => !!s.openSpot && s.openSpot !== 'admin') // 어딘가에 다가가 있으면 이동 버튼은 숨겨요
  const watching = useGameStore((s) => s.openSpot === 'movie')
  const volume = useSession((s) => s.volume)
  useEffect(() => muteSound(!soundOn), [soundOn])
  useEffect(() => setVolume(volume), [volume])
  useEffect(() => {
    const hold = () => holdSound(watching || document.hidden)
    hold()
    document.addEventListener('visibilitychange', hold)
    return () => document.removeEventListener('visibilitychange', hold)
  }, [watching])
  useEffect(() => {
    window.addEventListener('pointerdown', startSound)
    window.addEventListener('keydown', startSound)
    return () => {
      window.removeEventListener('pointerdown', startSound)
      window.removeEventListener('keydown', startSound)
      stopSound()
    }
  }, [])
  useEffect(() => {
    if (!world) return
    const id = setInterval(() => nearFire(Math.hypot(...world.map().me)), 400)
    return () => clearInterval(id)
  }, [world])

  // 카메라를 돌릴 수 있다는 걸 처음 한 번만 알려줘요
  const free = useGameStore((s) => !s.openSpot && !s.stageClear)
  useEffect(() => {
    if (!world || !free) return
    const id = setTimeout(() => {
      try {
        if (localStorage.getItem('glamping-look-hint')) return
        localStorage.setItem('glamping-look-hint', '1')
      } catch {
        return
      }
      toast('화면 오른쪽을 밀면 둘러볼 수 있어요. 톡톡 두 번 누르면 돌아와요', 'info')
    }, 6000)
    return () => clearTimeout(id)
  }, [world, free])

  const [chat, setChat] = useState(false)
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.code !== 'KeyT' || /INPUT|TEXTAREA/.test((e.target as HTMLElement)?.tagName ?? '') || gameStore.getState().openSpot) return
      e.preventDefault()
      setChat(true)
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [])

  return (
    <>
      <div ref={box} className={css({ position: 'absolute', inset: 0 })} />
      {!world && (
        <p role="status" className={css({ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', fontFamily: 'title', fontSize: '20px', color: 'cream' })}>
          {failed ? '3D 화면을 열지 못했어요. 새로고침해 주세요.' : '캠프를 차리는 중…'}
        </p>
      )}
      {world && !close && <MiniMap world={world} />}
      {chat && <ChatBox onClose={() => setChat(false)} />}
      <div
        className={css({ position: 'absolute', top: '56px', zIndex: 30, display: 'flex', flexDirection: 'column', gap: '4px' })}
        style={{ right: 'calc(12px + env(safe-area-inset-right))', display: close ? 'none' : undefined }}
      >
        {EMOTES.map(([id, icon, label]) => (
          <button
            key={id}
            type="button"
            aria-label={label}
            title={label}
            onClick={(e) => {
              world?.emote(id)
              e.currentTarget.blur()
            }}
            className={round}
          >
            {icon}
          </button>
        ))}
        <button type="button" aria-label="말하기" title="말하기 (T)" onClick={() => setChat(true)} className={round}>
          💬
        </button>
      </div>
    </>
  )
}
