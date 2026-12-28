import { create } from 'zustand'

/**
 * 벌칙 룰렛에 들어갈 벌칙. 누구나 더하고 뺄 수 있어요.
 * 게임 중에는 방장의 휴대폰이 목록을 맡아 모두에게 알려주고(engine.ts), 받은 휴대폰마다 방별로 적어 둬요.
 * 그래서 다음에 다른 친구가 게임을 열어도 마지막 목록이 그대로 이어져요
 */
export const PASS = '이번엔 통과!'
/** 술을 안 마시는 친구도 할 수 있게 섞었어요 */
const BASIC = ['한 잔 마시기', '노래 한 소절', '10초 댄스', '설거지 당번', '물 한 잔 원샷', '성대모사', '벌칙 지목권']
export const PENALTY_LEN = 14
/** 통과를 빼고 넣을 수 있는 만큼. 더 많으면 룰렛 글자가 안 보여요 */
export const PENALTY_MAX = 11

/** 남이 보낸 값일 수도 있어서 정리해서 써요. 통과는 늘 맨 끝이에요 (면제권을 쓰면 여기에 멈춰요) */
export function tidyPenalties(raw: unknown): string[] {
  const list = (Array.isArray(raw) ? raw : BASIC).filter((x): x is string => typeof x === 'string').map((x) => x.replace(/\s+/g, ' ').trim().slice(0, PENALTY_LEN))
  const own = [...new Set(list)].filter((x) => x && x !== PASS).slice(0, PENALTY_MAX)
  return [...(own.length ? own : BASIC), PASS]
}
export type PenaltyEdit = { add?: string; cut?: string; reset?: true }
export const editPenalties = (list: string[], { add, cut, reset }: PenaltyEdit) => {
  if (reset) return tidyPenalties(BASIC)
  const own = list.filter((x) => x !== PASS && x !== cut)
  return tidyPenalties(add ? [...own, add] : own)
}

let room = ''
export const usePenalties = create<{ list: string[] }>()(() => ({ list: tidyPenalties(null) }))
const key = () => `glamping-penalties-${room}`
export function openPenalties(code: string) {
  room = code
  let saved: unknown = null
  try {
    saved = JSON.parse(localStorage.getItem(key()) ?? 'null')
  } catch {}
  usePenalties.setState({ list: tidyPenalties(saved) })
}
export function savePenalties(list: string[]) {
  if (list.join('|') === usePenalties.getState().list.join('|')) return
  usePenalties.setState({ list })
  try {
    localStorage.setItem(key(), JSON.stringify(list))
  } catch {}
}
