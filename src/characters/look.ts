/**
 * 꾸미기 설정 (3D). KayKit 캐릭터들의 머리·모자·상의·하의를 섞어 입고, 부위마다 색을 돌려요.
 * 서버에는 character(p1~p4)와 look(이 객체)이 저장돼요.
 */
export type PersonId = 'mina' | 'jun' | 'hiker' | 'driver' | 'elfa' | 'elfb' | 'witch'
export type Look = {
  head: PersonId
  hat: 'none' | 'hiker' | 'elfa' | 'witch'
  glasses: 'none' | 'mina' | 'witch' | 'driver'
  top: PersonId
  bottom: PersonId
  bag: 'none' | 'mina' | 'jun' | 'hiker'
  /** 색 돌리기 (0~330도, 0이면 원래 색). 피부색은 바뀌지 않아요 */
  headHue: number
  hatHue: number
  topHue: number
  bottomHue: number
  bagHue: number
}

type Option<T> = { id: T; label: string }
export const HEADS: Option<PersonId>[] = [
  { id: 'jun', label: '파란 머리와 캡' },
  { id: 'mina', label: '청록 단발과 캡' },
  { id: 'driver', label: '짧은 머리' },
  { id: 'elfb', label: '앞머리 숏컷' },
  { id: 'elfa', label: '묶은 머리' },
  { id: 'witch', label: '긴 단발' },
  { id: 'hiker', label: '턱수염' },
]
export const HATS: Option<Look['hat']>[] = [
  { id: 'none', label: '없음' },
  { id: 'hiker', label: '캡 모자' },
  { id: 'elfa', label: '방울 모자' },
  { id: 'witch', label: '마녀 모자' },
]
export const GLASSES: Option<Look['glasses']>[] = [
  { id: 'none', label: '없음' },
  { id: 'mina', label: '뿔테 안경' },
  { id: 'witch', label: '동그란 안경' },
  { id: 'driver', label: '선글라스' },
]
export const TOPS: Option<PersonId>[] = [
  { id: 'jun', label: '패딩 조끼' },
  { id: 'mina', label: '크롭 조끼' },
  { id: 'hiker', label: '등산 패딩' },
  { id: 'driver', label: '코트' },
  { id: 'elfa', label: '요정 원피스' },
  { id: 'witch', label: '멜빵 치마' },
]
export const BOTTOMS: Option<PersonId>[] = [
  { id: 'jun', label: '청바지와 하이탑' },
  { id: 'mina', label: '반바지와 하이탑' },
  { id: 'hiker', label: '등산 바지' },
  { id: 'driver', label: '청바지와 운동화' },
  { id: 'elfa', label: '줄무늬 양말' },
  { id: 'witch', label: '갈색 부츠' },
]
export const BAGS: Option<Look['bag']>[] = [
  { id: 'none', label: '없음' },
  { id: 'jun', label: '고양이 배낭' },
  { id: 'mina', label: '배지 배낭' },
  { id: 'hiker', label: '등산 배낭' },
]
/** 캡이 머리에 붙어 있어서 다른 모자를 못 쓰는 머리 */
export const CAPPED: PersonId[] = ['mina', 'jun']

const PLAIN = { hat: 'none', glasses: 'none', bag: 'none', headHue: 0, hatHue: 0, topHue: 0, bottomHue: 0, bagHue: 0 } as const

/** 4인 파티 자리 (남2·여2)와 기본 모습 */
const PARTY = {
  p1: { name: '민준', gender: '남', look: { ...PLAIN, head: 'jun', top: 'jun', bottom: 'jun', bag: 'jun' } },
  p2: { name: '서준', gender: '남', look: { ...PLAIN, head: 'driver', top: 'driver', bottom: 'driver' } },
  p3: { name: '하은', gender: '여', look: { ...PLAIN, head: 'elfa', hat: 'elfa', top: 'elfa', bottom: 'elfa' } },
  p4: { name: '지우', gender: '여', look: { ...PLAIN, head: 'witch', glasses: 'witch', top: 'hiker', bottom: 'hiker', topHue: 300 } },
} as const satisfies Record<string, { name: string; gender: string; look: Look }>
export type PartyId = keyof typeof PARTY
export const PARTY_IDS = Object.keys(PARTY) as PartyId[]

export function isPartyId(v: unknown): v is PartyId {
  return typeof v === 'string' && (PARTY_IDS as string[]).includes(v)
}
export const partyInfo = (id: PartyId) => PARTY[id]
export const defaultLook = (id: PartyId): Look => ({ ...PARTY[id].look })

const pick = <T>(arr: readonly T[]) => arr[Math.floor(Math.random() * arr.length)]
const anyHue = () => (Math.random() < 0.4 ? 0 : 30 * Math.floor(Math.random() * 12))
export function randomLook(): Look {
  return {
    head: pick(HEADS).id,
    hat: pick(HATS).id,
    glasses: Math.random() < 0.5 ? 'none' : pick(GLASSES).id,
    top: pick(TOPS).id,
    bottom: pick(BOTTOMS).id,
    bag: pick(BAGS).id,
    headHue: anyHue(),
    hatHue: anyHue(),
    topHue: anyHue(),
    bottomHue: anyHue(),
    bagHue: anyHue(),
  }
}

/** 저장된 값이 이상하거나 예전(2D) 버전이면 기본 모습으로 채워요 */
export function normalizeLook(id: PartyId, raw: unknown): Look {
  const d = defaultLook(id)
  if (!raw || typeof raw !== 'object' || !('head' in raw)) return d
  const r = raw as Partial<Look>
  const one = <T>(opts: Option<T>[], v: unknown, fb: T) => (opts.some((o) => o.id === v) ? (v as T) : fb)
  const hue = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? ((Math.round(v) % 360) + 360) % 360 : 0)
  return {
    head: one(HEADS, r.head, d.head),
    hat: one(HATS, r.hat, 'none'),
    glasses: one(GLASSES, r.glasses, 'none'),
    top: one(TOPS, r.top, d.top),
    bottom: one(BOTTOMS, r.bottom, d.bottom),
    bag: one(BAGS, r.bag, 'none'),
    headHue: hue(r.headHue),
    hatHue: hue(r.hatHue),
    topHue: hue(r.topHue),
    bottomHue: hue(r.bottomHue),
    bagHue: hue(r.bagHue),
  }
}
