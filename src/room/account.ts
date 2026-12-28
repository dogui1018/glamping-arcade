'use client'

import { supabase } from '@/lib/supabase'
import { useSession } from '@/stores/session'
import { syncNow } from './room'

/**
 * 이어서 하기. 가입 대신 이름과 숫자 4자리로, 다른 브라우저나 휴대폰에서도 같은 사람으로 이어져요.
 * 번호는 정한 순간 서버로 보내고, 아직 입장 전이거나 끊겨 있으면 이어졌을 때 보내요 (room.ts의 syncOnce).
 */
export type Person = { id: string; nickname: string; char_id: string; look: unknown; has_pin: boolean }

export async function loadPeople(code: string): Promise<Person[]> {
  const res = await supabase()?.rpc('resume_list', { p_code: code })
  if (!res) return []
  if (res.error) throw res.error
  return (res.data ?? []) as Person[]
}

export const newToken = () => Array.from(crypto.getRandomValues(new Uint8Array(24)), (b) => b.toString(16).padStart(2, '0')).join('')

/** 돌려주는 글이 있으면 실패한 까닭이에요 */
export async function resumeAs(code: string, who: Person, pin: string): Promise<string | null> {
  const db = supabase()
  if (!db) return '서버에 연결되지 않았어요'
  const deviceToken = newToken()
  const res = await db.rpc('resume_member', { p_code: code, p_member_id: who.id, p_pin: pin, p_token: deviceToken })
  if (res.error) return '서버에 닿지 못했어요. 다시 해주세요'
  const r = res.data as { ok: boolean; reason?: string; left?: number; nickname: string; character: string; look: unknown }
  if (!r.ok)
    return r.reason === 'locked' ? '여러 번 틀려서 10분 동안 잠겼어요' : r.reason === 'wrong' ? `번호가 달라요. ${r.left}번 더 할 수 있어요` : '아직 번호를 정하지 않은 친구예요'
  const s = useSession.getState()
  s.dropPin(code)
  s.setRoom(code, { memberId: who.id, deviceToken, nickname: r.nickname, isAdmin: false, pinSet: true })
  s.setProfile({ nickname: r.nickname, character: r.character, look: r.look })
  return null
}

/** 내 번호 정하기 */
export function choosePin(code: string, pin: string) {
  useSession.getState().keepPin(code, pin)
  syncNow()
}

/** 입장이 끝난 뒤 기다리던 번호를 서버에 보내요 */
export async function flushPin(code: string) {
  const { pinWait, rooms } = useSession.getState()
  const pin = pinWait[code]
  const me = rooms[code]
  const db = supabase()
  if (!pin || !me || !db) return
  const res = await db.rpc('set_pin', { p_member_id: me.memberId, p_token: me.deviceToken, p_pin: pin })
  if (res.error) return console.warn('[account] 번호를 아직 못 보냈어요', res.error)
  const s = useSession.getState()
  if (s.pinWait[code] === pin) s.dropPin(code)
  s.setRoom(code, { ...s.rooms[code], pinSet: true })
}

/** 번호를 물어봐야 하는지. 나중에 하겠다고 하면 이번에는 다시 묻지 않아요 */
const later = new Set<string>()
export const askLater = (code: string) => void later.add(code)
export const needsPin = (code: string) => {
  const s = useSession.getState()
  return !later.has(code) && !s.rooms[code]?.pinSet && !s.pinWait[code]
}
