import { PARTY_DATA } from './partyData'

/** 4인 파티 자리 (디자인 시트의 남2·여2). 머리 모양과 옷도 이 번호로 서로 바꿔 입어요. */
export type PartyId = keyof typeof PARTY_DATA.chars
export const PARTY_IDS = Object.keys(PARTY_DATA.chars) as PartyId[]

export type Hat = 'none' | keyof typeof PARTY_DATA.hats | 'party'
export type Prop = 'none' | 'lantern' | 'camera' | 'sparkler' | 'cocoa' | 'marshmallow' | 'gift_small' | 'lucky_bag'
export type Face = 'basic' | 'smile' | 'wink' | 'sleepy' | 'surprised' | 'star'
export type Effect = 'none' | 'sparkles' | 'hearts_notes' | 'confetti' | 'embers'

/** 꾸미기 설정. 색은 #rrggbb, 'base'는 그림 원래 색, 스카프의 'none'은 안 두름 */
export type Look = {
  hairStyle: PartyId
  hairColor: string
  skinColor: string
  face: Face
  blush: boolean
  glasses: boolean
  outfitStyle: PartyId
  outfitColor: string
  /** 스카프가 그려진 옷(p3)은 'none'이어도 원래 색으로 보여요 */
  scarfColor: string
  pantsColor: string
  shoesColor: string
  hat: Hat
  hatColor: string
  prop: Prop
  effect: Effect
}

type Option<T> = { id: T; label: string }
export const HAIR_STYLES: Option<PartyId>[] = PARTY_IDS.map((id) => ({ id, label: PARTY_DATA.chars[id].hair }))
export const OUTFIT_STYLES: Option<PartyId>[] = PARTY_IDS.map((id) => ({ id, label: PARTY_DATA.chars[id].outfit }))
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
export const COLORS = PARTY_DATA.colors

export function isPartyId(v: unknown): v is PartyId {
  return typeof v === 'string' && (PARTY_IDS as string[]).includes(v)
}

export function partyInfo(id: PartyId) {
  return PARTY_DATA.chars[id]
}

export function defaultLook(id: PartyId): Look {
  return { ...(PARTY_DATA.chars[id].look as unknown as Look) }
}

const pick = <T>(arr: readonly T[]) => arr[Math.floor(Math.random() * arr.length)]

export function randomLook(): Look {
  return {
    hairStyle: pick(PARTY_IDS),
    hairColor: pick(COLORS.hair).hex,
    skinColor: pick(COLORS.skin).hex,
    face: pick(FACE_OPTIONS).id,
    blush: Math.random() > 0.3,
    glasses: Math.random() > 0.65,
    outfitStyle: pick(PARTY_IDS),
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
    hairStyle: isPartyId(r.hairStyle) ? r.hairStyle : id,
    hairColor: hex(r.hairColor, d.hairColor),
    skinColor: hex(r.skinColor, 'base'),
    face: one(FACE_OPTIONS, r.face, 'basic'),
    blush: bool(r.blush, d.blush),
    glasses: bool(r.glasses, d.glasses),
    outfitStyle: isPartyId(r.outfitStyle) ? r.outfitStyle : id,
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
