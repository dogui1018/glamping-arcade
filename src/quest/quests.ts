'use client'

import { createStore } from 'zustand/vanilla'
import { useStore } from 'zustand'
import { supabase } from '@/lib/supabase'
import { useSession } from '@/stores/session'

/** 퀘스트를 주는 붉은 양의 이름. 여기만 고치면 어디서나 바뀌어요 */
export const SHEEP = '복순이'

export type QuestId = 'photo' | 'game' | 'bless'
type Row = { id: string; photos: number; games: number; blessings: number; received: number }
export const QUESTS: {
  id: QuestId
  pouch: string
  todo: string
  unit: string
  goal: number
  where: string
  color: string
  reward: string
  half: [at: number, say: string]
  done: string
}[] = [
  {
    id: 'photo',
    pouch: '추억 주머니',
    todo: '사진 10장 봉인하기',
    unit: '장',
    goal: 10,
    where: '텐트 포토존',
    color: '#d9373c',
    reward: '카메라 목걸이',
    half: [5, '벌써 반이나 찼어!'],
    done: '추억 주머니가 가득 찼어! 이제 카메라는 네 거야.',
  },
  {
    id: 'game',
    pouch: '웃음 주머니',
    todo: '친구와 게임 5판 하기',
    unit: '판',
    goal: 5,
    where: '레트로 TV',
    color: '#2f62b8',
    reward: '왕관',
    half: [3, '벌칙은 누가 제일 많이 받았어?'],
    done: '웃음 주머니가 가득 찼어! 오늘의 왕은 너야.',
  },
  {
    id: 'bless',
    pouch: '마음 주머니',
    todo: '친구 3명에게 덕담 쓰기',
    unit: '명',
    goal: 3,
    where: '붉은 양 동상',
    color: '#f0a92e',
    reward: '붉은 양 모자',
    half: [2, '한 명만 더! 누가 서운해할지도 몰라.'],
    done: '마음 주머니가 가득 찼어! 나랑 똑같은 모자를 줄게.',
  },
]
export const INTRO = [
  `안녕, 나는 ${SHEEP}! 2027년 붉은 양의 해를 맡았어.`,
  '새해 복을 나눠줘야 하는데 복주머니가 텅 비었지 뭐야.',
  '내일 오후 2시까지 주머니 세 개를 같이 채워줄래?',
  '사진을 남기고, 친구들과 게임하고, 덕담을 써주면 돼!',
]
export const FULL = '복이 가득 찼어! 올해 너한테는 좋은 일만 생길 거야.'

type State = { code: string | null; board: Row[]; wrote: Record<string, string> }
export const questStore = createStore<State>()(() => ({ code: null, board: [], wrote: {} }))
export const useQuest = <T>(pick: (s: State) => T) => useStore(questStore, pick)

/** 인터넷이 끊긴 동안 끝낸 게임. 다시 이어지면 올려요 */
const waitKey = (code: string) => `glamping-games-waiting-${code}`
const waiting = (code: string) => {
  try {
    return Number(localStorage.getItem(waitKey(code))) || 0
  } catch {
    return 0
  }
}
const setWaiting = (code: string, n: number) => {
  try {
    localStorage.setItem(waitKey(code), String(n))
  } catch {}
}

const mine = (code: string) => useSession.getState().rooms[code]
let flushing = false
async function flushGames(code: string) {
  const me = mine(code)
  const db = supabase()
  if (flushing || !me || !db) return
  flushing = true
  try {
    while (waiting(code) > 0) {
      const res = await db.rpc('add_game', { p_member_id: me.memberId, p_token: me.deviceToken })
      if (res.error) throw res.error
      setWaiting(code, waiting(code) - 1)
    }
  } finally {
    flushing = false
  }
}

/** 친구들 진행과 내가 쓴 덕담을 새로 받아요. 실패해도 게임은 그대로 할 수 있어요 */
export async function refreshQuests(code: string) {
  const db = supabase()
  const me = mine(code)
  if (!db || !me) return
  try {
    await flushGames(code)
    const [board, wrote] = await Promise.all([db.rpc('quest_board', { p_code: code }), db.rpc('my_blessings', { p_member_id: me.memberId, p_token: me.deviceToken })])
    if (board.error) throw board.error
    if (wrote.error) throw wrote.error
    questStore.setState({
      code,
      board: (board.data ?? []) as Row[],
      wrote: Object.fromEntries(((wrote.data ?? []) as { to_id: string; body: string }[]).map((b) => [b.to_id, b.body])),
    })
  } catch (e) {
    console.warn('[quest] 진행을 못 불러왔어요', e)
  }
}

export function countGame(code: string) {
  setWaiting(code, waiting(code) + 1)
  questStore.setState((s) => ({ board: s.board.map((r) => (r.id === mine(code)?.memberId ? { ...r, games: r.games + 1 } : r)) }))
  void refreshQuests(code)
}

export async function writeBlessing(code: string, to: string, body: string) {
  const db = supabase()
  const me = mine(code)
  if (!db || !me) throw new Error('서버에 연결되지 않았어요')
  const res = await db.rpc('write_blessing', { p_member_id: me.memberId, p_token: me.deviceToken, p_to_id: to, p_body: body })
  if (res.error) throw res.error
  await refreshQuests(code)
}

export type Progress = Record<QuestId, { n: number; goal: number; done: boolean }>
/** 방에 친구가 적으면 덕담은 그 수만큼만 */
export function progressOf(row: Row | undefined, people: number, pendingPhotos = 0): Progress {
  const n = { photo: (row?.photos ?? 0) + pendingPhotos, game: row?.games ?? 0, bless: row?.blessings ?? 0 }
  return Object.fromEntries(
    QUESTS.map((q) => {
      const goal = q.id === 'bless' ? Math.min(q.goal, Math.max(1, people - 1)) : q.goal
      return [q.id, { n: Math.min(n[q.id], goal), goal, done: n[q.id] >= goal }]
    }),
  ) as Progress
}
export const allDone = (p: Progress) => QUESTS.every((q) => p[q.id].done)
/** 세 개를 모두 채운 친구들 */
export const finishers = (board: Row[]) => board.filter((r) => allDone(progressOf(r, board.length))).map((r) => r.id)
/** 모두 끝내면 동상이 황금 양이 돼요. 두 번 입장한 친구가 있어도 되게 네 명이면 충분해요 */
export const isGolden = (board: Row[]) => {
  const n = finishers(board).length
  return board.length > 1 && (n === board.length || n >= 4)
}

type LetterRow = { from_id: string; to_id: string; body: string }
/** 엔딩 뒤에만: 모든 덕담. 못 받으면 덕담 없이 영화를 틀어요 */
export async function loadBlessings(code: string): Promise<LetterRow[]> {
  try {
    const db = supabase()
    if (!db) return []
    const res = await db.rpc('list_blessings', { p_code: code })
    if (res.error) throw res.error
    return (res.data ?? []) as LetterRow[]
  } catch (e) {
    console.warn('[quest] 덕담을 못 불러왔어요', e)
    return []
  }
}
