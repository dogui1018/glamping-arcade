'use client'

import { createStore } from 'zustand/vanilla'
import { useStore } from 'zustand'
import { supabase } from '@/lib/supabase'
import { useSession, type Profile } from '@/stores/session'
import { markUploaded, memoryStore } from '@/memories/local'
import { refreshFish } from '@/quest/fish'
import { refreshWishes } from '@/quest/wishes'
import { refreshQuests } from '@/quest/quests'

/**
 * M2 방 연결. 서버에 입장하고, 방 상태를 가져오고, 기기에 있는 추억을 올려요.
 * 인터넷이 끊기면 'offline'이 되고, 다시 연결되거나 30초마다 이어서 시도해요.
 */
export type RoomMember = { id: string; nickname: string; character: string; look: unknown }
type RoomStatus = { room_id: string; ending_at: string; server_now: string; open: boolean; has_admin: boolean; memory_count: number; members: RoomMember[] }

type State = {
  code: string | null
  /** local: 서버 설정이 없음 */
  link: 'connecting' | 'online' | 'offline' | 'local'
  status: RoomStatus | null
}

export const roomStore = createStore<State>()(() => ({ code: null, link: 'connecting', status: null }))

export function useRoom<T>(selector: (s: State) => T) {
  return useStore(roomStore, selector)
}

/** 이 기기의 멤버 번호와 토큰. 서버에 보내기 전에 먼저 저장해서, 다시 시도해도 같은 사람으로 남아요. */
function identity(code: string, nickname: string) {
  const { rooms, setRoom } = useSession.getState()
  const saved = rooms[code]
  if (saved) return saved
  const bytes = crypto.getRandomValues(new Uint8Array(24))
  const deviceToken = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
  const mine = { memberId: crypto.randomUUID(), deviceToken, nickname, isAdmin: false }
  setRoom(code, mine)
  return mine
}

async function syncOnce(code: string, profile: Profile) {
  const db = supabase()
  if (!db) return roomStore.setState({ link: 'local' })
  const me = identity(code, profile.nickname)

  const join = await db.rpc('join_room', {
    p_code: code,
    p_nickname: profile.nickname,
    p_character: profile.character,
    p_look: profile.look ?? {},
    p_member_id: me.memberId,
    p_token: me.deviceToken,
  })
  if (join.error) throw join.error
  const roomId = (join.data as { room_id: string }).room_id

  const refresh = async () => {
    const res = await db.rpc('room_status', { p_code: code })
    if (res.error) throw res.error
    const status = res.data as RoomStatus
    if (roomStore.getState().code === code) {
      roomStore.setState({ status, link: 'online' })
      armEnding(status)
      void refreshQuests(code)
      void refreshFish(code)
      void refreshWishes(code)
    }
    return status
  }

  const status = await refresh()
  if (status.open) return // 엔딩이 열린 뒤에는 서버가 새 추억을 받지 않아요

  await memoryStore.getState().load(code)
  const pending = memoryStore.getState().items.filter((m) => m.room === code && m.status === 'pending')
  let failure: unknown = null
  for (const m of pending) {
    try {
      const path = `${roomId}/${me.memberId}/${m.id}.jpg`
      const up = await db.storage.from('memories').upload(path, m.photo, { contentType: 'image/jpeg' })
      // 지난번에 사진만 올라가고 끊겼으면 이미 있다고 나와요. 그대로 기록만 이어가요.
      if (up.error && !isDuplicate(up.error)) throw up.error
      const add = await db.rpc('add_memory', {
        p_member_id: me.memberId,
        p_token: me.deviceToken,
        p_client_id: m.id,
        p_photo_path: path,
        p_caption: m.caption,
        p_taken_at: new Date(m.createdAt).toISOString(),
      })
      if (add.error) throw add.error
      await markUploaded(m.id)
    } catch (e) {
      failure = e // 한 장이 실패해도 나머지는 계속 올려요
    }
  }
  if (pending.length) await refresh()
  if (failure) throw failure
}

function isDuplicate(e: { message: string }) {
  const code = (e as { statusCode?: string | number }).statusCode
  return String(code) === '409' || /already exists|duplicate/i.test(e.message)
}

let running: Promise<void> | null = null
let again = false

/** 한 번에 하나씩만 돌려요. 도는 중에 또 부르면 끝난 뒤 한 번 더 돌아요. */
function sync(code: string, profile: Profile) {
  if (running) {
    again = true
    return
  }
  running = syncOnce(code, profile)
    .catch((e) => {
      console.warn('[room] 동기화 실패, 나중에 다시 시도해요', e)
      roomStore.setState({ link: 'offline' })
    })
    .finally(() => {
      running = null
      if (again) {
        again = false
        kick?.()
      }
    })
}

let kick: (() => void) | null = null

/** 엔딩 시각(서버 시계 기준)이 되는 순간 바로 다시 물어봐서, 모두의 화면이 거의 같이 열려요. */
let alarm: ReturnType<typeof setTimeout> | undefined
function armEnding(s: RoomStatus) {
  clearTimeout(alarm)
  const wait = Date.parse(s.ending_at) - Date.parse(s.server_now)
  // setTimeout은 약 24일까지만 셀 수 있어요
  if (!s.open && wait < 20 * 86_400_000) alarm = setTimeout(() => kick?.(), Math.max(wait, 0) + 500)
}

/** 새 추억을 저장한 뒤 바로 올리고 싶을 때 불러요. */
export function syncNow() {
  kick?.()
}

/** 방에 연결해요. 돌려주는 함수를 부르면 멈춰요. */
export function connectRoom(code: string, profile: Profile) {
  roomStore.setState((s) => (s.code === code ? s : { code, link: 'connecting', status: null }))
  const run = () => sync(code, profile)
  const onVisible = () => document.visibilityState === 'visible' && run()
  kick = run
  run()
  const timer = setInterval(onVisible, 30_000)
  window.addEventListener('online', run)
  document.addEventListener('visibilitychange', onVisible)
  return () => {
    if (kick === run) kick = null
    clearInterval(timer)
    clearTimeout(alarm)
    window.removeEventListener('online', run)
    document.removeEventListener('visibilitychange', onVisible)
  }
}
