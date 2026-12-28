'use client'

import type { RealtimeChannel } from '@supabase/supabase-js'
import { EMOTES } from '@/game/emotes'
import { supabase } from '@/lib/supabase'

/**
 * M5 실시간 이동. 서버에 저장하지 않고 같은 방 친구에게 바로 전해요.
 * 무료 한도를 아끼려고 매 순간 보내지 않고, 방향이 바뀔 때와 걷는 동안 0.7초마다만 보내요.
 * 받는 쪽은 그 사이를 같은 방향, 같은 속도로 이어서 걷게 해요 (src/three/world.ts).
 */
export type Motion = {
  x: number
  z: number
  /** 1초에 움직이는 거리. 멈춰 있으면 0, 0 */
  vx: number
  vz: number
  /** 바라보는 방향 (라디안) */
  h: number
  /** 하고 있는 동작 (인사, 환호, 앉기) */
  e?: string
}
/** 한 번 일어나고 끝나는 일: 점프, 말풍선, 폭죽 */
export type Act = 'jump' | 'say' | 'boom' | 'quest' | 'bell' | 'fish' | 'roast' | 'lamp'
export type LiveProfile = { nickname: string; character: string; look: unknown }
type Handlers = {
  mine: () => Motion
  profile: LiveProfile
  onMove: (id: string, m: Motion) => void
  /** 친구의 이름과 모습. 서버 목록보다 먼저, 바로 와요 */
  onProfile: (id: string, p: LiveProfile) => void
  onAct: (id: string, act: Act, text: string) => void
  onLeave: (id: string) => void
  /** 미니게임 소식 (src/party/engine.ts) */
  onGame: (msg: unknown) => void
}

// 창을 닫을 때 서버 연결 도구도 바로 연결을 끊어요. 먼저 등록한 쪽이 먼저 불려서,
// 그 도구가 만들어지기 전인 여기서 미리 등록해야 "나갔어요"를 보낼 수 있어요.
let goodbye: (() => void) | null = null
if (typeof window !== 'undefined') window.addEventListener('pagehide', () => goodbye?.())

const MIN_GAP = 110
const KEEP_WALKING = 700
const KEEP_STILL = 12_000
/** 이만큼 소식이 없으면 나간 것으로 봐요 */
const LOST = 30_000

const r2 = (n: number) => Math.round(n * 100) / 100
const DOING = [...EMOTES.map((e) => e.id as string), 'Fishing_Idle', 'Roasting', 'Bell', 'Count', 'Lamp']

/** 남이 보낸 값이라 숫자가 맞는지 보고 써요 */
function parse(raw: unknown): (Motion & { id: string }) | null {
  const m = raw as Record<string, unknown>
  if (typeof m?.id !== 'string') return null
  const n = [m.x, m.z, m.vx, m.vz, m.h]
  if (!n.every((v) => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) < 100)) return null
  const [x, z, vx, vz, h] = n as number[]
  return { id: m.id, x, z, vx, vz, h, e: DOING.includes(m.e as string) ? (m.e as string) : undefined }
}

export function joinLive(roomId: string, myId: string, { mine, profile, onMove, onProfile, onAct, onLeave, onGame }: Handlers) {
  const db = supabase()
  if (!db) return { leave: () => {}, act: () => {}, game: () => {} }
  let ch: RealtimeChannel | null = null
  let ready = false
  let sent = ''
  let sentAt = 0
  let stopped = false
  let downSince = Date.now()
  const seen = new Map<string, number>()

  const post = (event: 'move' | 'hi' | 'here' | 'bye') => {
    if (!ready || !ch) return
    const m = mine()
    const body = { id: myId, x: r2(m.x), z: r2(m.z), vx: r2(m.vx), vz: r2(m.vz), h: r2(m.h), e: m.e, ...((event === 'hi' || event === 'here') && { p: profile }) }
    sent = key(m)
    sentAt = Date.now()
    void ch.send({ type: 'broadcast', event, payload: body })
  }
  // 조이스틱의 작은 떨림은 새 소식으로 치지 않아요
  const key = (m: Motion) => [Math.round(m.vx), Math.round(m.vz), m.e ?? '', m.vx || m.vz ? '' : `${r2(m.x)},${r2(m.z)},${Math.round(m.h * 3)}`].join('|')

  const hear = (raw: unknown) => {
    const m = parse(raw)
    if (!m || m.id === myId) return
    seen.set(m.id, Date.now())
    const p = (raw as { p?: Partial<LiveProfile> }).p
    if (p && typeof p.nickname === 'string' && p.nickname && typeof p.character === 'string')
      onProfile(m.id, { nickname: p.nickname.slice(0, 12), character: p.character, look: p.look })
    onMove(m.id, m)
  }
  const leave = (id: string) => {
    if (seen.delete(id)) onLeave(id)
  }

  const open = () => {
    downSince = Date.now()
    const c = db.channel(`camp-${roomId}`, { config: { broadcast: { self: false } } })
    ch = c
    c.on('broadcast', { event: 'move' }, ({ payload }) => hear(payload))
      .on('broadcast', { event: 'hi' }, ({ payload }) => {
        hear(payload)
        // 새로 온 친구에게 내 자리를 알려줘요. 여럿이 한꺼번에 답하지 않게 조금씩 어긋나게.
        setTimeout(() => !document.hidden && post('here'), 60 + Math.random() * 300)
      })
      .on('broadcast', { event: 'here' }, ({ payload }) => hear(payload))
      .on('broadcast', { event: 'act' }, ({ payload }) => {
        const a = payload as { id?: unknown; k?: unknown; v?: unknown }
        if (typeof a?.id !== 'string' || a.id === myId || !['jump', 'say', 'boom', 'quest', 'bell', 'fish', 'roast', 'lamp'].includes(a.k as string)) return
        onAct(a.id, a.k as Act, typeof a.v === 'string' ? a.v.slice(0, 40) : '')
      })
      .on('broadcast', { event: 'game' }, ({ payload }) => onGame(payload))
      .on('broadcast', { event: 'bye' }, ({ payload }) => {
        const m = parse(payload)
        if (m) leave(m.id)
      })
      .subscribe((status) => {
        if (stopped || ch !== c) return
        const was = ready
        ready = status === 'SUBSCRIBED'
        if (was && !ready) downSince = Date.now()
        if (ready && !document.hidden) post('hi')
      })
  }
  const shut = () => {
    ready = false
    const c = ch
    ch = null
    if (c) void db.removeChannel(c)
  }

  open()
  const tick = setInterval(() => {
    const now = Date.now()
    for (const [id, at] of seen) if (now - at > LOST) leave(id)
    if (document.hidden) return
    if (!ready) {
      // 스스로 다시 이어지지 않으면 8초마다 새로 이어요 (캠핑장 신호가 약할 때)
      if (now - downSince > 8000) {
        shut()
        open()
      }
      return
    }
    const m = mine()
    const moving = !!(m.vx || m.vz)
    if (key(m) !== sent || now - sentAt > (moving ? KEEP_WALKING : KEEP_STILL)) post('move')
  }, MIN_GAP)

  const onVisible = () => {
    if (document.hidden) return post('bye')
    // 화면을 껐다 켜면 연결이 끊겨 있을 수 있어요. 끊겼으면 새로 이어요.
    if (ready && ch?.state === 'joined' && db.realtime.isConnected()) return post('hi')
    shut()
    open()
  }
  const onHide = () => {
    post('bye')
    ready = false
  }
  document.addEventListener('visibilitychange', onVisible)
  goodbye = onHide
  window.addEventListener('online', onVisible)

  const act = (k: Act, v = '') => {
    if (ready && ch) void ch.send({ type: 'broadcast', event: 'act', payload: { id: myId, k, v } })
  }
  const leaveAll = () => {
    post('bye')
    stopped = true
    clearInterval(tick)
    document.removeEventListener('visibilitychange', onVisible)
    if (goodbye === onHide) goodbye = null
    window.removeEventListener('online', onVisible)
    shut()
  }
  const game = (msg: object) => {
    if (ready && ch) void ch.send({ type: 'broadcast', event: 'game', payload: msg })
  }
  return { leave: leaveAll, act, game }
}
