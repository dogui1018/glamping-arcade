'use client'

import { createStore } from 'zustand/vanilla'
import { useStore } from 'zustand'
import { toast } from '@/components/ui'
import { CATCH, type Kind } from '@/game/fishing'
import { supabase } from '@/lib/supabase'
import { useSession } from '@/stores/session'

/** 낚시 도감, 오늘의 월척, 벌칙 면제권 */
export type Top = { id: string; nickname: string; kind: Kind; cm: number }
type Dex = Partial<Record<Kind, number>>
type State = { code: string | null; top: Top | null; dex: Dex; passes: number }
export const fishStore = createStore<State>()(() => ({ code: null, top: null, dex: {}, passes: 0 }))
export const useFish = <T>(pick: (s: State) => T) => useStore(fishStore, pick)
export const dexCount = (dex: Dex) => CATCH.filter((c) => dex[c.kind] !== undefined).length
export const fishName = (kind: Kind) => CATCH.find((c) => c.kind === kind)?.name ?? ''

const mine = (code: string) => useSession.getState().rooms[code]

/** 아직 서버에 못 적은 일. 신호가 약해도 잃어버리지 않게 휴대폰에 두고 차례로 보내요 */
type Job = { do: 'catch'; kind: Kind; cm: number } | { do: 'pass' } | { do: 'use' }
const key = (code: string) => `glamping-fish-waiting-${code}`
const jobs = (code: string): Job[] => {
  try {
    return JSON.parse(localStorage.getItem(key(code)) ?? '[]') as Job[]
  } catch {
    return []
  }
}
const setJobs = (code: string, list: Job[]) => {
  try {
    localStorage.setItem(key(code), JSON.stringify(list))
  } catch {}
}
let flushing: Promise<void> | null = null
async function flush(code: string) {
  const me = mine(code)
  const db = supabase()
  if (!me || !db) return
  const who = { p_member_id: me.memberId, p_token: me.deviceToken }
  for (let list = jobs(code); list.length; list = jobs(code)) {
    const j = list[0]
    const res = await (j.do === 'catch' ? db.rpc('add_catch', { ...who, p_kind: j.kind, p_cm: j.cm }) : db.rpc(j.do === 'pass' ? 'add_pass' : 'use_pass', who))
    // 연결이 끊긴 것이면(코드 없음) 두었다가 다시 보내고, 서버가 거절한 것이면 건너뛰어요
    if (res.error && !res.error.code) throw res.error
    if (res.error) console.warn('[fish] 기록 하나를 건너뛰었어요', res.error)
    setJobs(code, jobs(code).slice(1))
  }
}

export async function refreshFish(code: string) {
  const db = supabase()
  const me = mine(code)
  if (!db || !me) return
  try {
    flushing ??= flush(code).finally(() => (flushing = null))
    await flushing
    const res = await db.rpc('fish_board', { p_code: code })
    if (res.error) throw res.error
    if (jobs(code).length) return // 그사이 또 낚았으면 다음 번에 맞춰요
    const data = res.data as { top: Top | null; members: { id: string; passes: number; dex: Dex }[] } | null
    const row = data?.members.find((m) => m.id === me.memberId)
    const old = fishStore.getState()
    const top = data?.top ?? null
    // 친구가 기록을 깼을 때만 알려요
    if (old.code === code && top && top.id !== me.memberId && (old.top?.cm ?? 0) < top.cm) toast(`${top.nickname}님이 오늘의 월척! ${fishName(top.kind)} ${top.cm}cm`, 'success')
    fishStore.setState({ code, top, dex: row?.dex ?? {}, passes: row?.passes ?? 0 })
  } catch (e) {
    console.warn('[fish] 낚시 기록을 못 불러왔어요', e)
  }
}

/** 낚은 것을 적어요. 돌려주는 값: 도감에 처음인지, 오늘 가장 큰지 */
export function recordCatch(code: string, kind: Kind, cm: number) {
  const s = fishStore.getState()
  const fresh = s.dex[kind] === undefined
  const record = cm > 0 && cm > (s.top?.cm ?? 0)
  setJobs(code, [...jobs(code), { do: 'catch', kind, cm }])
  const me = mine(code)
  fishStore.setState({
    dex: { ...s.dex, [kind]: Math.max(cm, s.dex[kind] ?? 0) },
    ...(record && me && { top: { id: me.memberId, nickname: useSession.getState().profile?.nickname ?? me.nickname, kind, cm } }),
  })
  return { fresh, record, saved: refreshFish(code) }
}
export function gainPass(code: string) {
  setJobs(code, [...jobs(code), { do: 'pass' }])
  fishStore.setState((s) => ({ passes: s.passes + 1 }))
  void refreshFish(code)
}
export function spendPass(code: string) {
  if (fishStore.getState().passes < 1) return false
  setJobs(code, [...jobs(code), { do: 'use' }])
  fishStore.setState((s) => ({ passes: s.passes - 1 }))
  void refreshFish(code)
  return true
}
