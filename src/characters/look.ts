/** 4인 파티 자리 (디자인 시트의 남2·여2)와 기본 꾸미기 */
const PARTY = {
  p1: {
    name: '민준',
    gender: '남',
    look: {
      hairStyle: 'p1',
      outfitStyle: 'p1',
      skinColor: 'base',
      pantsColor: 'base',
      shoesColor: 'base',
      hatColor: 'base',
      face: 'basic',
      effect: 'none',
      hairColor: '#262235',
      outfitColor: '#344166',
      scarfColor: 'none',
      hat: 'none',
      glasses: false,
      blush: true,
      prop: 'lantern',
    },
  },
  p2: {
    name: '서준',
    gender: '남',
    look: {
      hairStyle: 'p2',
      outfitStyle: 'p2',
      skinColor: 'base',
      pantsColor: 'base',
      shoesColor: 'base',
      hatColor: 'base',
      face: 'basic',
      effect: 'none',
      hairColor: '#6B4226',
      outfitColor: '#D18B36',
      scarfColor: 'none',
      hat: 'none',
      glasses: true,
      blush: true,
      prop: 'none',
    },
  },
  p3: {
    name: '하은',
    gender: '여',
    look: {
      hairStyle: 'p3',
      outfitStyle: 'p3',
      skinColor: 'base',
      pantsColor: 'base',
      shoesColor: 'base',
      hatColor: 'base',
      face: 'basic',
      effect: 'none',
      hairColor: '#6B4226',
      outfitColor: '#D18B36',
      scarfColor: '#E05A5A',
      hat: 'beanie',
      glasses: false,
      blush: true,
      prop: 'sparkler',
    },
  },
  p4: {
    name: '지우',
    gender: '여',
    look: {
      hairStyle: 'p4',
      outfitStyle: 'p4',
      skinColor: 'base',
      pantsColor: 'base',
      shoesColor: 'base',
      hatColor: 'base',
      face: 'basic',
      effect: 'none',
      hairColor: '#6B4226',
      outfitColor: '#58A893',
      scarfColor: 'none',
      hat: 'beret',
      glasses: false,
      blush: true,
      prop: 'cocoa',
    },
  },
} as const
export type PartyId = keyof typeof PARTY
export const PARTY_IDS = Object.keys(PARTY) as PartyId[]

/** 꾸미기 색. 'base'는 옷·모자마다 정해진 원래 색이에요 */
export const COLORS = {
  hair: [
    { id: 'ink', name: '밤하늘 블랙', hex: '#262235' },
    { id: 'chestnut', name: '밤색', hex: '#6B4226' },
    { id: 'honey', name: '허니 블론드', hex: '#D9A05B' },
    { id: 'coral', name: '코랄 브라운', hex: '#B8544F' },
    { id: 'silver', name: '실버 그레이', hex: '#9A96AC' },
    { id: 'pink', name: '벚꽃 핑크', hex: '#E58FB0' },
    { id: 'sky', name: '하늘 블루', hex: '#5B8FD0' },
    { id: 'violet', name: '라일락', hex: '#8D6BC4' },
    { id: 'forest', name: '숲 그린', hex: '#4B7D63' },
    { id: 'cream', name: '크림 베이지', hex: '#E6D3B0' },
  ],
  outfit: [
    { id: 'navy', name: '네이비', hex: '#344166' },
    { id: 'mustard', name: '머스타드', hex: '#D18B36' },
    { id: 'mint', name: '민트', hex: '#58A893' },
    { id: 'plum', name: '플럼', hex: '#6B467C' },
    { id: 'crimson', name: '캠프 레드', hex: '#B84A58' },
    { id: 'pink', name: '핑크', hex: '#DE8CA6' },
    { id: 'sky', name: '스카이', hex: '#6FA3D8' },
    { id: 'cream', name: '크림', hex: '#DCCBA8' },
    { id: 'forest', name: '포레스트', hex: '#4F7048' },
    { id: 'black', name: '블랙', hex: '#34303F' },
  ],
  scarf: [
    { id: 'none', name: '없음', hex: 'none' },
    { id: 'coral', name: '코랄 레드', hex: '#E05A5A' },
    { id: 'gold', name: '랜턴 골드', hex: '#F2B14B' },
    { id: 'lavender', name: '라벤더', hex: '#A98BE0' },
    { id: 'cream', name: '크림 화이트', hex: '#F5E7CE' },
    { id: 'mint', name: '민트', hex: '#6CC3AC' },
    { id: 'navy', name: '네이비', hex: '#3E4E86' },
  ],
  pants: [
    { id: 'base', name: '기본', hex: 'base' },
    { id: 'denim', name: '데님', hex: '#4A6596' },
    { id: 'black', name: '블랙', hex: '#3A3646' },
    { id: 'beige', name: '베이지', hex: '#B79A74' },
    { id: 'wine', name: '와인', hex: '#7C3B52' },
    { id: 'olive', name: '올리브', hex: '#66693F' },
    { id: 'gray', name: '그레이', hex: '#7E7C8C' },
  ],
  shoes: [
    { id: 'base', name: '기본', hex: 'base' },
    { id: 'brown', name: '브라운', hex: '#7A4A35' },
    { id: 'mustard', name: '머스타드', hex: '#CF9038' },
    { id: 'red', name: '레드', hex: '#B8434F' },
    { id: 'white', name: '화이트', hex: '#DAD6E0' },
    { id: 'black', name: '블랙', hex: '#3B3645' },
    { id: 'mint', name: '민트', hex: '#5FAE9A' },
  ],
  skin: [
    { id: 'base', name: '기본', hex: 'base' },
    { id: 'fair', name: '밝은', hex: '#FBE0D0' },
    { id: 'warm', name: '따뜻한', hex: '#EDBE95' },
    { id: 'tan', name: '햇볕에 그을린', hex: '#CF9668' },
    { id: 'deep', name: '깊은', hex: '#94603F' },
  ],
  hat: [
    { id: 'base', name: '기본', hex: 'base' },
    { id: 'cream', name: '크림', hex: '#E6D3A8' },
    { id: 'lavender', name: '라벤더', hex: '#A97FD0' },
    { id: 'coral', name: '코랄', hex: '#DB5F5C' },
    { id: 'navy', name: '네이비', hex: '#44548C' },
    { id: 'mint', name: '민트', hex: '#62B39F' },
    { id: 'black', name: '블랙', hex: '#403B4C' },
  ],
}

export type HairStyle = PartyId | 'long' | 'bun'
export type OutfitStyle = PartyId | 'hanbok' | 'longpad'
export type Hat = 'none' | 'beanie' | 'beret' | 'party' | 'santa' | 'crown' | 'bunny' | 'cat' | 'headphone' | 'flower'
export type Prop = 'none' | 'lantern' | 'camera' | 'sparkler' | 'cocoa' | 'marshmallow' | 'gift_small' | 'lucky_bag'
export type Face = 'basic' | 'smile' | 'wink' | 'sleepy' | 'surprised' | 'star'
export type Effect = 'none' | 'sparkles' | 'hearts_notes' | 'confetti' | 'embers'

/** 꾸미기 설정. 색은 #rrggbb, 'base'는 그림 원래 색, 스카프의 'none'은 안 두름 */
export type Look = {
  hairStyle: HairStyle
  hairColor: string
  skinColor: string
  face: Face
  blush: boolean
  glasses: boolean
  outfitStyle: OutfitStyle
  outfitColor: string
  scarfColor: string
  pantsColor: string
  shoesColor: string
  hat: Hat
  hatColor: string
  prop: Prop
  effect: Effect
}

type Option<T> = { id: T; label: string }
export const HAIR_STYLES: Option<HairStyle>[] = [
  { id: 'p1', label: '삐죽 숏컷' },
  { id: 'p2', label: '가르마 펌' },
  { id: 'p3', label: '내추럴 단발' },
  { id: 'p4', label: '양갈래 땋기' },
  { id: 'long', label: '긴 생머리' },
  { id: 'bun', label: '똥머리' },
]
export const OUTFIT_STYLES: Option<OutfitStyle>[] = [
  { id: 'p1', label: '패딩 조끼' },
  { id: 'p2', label: '후드 코트' },
  { id: 'p3', label: '숏 자켓' },
  { id: 'p4', label: '꽈배기 니트' },
  { id: 'longpad', label: '롱패딩' },
  { id: 'hanbok', label: '설빔 한복' },
]
export const HAT_OPTIONS: Option<Hat>[] = [
  { id: 'none', label: '없음' },
  { id: 'beanie', label: '방울 비니' },
  { id: 'beret', label: '베레모' },
  { id: 'party', label: '파티 모자' },
  { id: 'santa', label: '산타 모자' },
  { id: 'crown', label: '왕관' },
  { id: 'bunny', label: '토끼 귀' },
  { id: 'cat', label: '고양이 귀' },
  { id: 'headphone', label: '헤드폰' },
  { id: 'flower', label: '꽃 화관' },
]
/** 색을 바꿀 수 있는 모자 */
export const TINTABLE_HATS: Hat[] = ['beanie', 'beret']
export const FACE_OPTIONS: Option<Face>[] = [
  { id: 'basic', label: '기본' },
  { id: 'smile', label: '눈웃음' },
  { id: 'wink', label: '윙크' },
  { id: 'sleepy', label: '졸린 눈' },
  { id: 'surprised', label: '깜짝' },
  { id: 'star', label: '반짝 눈' },
]
export const PROP_OPTIONS: Option<Prop>[] = [
  { id: 'none', label: '없음' },
  { id: 'lantern', label: '랜턴' },
  { id: 'camera', label: '카메라' },
  { id: 'sparkler', label: '스파클러' },
  { id: 'cocoa', label: '코코아' },
  { id: 'marshmallow', label: '마시멜로' },
  { id: 'gift_small', label: '선물 상자' },
  { id: 'lucky_bag', label: '복주머니' },
]
export const EFFECT_OPTIONS: Option<Effect>[] = [
  { id: 'none', label: '없음' },
  { id: 'sparkles', label: '반짝이' },
  { id: 'hearts_notes', label: '하트와 음표' },
  { id: 'confetti', label: '색종이' },
  { id: 'embers', label: '불꽃' },
]

export function isPartyId(v: unknown): v is PartyId {
  return typeof v === 'string' && (PARTY_IDS as string[]).includes(v)
}

export function partyInfo(id: PartyId) {
  return PARTY[id]
}

export function defaultLook(id: PartyId): Look {
  return { ...(PARTY[id].look as unknown as Look) }
}

const pick = <T>(arr: readonly T[]) => arr[Math.floor(Math.random() * arr.length)]

export function randomLook(): Look {
  return {
    hairStyle: pick(HAIR_STYLES).id,
    hairColor: pick(COLORS.hair).hex,
    skinColor: pick(COLORS.skin).hex,
    face: pick(FACE_OPTIONS).id,
    blush: Math.random() > 0.3,
    glasses: Math.random() > 0.65,
    outfitStyle: pick(OUTFIT_STYLES).id,
    outfitColor: pick(COLORS.outfit).hex,
    scarfColor: pick(COLORS.scarf).hex,
    pantsColor: pick(COLORS.pants).hex,
    shoesColor: pick(COLORS.shoes).hex,
    hat: pick(HAT_OPTIONS).id,
    hatColor: pick(COLORS.hat).hex,
    prop: pick(PROP_OPTIONS).id,
    effect: pick(EFFECT_OPTIONS).id,
  }
}

/** 저장된 값이 이상하거나 예전 버전이어도 그릴 수 있게 빈 곳은 기본값으로 채워요 */
export function normalizeLook(id: PartyId, raw: unknown): Look {
  const d = defaultLook(id)
  if (!raw || typeof raw !== 'object') return d
  const r = raw as Partial<Look>
  const hex = (v: unknown, fb: string) => (typeof v === 'string' && (/^#[0-9a-f]{6}$/i.test(v) || v === fb) ? v : fb)
  const one = <T>(opts: Option<T>[], v: unknown, fb: T) => (opts.some((o) => o.id === v) ? (v as T) : fb)
  const bool = (v: unknown, fb: boolean) => (typeof v === 'boolean' ? v : fb)
  // 예전 버전의 '모자 없음'은 캐릭터가 원래 쓴 모자를 뜻했어요
  const old = r.hairStyle === undefined
  return {
    hairStyle: one(HAIR_STYLES, r.hairStyle, id),
    hairColor: hex(r.hairColor, d.hairColor),
    skinColor: hex(r.skinColor, 'base'),
    face: one(FACE_OPTIONS, r.face, 'basic'),
    blush: bool(r.blush, d.blush),
    glasses: bool(r.glasses, d.glasses),
    outfitStyle: one(OUTFIT_STYLES, r.outfitStyle, id),
    outfitColor: hex(r.outfitColor, d.outfitColor),
    scarfColor: r.scarfColor === 'none' ? 'none' : hex(r.scarfColor, d.scarfColor),
    pantsColor: hex(r.pantsColor, 'base'),
    shoesColor: hex(r.shoesColor, 'base'),
    hat: old && r.hat === 'none' ? d.hat : one(HAT_OPTIONS, r.hat, d.hat),
    hatColor: hex(r.hatColor, 'base'),
    prop: one(PROP_OPTIONS, r.prop, d.prop),
    effect: one(EFFECT_OPTIONS, r.effect, 'none'),
  }
}

/** 같은 모습이면 같은 텍스처를 쓰도록 짧은 키 (효과는 따로 그려서 빼요) */
export function lookKey(look: Look) {
  const l = look
  return [l.hairStyle, l.hairColor, l.skinColor, l.face, +l.blush, +l.glasses, l.outfitStyle, l.outfitColor, l.scarfColor, l.pantsColor, l.shoesColor, l.hat, l.hatColor, l.prop]
    .join('_')
    .replace(/#/g, '')
}
