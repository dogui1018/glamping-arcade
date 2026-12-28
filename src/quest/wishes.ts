'use client'

import { createStore } from 'zustand/vanilla'
import { useStore } from 'zustand'
import { supabase } from '@/lib/supabase'
import { useSession } from '@/stores/session'

/** 제야의 종 옆에 거는 새해 소원. 한 사람에 하나, 쓰면 바로 모두에게 보여요 */
export type Wish = { id: string; nickname: string; body: string }
export const wishStore = createStore<{ code: string | null; list: Wish[] }>()(() => ({ code: null, list: [] }))
export const useWishes = <T>(pick: (s: { code: string | null; list: Wish[] }) => T) => useStore(wishStore, pick)
export const WISH_MAX = 40

export async function refreshWishes(code: string) {
  const db = supabase()
  if (!db) return
  const res = await db.rpc('list_wishes', { p_code: code })
  if (res.error) return console.warn('[wish] 소원을 못 불러왔어요', res.error)
  wishStore.setState({ code, list: (res.data ?? []) as Wish[] })
}
export async function writeWish(code: string, body: string) {
  const db = supabase()
  const me = useSession.getState().rooms[code]
  if (!db || !me) throw new Error('서버에 연결되지 않았어요')
  const res = await db.rpc('write_wish', { p_member_id: me.memberId, p_token: me.deviceToken, p_body: body.trim().slice(0, WISH_MAX) })
  if (res.error) throw res.error
  await refreshWishes(code)
}
