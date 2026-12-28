import { CATCH, LOOT, type FishStep, type Kind, type Loot } from './fishing'

/** 옆 친구의 낚시와 마시멜로가 내 화면에도 그대로 보이게 주고받는 짧은 글 */
export type FishNews = { step: FishStep; kind: Kind; cm: number; loot: Loot | null }
export type RoastNews = { state: 'ready' | 'roasting' | 'done'; heat: number; speed: number }
const STEPS: FishStep[] = ['ready', 'cast', 'wait', 'bite', 'reel', 'got', 'missed']
const ROAST = ['ready', 'roasting', 'done'] as const
const num = (v: string | undefined, max: number) => {
  const n = Number(v)
  return Number.isFinite(n) ? Math.min(max, Math.max(0, n)) : 0
}

export const packFish = (f: FishNews) => [STEPS.indexOf(f.step), CATCH.findIndex((c) => c.kind === f.kind), f.cm, LOOT.findIndex((l) => l.id === f.loot)].join(':')
/** 남이 보낸 값이라 이상하면 버려요 */
export function readFish(text: string): FishNews | null {
  const [s, k, cm, l] = text.split(':')
  const [step, kind] = [STEPS[Number(s)], CATCH[Number(k)]]
  return step && kind ? { step, kind: kind.kind, cm: num(cm, 150), loot: LOOT[Number(l)]?.id ?? null } : null
}
export const packRoast = (r: RoastNews) => [ROAST.indexOf(r.state), r.heat.toFixed(2), r.speed.toFixed(2)].join(':')
export function readRoast(text: string): RoastNews | null {
  const [s, heat, speed] = text.split(':')
  const state = ROAST[Number(s)]
  return state ? { state, heat: num(heat, 1), speed: num(speed, 2) } : null
}
/** 굽기 시작하고 지난 시간(초) → 익은 정도. 처음엔 천천히, 나중엔 확 익어요 */
export const heatAt = (sec: number, speed: number) => Math.min(1, ((sec / 5.2) * speed) ** 1.35)

/** 선착장에서 날리는 풍등: 색과 적은 글 */
export type Lamp = { color: number; text: string }
export const LAMP_MAX = 12
/** [위쪽, 아래쪽] */
export const LAMP_COLORS: [string, string][] = [
  ['#e8743c', '#ffc46a'],
  ['#d8434e', '#ffb089'],
  ['#e88ab0', '#ffd9d0'],
  ['#6f9fe0', '#e6f0ff'],
]
/** 새 풍등을 들었다는 소식 */
export const LAMP_NEW = '+'
export const packLamp = (l: Lamp) => `${l.color}:${l.text}`
export function readLamp(text: string): Lamp | null {
  const m = /^(\d):([\s\S]*)$/.exec(text)
  return m && LAMP_COLORS[Number(m[1])] ? { color: Number(m[1]), text: m[2].slice(0, LAMP_MAX) || '2027' } : null
}
