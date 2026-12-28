import { createStore } from 'zustand/vanilla'
import { useStore } from 'zustand'
import { COUNT_TIME, GAMES, MAX_PLAYERS, RACE_GOAL, SPIN_TIME, TEETH, type GameId } from './games'
import { editPenalties, savePenalties, tidyPenalties, usePenalties, type PenaltyEdit } from './penalties'

/**
 * 같이 하는 게임의 진행. 서버 없이, 게임을 연 사람(방장)의 휴대폰이 규칙을 맡아요.
 * 친구들은 누른 것만 보내고(in), 방장은 바뀐 상황을 모두에게 알려요(st).
 * 폭탄이 언제 터지는지, 어느 이빨이 함정인지는 방장 휴대폰 안에만 있고 보내지 않아요.
 */
export type Player = { id: string; name: string; bot?: boolean }
export type Phase = 'lobby' | 'count' | 'play' | 'over' | 'wheel'
export type Data = {
  /** 지금 차례 (폭탄을 든 사람, 이빨을 누를 사람, 병을 돌릴 사람) */
  turn?: string
  from?: string
  pressed?: number[]
  /** 악어가 문 이빨 */
  bit?: number
  target?: string
  /** 눈치게임: 누른 순서 */
  taken?: string[]
  /** 초 맞추기: 목표 초, 멈춘 사람들, 끝난 뒤의 기록 */
  goal?: number
  done?: string[]
  times?: Record<string, number>
}
export type PartyState = {
  gid: string
  n: number
  host: string
  game: GameId
  phase: Phase
  players: Player[]
  d: Data
  losers: string[]
  why: string
  penalty: number | null
  /** 룰렛에 들어간 벌칙. 마지막은 늘 통과예요 */
  pens?: string[]
}
export const pensOf = (s: PartyState) => tidyPenalties(s.pens)
type Input = { join?: string; leave?: true; to?: string; tooth?: number; spin?: true; num?: number; ms?: number; taps?: number; wheel?: true; pass?: true; pens?: PenaltyEdit }

type Store = {
  state: PartyState | null
  me: Player | null
  /** 이 상황이 시작된 때 (performance.now) */
  phaseAt: number
  turnAt: number
  /** 양 달리기: 사람마다 누른 횟수 */
  taps: Record<string, number>
  /** 방장이 나갔거나 끊겼을 때 알려줄 말 */
  notice: string
}
export const party = createStore<Store>()(() => ({ state: null, me: null, phaseAt: 0, turnAt: 0, taps: {}, notice: '' }))
export const useParty = <T>(pick: (s: Store) => T) => useStore(party, pick)
export const inGame = (s: Store) => !!s.state && !!s.me && s.state.players.some((p) => p.id === s.me!.id)
export const isHost = (s: Store) => !!s.state && s.state.host === s.me?.id

let wire: ((msg: object) => void) | null = null
export const setWire = (fn: typeof wire) => {
  wire = fn
}
export const setMe = (me: Player | null) => party.setState({ me })

// ---------- 방장만 쓰는 것 ----------
let timers: ReturnType<typeof setTimeout>[] = []
let beat: ReturnType<typeof setInterval> | undefined
let secret = { trap: 0, times: {} as Record<string, number>, gotAt: 0, pressAt: 0, waiting: [] as Player[], lastLoser: '', finish: [] as string[] }
const later = (sec: number, fn: () => void) => void timers.push(setTimeout(fn, sec * 1000))
const calm = () => {
  timers.forEach(clearTimeout)
  timers = []
}
const any = <T>(list: T[]) => list[Math.floor(Math.random() * list.length)]
const between = (a: number, b: number) => a + Math.random() * (b - a)

function show(next: PartyState) {
  const { state: old, phaseAt, turnAt, taps } = party.getState()
  const now = performance.now()
  const phase = !old || old.gid !== next.gid || old.phase !== next.phase
  const turn = phase || old.d.turn !== next.d.turn
  if (next.pens) savePenalties(pensOf(next))
  party.setState({ state: next, phaseAt: phase ? now : phaseAt, turnAt: turn ? now : turnAt, taps: phase && next.phase === 'count' ? {} : taps, notice: '' })
}
function commit(patch: Partial<PartyState>) {
  const s = party.getState().state
  if (!s) return
  const next = { ...s, ...patch, n: s.n + 1 }
  show(next)
  wire?.({ k: 'st', s: next })
}
const set = (d: Data) => commit({ d: { ...party.getState().state!.d, ...d } })
const now = () => party.getState().state!
const over = (losers: string[], why: string) => {
  calm()
  if (losers.length === 1) secret.lastLoser = losers[0]
  commit({ phase: 'over', losers, why, penalty: null, d: { ...now().d, ...(Object.keys(secret.times).length && { times: secret.times }) } })
}
/** 컴퓨터 친구의 차례면 잠시 뒤 알아서 해요 */
const botTurn = () => {
  const { d, players, game } = now()
  if (!players.find((p) => p.id === d.turn)?.bot) return
  const id = d.turn!
  if (game === 'bomb') later(between(0.9, 2.4), () => handle(id, { to: any(targets(now(), id)) }))
  if (game === 'croc') later(between(1, 2.2), () => handle(id, { tooth: any(freeTeeth()) }))
  if (game === 'bottle') later(1.4, () => handle(id, { spin: true }))
}
/** 폭탄을 던질 수 있는 사람: 나와, 나에게 방금 던진 사람은 빼요 (셋 이상일 때) */
export const targets = (s: PartyState, id: string) => {
  const others = s.players.map((p) => p.id).filter((p) => p !== id)
  return others.length > 1 ? others.filter((p) => p !== s.d.from) : others
}
const freeTeeth = () => Array.from({ length: TEETH }, (_, i) => i).filter((i) => !now().d.pressed!.includes(i))
const nextOf = (id: string) => {
  const { players } = now()
  return players[(players.findIndex((p) => p.id === id) + 1) % players.length].id
}
const crocClock = () => {
  const n = now().d.pressed!.length
  later(15, () => now().phase === 'play' && now().d.pressed!.length === n && handle(now().d.turn!, { tooth: any(freeTeeth()) }))
}

function begin() {
  calm()
  const { game, players } = now()
  const ids = players.map((p) => p.id)
  const bots = players.filter((p) => p.bot)
  secret = { ...secret, trap: Math.floor(Math.random() * TEETH), times: {}, finish: [], gotAt: Date.now(), pressAt: 0 }
  const go = (d: Data) => commit({ phase: 'play', d })
  if (game === 'bomb') {
    go({ turn: any(ids) })
    later(between(13, 30), () => over([now().d.turn!], '폭탄이 터졌어요!'))
  }
  if (game === 'croc') {
    go({ turn: any(ids), pressed: [] })
    crocClock()
  }
  if (game === 'bottle') go({ turn: ids.includes(secret.lastLoser) ? secret.lastLoser : ids[0] })
  if (game === 'nunchi') {
    go({ taken: [] })
    for (const b of bots) later(between(0.8, 6.5), () => handle(b.id, { num: now().d.taken!.length + 1 }))
    later(20, () =>
      over(
        ids.filter((id) => !now().d.taken!.includes(id)),
        '끝까지 못 눌렀어요!',
      ),
    )
  }
  if (game === 'race') {
    go({ goal: RACE_GOAL })
    for (const b of bots) {
      const speed = between(4.6, 6.8)
      let run = 0
      const step = () => {
        run += speed * between(0.6, 1.4) * 0.35
        handle(b.id, { taps: Math.floor(run) })
        wire?.({ k: 'in', gid: now().gid, id: b.id, v: { taps: Math.floor(run) } })
        if (run < RACE_GOAL && now().phase === 'play') later(0.35, step)
      }
      later(0.4, step)
    }
    later(30, finishRace)
  }
  if (game === 'ten') {
    const goal = Math.floor(between(7, 12))
    go({ goal, done: [] })
    for (const b of bots) {
      const at = goal + (Math.random() + Math.random() - 1) * 2.2
      later(at, () => handle(b.id, { ms: at * 1000 }))
    }
    later(goal + 7, finishTen)
  }
  botTurn()
}
/** 시간이 다 됐을 때: 가장 덜 달린 사람 */
function finishRace() {
  const { taps } = party.getState()
  const list = now().players.map((p) => p.id)
  const min = Math.min(...list.map((id) => taps[id] ?? 0))
  over(list.filter((id) => (taps[id] ?? 0) === min).slice(0, 1), '꼴찌로 들어왔어요!')
}
function finishTen() {
  const goal = now().d.goal! * 1000
  const off = (id: string) => Math.abs((secret.times[id] ?? 99_000) - goal)
  const list = now().players.map((p) => p.id)
  const worst = list.reduce((a, b) => (off(b) > off(a) ? b : a))
  over([worst], secret.times[worst] ? `${(off(worst) / 1000).toFixed(2)}초나 틀렸어요!` : '멈추지 못했어요!')
}

/** 방장: 누가 무엇을 눌렀을 때 */
function handle(id: string, v: Input) {
  const s = party.getState().state
  if (!s || !isHost(party.getState())) return
  if (v.join) {
    if (s.players.some((p) => p.id === id) || secret.waiting.some((p) => p.id === id)) return commit({})
    const p = { id, name: v.join.slice(0, 12) }
    if (s.phase === 'count' || s.phase === 'play') return void secret.waiting.push(p) // 다음 판부터
    if (s.players.length >= MAX_PLAYERS) return
    return commit({ players: [...s.players, p] })
  }
  if (!s.players.some((p) => p.id === id)) return
  if (v.leave) {
    const next = nextOf(id)
    const players = s.players.filter((p) => p.id !== id)
    if ((s.phase === 'play' || s.phase === 'count') && players.length < 2) {
      calm()
      return commit({ players, phase: 'lobby', d: {}, losers: [] })
    }
    commit({ players, losers: s.losers.filter((l) => l !== id), d: s.d.turn === id ? { ...s.d, turn: next, from: undefined } : s.d })
    if (s.phase === 'play' && s.d.turn === id) botTurn()
    return
  }
  if (v.pens && s.phase !== 'wheel') return commit({ pens: editPenalties(pensOf(s), v.pens) })
  if (v.pass && s.phase === 'over' && s.losers.includes(id)) {
    // 벌칙 면제권: 나만 빠져요. 아무도 안 남으면 룰렛이 '이번엔 통과!'에 멈춰요
    const losers = s.losers.filter((l) => l !== id)
    const why = `${s.players.find((p) => p.id === id)!.name}님은 면제권을 썼어요!`
    return losers.length ? commit({ losers, why }) : commit({ phase: 'wheel', penalty: pensOf(s).length - 1, why: '면제권 사용!' })
  }
  if (v.wheel && (s.phase === 'over' || s.phase === 'wheel')) {
    if (s.phase === 'over') commit({ phase: 'wheel', penalty: Math.floor(Math.random() * pensOf(s).length) })
    return
  }
  if (s.phase !== 'play') return
  const { d, game, players } = s
  if (game === 'bomb' && v.to && id === d.turn && targets(s, id).includes(v.to) && Date.now() - secret.gotAt > 450) {
    secret.gotAt = Date.now()
    set({ turn: v.to, from: id })
    botTurn()
  }
  if (game === 'croc' && typeof v.tooth === 'number' && id === d.turn && d.bit === undefined && freeTeeth().includes(v.tooth)) {
    const pressed = [...d.pressed!, v.tooth]
    if (v.tooth === secret.trap) {
      set({ pressed, bit: v.tooth })
      calm()
      return later(1.5, () => over([id], '악어가 콱 물었어요!'))
    }
    set({ pressed, turn: nextOf(id) })
    crocClock()
    botTurn()
  }
  if (game === 'bottle' && v.spin && id === d.turn && !d.target) {
    const target = any(players).id
    set({ target })
    later(SPIN_TIME + 0.6, () => over([target], '병이 콕 가리켰어요!'))
  }
  if (game === 'nunchi' && v.num) {
    const taken = d.taken!
    if (taken.includes(id)) return
    // 내가 본 숫자를 바로 전에 누가 먼저 눌렀다면, 둘이 동시에 외친 거예요
    if (v.num === taken.length && Date.now() - secret.pressAt < 700) return over([taken[taken.length - 1], id], `${v.num}! 동시에 눌렀어요!`)
    if (v.num !== taken.length + 1 || taken.length >= players.length - 1) return // 마지막 한 명은 이미 졌어요
    secret.pressAt = Date.now()
    set({ taken: [...taken, id] })
    if (taken.length + 1 === players.length - 1)
      later(0.8, () =>
        over(
          players.map((p) => p.id).filter((p) => !now().d.taken!.includes(p)),
          '마지막까지 못 눌렀어요!',
        ),
      )
  }
  if (game === 'race' && typeof v.taps === 'number') {
    const taps = { ...party.getState().taps, [id]: Math.min(RACE_GOAL, Math.max(party.getState().taps[id] ?? 0, v.taps)) }
    party.setState({ taps })
    // 도착한 순서대로. 한 명만 남으면 그 사람이 꼴찌예요
    if (taps[id] >= RACE_GOAL && !secret.finish.includes(id)) secret.finish.push(id)
    const left = players.filter((p) => !secret.finish.includes(p.id))
    if (left.length <= 1 && secret.finish.length >= players.length - 1 && secret.finish.at(-1) === id) {
      const last = left[0]?.id ?? id
      calm()
      later(0.7, () => over([last], '꼴찌로 들어왔어요!'))
    }
  }
  if (game === 'ten' && typeof v.ms === 'number' && !d.done!.includes(id)) {
    secret.times[id] = Math.round(v.ms)
    set({ done: [...d.done!, id] })
    if (d.done!.length + 1 === players.length) later(0.7, finishTen)
  }
}

// ---------- 모두가 쓰는 것 ----------
let heardAt = 0
let asked = 0

/** 다른 휴대폰에서 온 소식 */
export function hear(raw: unknown) {
  const m = raw as { k?: string; s?: PartyState; gid?: string; id?: string; v?: Input }
  const store = party.getState()
  const { state } = store
  if (m?.k === 'st' && m.s && Array.isArray(m.s.players) && GAMES.some((g) => g.id === m.s!.game)) {
    if (isHost(store) || (state && state.gid !== m.s.gid && inGame(store))) return
    if (state && state.gid === m.s.gid && m.s.n < state.n) return
    heardAt = Date.now()
    // 늦게 도착한 같은 소식이면 시계를 건드리지 않아요
    if (state?.gid === m.s.gid && state.n === m.s.n) return
    const out = inGame(store) && !m.s.players.some((p) => p.id === store.me!.id)
    show(m.s)
    if (out) party.setState({ notice: '방장이 이번 게임에서 뺐어요. 다시 참가할 수 있어요' })
    return
  }
  if (!state || m?.gid !== state.gid) return
  if (m.k === 'end') return party.setState({ state: null, notice: inGame(store) ? '방장이 게임을 끝냈어요' : '' })
  if (m.k === 'in' && typeof m.id === 'string' && m.v) {
    if (isHost(store)) return handle(m.id, m.v)
    if (state.game === 'race' && typeof m.v.taps === 'number') party.setState({ taps: { ...store.taps, [m.id]: Math.min(RACE_GOAL, m.v.taps) } })
  }
}
const watch = () => {
  const s = party.getState()
  if (!s.state || isHost(s) || Date.now() - heardAt < 13_000) return
  party.setState({ state: null, notice: inGame(s) ? '방장과 연결이 끊겼어요' : '' })
}
if (typeof window !== 'undefined') setInterval(watch, 2000)

/** 내가 누른 것. 방장이면 바로 처리하고, 아니면 방장에게 보내요 */
export function send(v: Input) {
  const s = party.getState()
  if (!s.state || !s.me) return
  if (isHost(s)) handle(s.me.id, v)
  else if (typeof v.taps === 'number') party.setState({ taps: { ...s.taps, [s.me.id]: v.taps } })
  if (!isHost(s) || typeof v.taps === 'number') wire?.({ k: 'in', gid: s.state.gid, id: s.me.id, v })
}
export function openGame(game: GameId) {
  const { me } = party.getState()
  if (!me) return
  calm()
  secret = { ...secret, waiting: [], times: {}, lastLoser: '' }
  show({
    gid: crypto.randomUUID().slice(0, 8),
    n: 0,
    host: me.id,
    game,
    phase: 'lobby',
    players: [me],
    d: {},
    losers: [],
    why: '',
    penalty: null,
    pens: usePenalties.getState().list,
  })
  commit({})
  clearInterval(beat)
  beat = setInterval(() => {
    const s = party.getState()
    if (isHost(s)) wire?.({ k: 'st', s: s.state })
  }, 3000)
}
export function join() {
  const { me } = party.getState()
  if (!me || Date.now() - asked < 400) return
  asked = Date.now()
  send({ join: me.name })
}
/** 벌칙 더하고 빼기. 게임을 열기 전이면 내 휴대폰의 목록만 바꿔 두고, 게임을 열 때 모두에게 알려요 */
export function changePenalties(edit: PenaltyEdit) {
  if (inGame(party.getState())) send({ pens: edit })
  else savePenalties(editPenalties(usePenalties.getState().list, edit))
}
const BOTS = ['양순봇', '구름봇', '보리봇']
export function addBot() {
  const s = now()
  // 가운데 로봇을 빼고 다시 넣어도 번호가 겹치지 않게 빈 번호를 찾아요
  const n = BOTS.findIndex((_, i) => !s.players.some((p) => p.id === `bot${i}`))
  if (n >= 0 && s.players.length < MAX_PLAYERS) commit({ players: [...s.players, { id: `bot${n}`, name: BOTS[n], bot: true }] })
}
/** 방장: 로봇이든 친구든 이번 게임에서 빼요 (모이는 중에만) */
export function dropPlayer(id: string) {
  const s = party.getState()
  if (!isHost(s) || s.state!.phase !== 'lobby' || id === s.state!.host) return
  secret.waiting = secret.waiting.filter((p) => p.id !== id)
  commit({ players: s.state!.players.filter((p) => p.id !== id) })
}
const welcome = () => {
  const { players } = now()
  const more = secret.waiting.splice(0).filter((w) => !players.some((p) => p.id === w.id))
  return [...players, ...more].slice(0, MAX_PLAYERS)
}
export function start() {
  if (!isHost(party.getState()) || welcomeCount() < 2) return
  calm()
  secret.times = {}
  commit({ phase: 'count', players: welcome(), d: {}, losers: [], why: '', penalty: null })
  later(COUNT_TIME, begin)
}
const welcomeCount = () => now().players.length + secret.waiting.length
export function pickGame(game: GameId) {
  if (!isHost(party.getState())) return
  calm()
  secret.times = {}
  commit({ game, phase: 'lobby', players: welcome(), d: {}, losers: [], why: '', penalty: null })
}
export function leaveGame() {
  const s = party.getState()
  if (!s.state) return
  if (isHost(s)) {
    calm()
    clearInterval(beat)
    wire?.({ k: 'end', gid: s.state.gid })
    return party.setState({ state: null })
  }
  if (inGame(s)) send({ leave: true })
  party.setState({ state: null })
}
