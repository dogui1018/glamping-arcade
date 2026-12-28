/**
 * 꾸미기 설정 (3D). KayKit 캐릭터들의 머리·모자·상의·하의를 섞어 입고, 부위마다 색을 골라요.
 * 서버에는 character(p1~p4)와 look(이 객체)이 저장돼요.
 */
export type PersonId = 'mina' | 'jun' | 'hiker' | 'driver' | 'elfa' | 'elfb' | 'witch'
/** 직접 만든 옷은 다른 캐릭터의 옷본 위에 만들어요 (src/three/outfits.ts) */
export type TopId = PersonId | 'knit' | 'hanbok' | 'durumagi'
export type BottomId = PersonId | 'ugg' | 'slipper'
/** 색을 바꿀 수 있는 부위. top2는 소매나 치마 같은 포인트 */
export const SLOTS = ['hair', 'hat', 'hat2', 'top', 'top2', 'bottom', 'shoes', 'bag', 'frame', 'lens', 'ear', 'neck'] as const
export type Slot = (typeof SLOTS)[number]
export const PALETTE = {
  black: { label: '검정', hex: '#34343f' },
  gray: { label: '회색', hex: '#99a0ac' },
  white: { label: '흰색', hex: '#f3f1ec' },
  brown: { label: '갈색', hex: '#84543a' },
  blond: { label: '금색', hex: '#eebd68' },
  red: { label: '빨강', hex: '#d9403c' },
  coral: { label: '산호', hex: '#f2806e' },
  pink: { label: '분홍', hex: '#f59cbd' },
  orange: { label: '주황', hex: '#f08c36' },
  yellow: { label: '노랑', hex: '#f7d04c' },
  green: { label: '초록', hex: '#4a9e58' },
  mint: { label: '민트', hex: '#6accb4' },
  sky: { label: '하늘', hex: '#74bcec' },
  navy: { label: '남색', hex: '#3b56a0' },
  purple: { label: '보라', hex: '#8e6cc8' },
} as const
export type ColorId = '' | keyof typeof PALETTE
export type Look = {
  head: PersonId
  hat: 'none' | 'hiker' | 'jun' | 'mina' | 'elfa' | 'witch' | 'crown' | 'ram' | 'fish' | 'beanie' | 'trapper' | 'gat'
  glasses: 'none' | 'mina' | 'witch' | 'driver' | 'year'
  top: TopId
  bottom: BottomId
  bag: 'none' | 'cat' | 'sheep' | 'hiker' | 'guitar' | 'bear'
  neck: 'none' | 'camera' | 'scarf'
  ear: 'none' | 'ball' | 'gem' | 'huggie' | 'heart' | 'flower' | 'cuff'
  /** 부위별 색. 빈 글자면 원래 색이에요. 피부, 얼굴, 단추 같은 작은 장식은 바뀌지 않아요 */
  colors: Record<Slot, ColorId>
  /** 2부터는 머리와 캡이 나뉘어 있어요 */
  v: 2
}

type Option<T> = { id: T; label: string }
export const HEADS: Option<PersonId>[] = [
  { id: 'jun', label: '삐죽 머리' },
  { id: 'mina', label: '뒤로 묶은 단발' },
  { id: 'driver', label: '짧은 머리' },
  { id: 'elfb', label: '앞머리 숏컷' },
  { id: 'elfa', label: '양갈래' },
  { id: 'witch', label: '긴 단발' },
  { id: 'hiker', label: '턱수염' },
]
export const HATS: Option<Look['hat']>[] = [
  { id: 'none', label: '없음' },
  { id: 'hiker', label: '등산 캡' },
  { id: 'jun', label: '거꾸로 쓴 캡' },
  { id: 'mina', label: '야구 캡' },
  { id: 'elfa', label: '방울 모자' },
  { id: 'witch', label: '마녀 모자' },
  { id: 'beanie', label: '비니' },
  { id: 'trapper', label: '군밤 모자' },
  { id: 'gat', label: '갓' },
  { id: 'crown', label: '왕관' },
  { id: 'ram', label: '붉은 양 모자' },
  { id: 'fish', label: '물고기 모자' },
]
export const GLASSES: Option<Look['glasses']>[] = [
  { id: 'none', label: '없음' },
  { id: 'mina', label: '뿔테 안경' },
  { id: 'witch', label: '동그란 안경' },
  { id: 'driver', label: '선글라스' },
  { id: 'year', label: '2027 안경' },
]
export const TOPS: Option<TopId>[] = [
  { id: 'jun', label: '짧은 패딩' },
  { id: 'mina', label: '크롭 조끼' },
  { id: 'hiker', label: '등산 패딩' },
  { id: 'driver', label: '코트' },
  { id: 'elfa', label: '요정 원피스' },
  { id: 'witch', label: '멜빵 치마' },
  { id: 'knit', label: '눈꽃 니트' },
  { id: 'hanbok', label: '한복 치마저고리' },
  { id: 'durumagi', label: '한복 두루마기' },
]
export const BOTTOMS: Option<BottomId>[] = [
  { id: 'jun', label: '청바지와 하이탑' },
  { id: 'mina', label: '반바지와 하이탑' },
  { id: 'hiker', label: '등산 바지' },
  { id: 'driver', label: '청바지와 운동화' },
  { id: 'elfa', label: '줄무늬 양말' },
  { id: 'witch', label: '갈색 부츠' },
  { id: 'ugg', label: '청바지와 털 부츠' },
  { id: 'slipper', label: '청바지와 토끼 슬리퍼' },
]
export const BAGS: Option<Look['bag']>[] = [
  { id: 'none', label: '없음' },
  { id: 'cat', label: '고양이 가방' },
  { id: 'sheep', label: '붉은 양 가방' },
  { id: 'hiker', label: '등산 배낭' },
  { id: 'guitar', label: '통기타' },
  { id: 'bear', label: '곰 인형 가방' },
]
export const NECKS: Option<Look['neck']>[] = [
  { id: 'none', label: '없음' },
  { id: 'scarf', label: '목도리' },
  { id: 'camera', label: '카메라 목걸이' },
]

export const EARS: Option<Look['ear']>[] = [
  { id: 'none', label: '없음' },
  { id: 'ball', label: '작은 볼' },
  { id: 'gem', label: '큐빅' },
  { id: 'huggie', label: '원터치 링' },
  { id: 'heart', label: '하트' },
  { id: 'flower', label: '꽃' },
  { id: 'cuff', label: '이어커프' },
]
/** 예전 귀걸이를 고른 친구는 가장 비슷한 새 귀걸이로 */
const OLD_EARS: Record<string, Look['ear']> = { stud: 'gem', hoop: 'huggie', big: 'huggie', star: 'flower', drop: 'ball', pierce: 'cuff' }

const NO_COLORS = Object.fromEntries(SLOTS.map((k) => [k, ''])) as Record<Slot, ColorId>
const PLAIN = { hat: 'none', glasses: 'none', bag: 'none', neck: 'none', ear: 'none', colors: NO_COLORS, v: 2 } as const

/** 미리 만들어 둔 모습 (남2·여2). 처음 들어온 친구의 시작 모습과 로봇, 예시 영화에 써요 */
const PARTY = {
  p1: { name: '민준', gender: '남', look: { ...PLAIN, head: 'jun', hat: 'jun', top: 'jun', bottom: 'jun', bag: 'cat' } },
  p2: { name: '서준', gender: '남', look: { ...PLAIN, head: 'driver', top: 'driver', bottom: 'driver' } },
  p3: { name: '하은', gender: '여', look: { ...PLAIN, head: 'elfa', hat: 'elfa', top: 'elfa', bottom: 'elfa' } },
  p4: { name: '지우', gender: '여', look: { ...PLAIN, head: 'witch', glasses: 'witch', top: 'hiker', bottom: 'hiker', colors: { ...NO_COLORS, top: 'pink' } } },
} as const satisfies Record<string, { name: string; gender: string; look: Look }>
export type PartyId = keyof typeof PARTY
export const PARTY_IDS = Object.keys(PARTY) as PartyId[]

export function isPartyId(v: unknown): v is PartyId {
  return typeof v === 'string' && (PARTY_IDS as string[]).includes(v)
}
export const partyInfo = (id: PartyId) => PARTY[id]
export const defaultLook = (id: PartyId): Look => ({ ...PARTY[id].look, colors: { ...PARTY[id].look.colors } })

const pick = <T>(arr: readonly T[]) => arr[Math.floor(Math.random() * arr.length)]
const anyColor = (): ColorId => (Math.random() < 0.35 ? '' : pick(Object.keys(PALETTE) as ColorId[]))
/** 꾸미기 화면에서는 남자/여자만 골라요. 저장할 때는 각각 p1, p4로 적어요 */
export type Gender = '남' | '여'
export const GENDER_ID: Record<Gender, PartyId> = { 남: 'p1', 여: 'p4' }
export const genderOf = (id: PartyId): Gender => PARTY[id].gender
/** 처음 들어온 친구의 모습. 모두 똑같이 시작하지 않게 둘 중 하나예요 */
export const firstLook = (g: Gender) => defaultLook(pick(PARTY_IDS.filter((id) => PARTY[id].gender === g)))
const MALE_HEADS: PersonId[] = ['jun', 'driver', 'elfb', 'hiker']
/** 고른 쪽 머리를 앞에 보여줘요. 다른 쪽 머리도 고를 수 있어요 */
export const headsFor = (g: Gender) => {
  const own = (h: Option<PersonId>) => MALE_HEADS.includes(h.id) === (g === '남')
  return [...HEADS.filter(own), ...HEADS.filter((h) => !own(h))]
}

export function randomLook(g: Gender): Look {
  return {
    v: 2,
    head: pick(HEADS.filter((h) => MALE_HEADS.includes(h.id) === (g === '남'))).id,
    hat: pick(HATS.filter((h) => !['crown', 'ram', 'fish'].includes(h.id))).id, // 보상은 직접 얻어야 해요
    neck: Math.random() < 0.7 ? 'none' : 'scarf',
    ear: Math.random() < 0.6 ? 'none' : pick(EARS).id,
    glasses: Math.random() < 0.5 ? 'none' : pick(GLASSES).id,
    top: pick(TOPS).id,
    bottom: pick(BOTTOMS).id,
    bag: pick(BAGS).id,
    colors: Object.fromEntries(SLOTS.map((k) => [k, anyColor()])) as Record<Slot, ColorId>,
  }
}

/** 저장된 값이 이상하거나 예전(2D) 버전이면 기본 모습으로 채워요 */
export function normalizeLook(id: PartyId, raw: unknown): Look {
  const d = defaultLook(id)
  if (!raw || typeof raw !== 'object' || !('head' in raw)) return d
  const r = raw as Partial<Look>
  const one = <T>(opts: Option<T>[], v: unknown, fb: T) => (opts.some((o) => o.id === v) ? (v as T) : fb)
  const old: Record<string, Look['bag']> = { jun: 'cat', mina: 'sheep' }
  const c = (r.colors && typeof r.colors === 'object' ? r.colors : {}) as Record<string, unknown>
  return {
    head: one(HEADS, r.head, d.head),
    v: 2,
    // 예전에 저장한 모습은 이 두 머리에 캡이 붙어 있었어요
    hat: r.v !== 2 && (r.head === 'jun' || r.head === 'mina') ? r.head : one(HATS, r.hat, 'none'),
    glasses: one(GLASSES, r.glasses, 'none'),
    top: one(TOPS, r.top, d.top),
    bottom: one(BOTTOMS, r.bottom, d.bottom),
    neck: one(NECKS, r.neck, 'none'),
    ear: one(EARS, OLD_EARS[String(r.ear)] ?? r.ear, 'none'),
    bag: one(BAGS, old[String(r.bag)] ?? r.bag, 'none'),
    colors: Object.fromEntries(SLOTS.map((k) => [k, typeof c[k] === 'string' && (c[k] as string) in PALETTE ? c[k] : ''])) as Record<Slot, ColorId>,
  }
}
