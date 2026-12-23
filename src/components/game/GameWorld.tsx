'use client'

import { useEffect, useRef, useState } from 'react'
import { css } from 'styled-system/css'
import { isPartyId, normalizeLook } from '@/characters/look'
import { joinLive } from '@/room/live'
import { syncNow, useRoom } from '@/room/room'
import { useSession, type Profile } from '@/stores/session'
import type { Emote, World } from '@/three/world'

const EMOTES: [Emote, string, string][] = [
  ['Waving', '👋', '인사하기'],
  ['Cheering', '🎉', '환호하기'],
  ['Sit_Floor_Idle', '🔥', '앉기'],
]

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

  useEffect(() => {
    if (!world || !members) return
    world.setFriends(
      members.filter((m) => m.id !== myId).map((m) => ({ id: m.id, nickname: m.nickname, look: normalizeLook(isPartyId(m.character) ? m.character : 'p1', m.look) })),
    )
  }, [world, members, myId])

  // 같은 방 친구들과 움직임을 주고받아요
  const roomId = useRoom((s) => (s.code === code ? s.status?.room_id : undefined))
  useEffect(() => {
    if (!world || !roomId || !myId) return
    let asked = 0
    return joinLive(roomId, myId, {
      mine: world.mine,
      onMove: (id, m) => {
        // 방금 입장한 친구는 멤버 목록에 아직 없어요. 목록을 새로 받아요.
        if (world.friendMoved(id, m) || Date.now() - asked < 5000) return
        asked = Date.now()
        syncNow()
      },
      onLeave: world.friendLeft,
    })
  }, [world, roomId, myId])

  return (
    <>
      <div ref={box} className={css({ position: 'absolute', inset: 0 })} />
      {!world && (
        <p role="status" className={css({ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', fontFamily: 'title', fontSize: '20px', color: 'cream' })}>
          {failed ? '3D 화면을 열지 못했어요. 새로고침해 주세요.' : '캠프를 차리는 중…'}
        </p>
      )}
      <div
        className={css({ position: 'absolute', top: '56px', zIndex: 30, display: 'flex', flexDirection: 'column', gap: '6px' })}
        style={{ right: 'calc(12px + env(safe-area-inset-right))' }}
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
            className={css({
              width: '40px',
              height: '40px',
              borderRadius: '12px',
              fontSize: '19px',
              cursor: 'pointer',
              bg: 'rgba(28,24,58,0.8)',
              border: '1px solid rgba(255,255,255,0.3)',
              _active: { transform: 'scale(0.92)' },
            })}
          >
            {icon}
          </button>
        ))}
      </div>
    </>
  )
}
