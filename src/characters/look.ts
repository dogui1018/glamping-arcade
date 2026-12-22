import { PARTY_DATA } from './partyData'

/** 4인 파티 자리 (디자인 시트의 남2·여2) */
export type PartyId = keyof typeof PARTY_DATA.chars
export const PARTY_IDS = Object.keys(PARTY_DATA.chars) as PartyId[]

export type Hat = 'none' | 'party'
export type Prop = 'none' | 'lantern' | 'camera' | 'sparkler' | 'cocoa'

/** 꾸미기 설정 (Stitch '4인 파티 커스터마이징' 시안의 항목) */
export type Look = {
  hairColor: string
  outfitColor: string
  /** 'none'이면 캐릭터 원래 모습 (스카프가 그려진 캐릭터는 원래 색) */
  scarfColor: string
  hat: Hat
  glasses: boolean
  blush: boolean
  prop: Prop
}

export const HAT_OPTIONS: { id: Hat; label: string }[] = [
  { id: 'none', label: '기본 모자' },
  { id: 'party', label: '2027 파티모자' },
]

export const PROP_OPTIONS: { id: Prop; label: string }[] = [
  { id: 'none', label: '없음' },
  { id: 'lantern', label: '따뜻한 랜턴' },
  { id: 'camera', label: '레트로 카메라' },
  { id: 'sparkler', label: '2027 스파클러' },
  { id: 'cocoa', label: '마시멜로 코코아' },
]

export const { hairColors: HAIR_COLORS, outfitColors: OUTFIT_COLORS, scarfColors: SCARF_COLORS } = PARTY_DATA

export function isPartyId(v: unknown): v is PartyId {
  return typeof v === 'string' && (PARTY_IDS as string[]).includes(v)
}

export function partyInfo(id: PartyId) {
  return PARTY_DATA.chars[id]
}

export function defaultLook(id: PartyId): Look {
  return { ...(PARTY_DATA.chars[id].look as unknown as Look) }
}

const pick = <T,>(arr: readonly T[]) => arr[Math.floor(Math.random() * arr.length)]

export function randomLook(): Look {
  return {
    hairColor: pick(HAIR_COLORS).hex,
    outfitColor: pick(OUTFIT_COLORS).hex,
    scarfColor: pick(SCARF_COLORS).hex,
    hat: pick(HAT_OPTIONS).id,
    glasses: Math.random() > 0.6,
    blush: Math.random() > 0.3,
    prop: pick(PROP_OPTIONS).id,
  }
}

/** 저장된 값이 이상해도 그릴 수 있게 빈 곳은 기본값으로 채워요 */
export function normalizeLook(id: PartyId, raw: unknown): Look {
  const d = defaultLook(id)
  if (!raw || typeof raw !== 'object') return d
  const r = raw as Partial<Look>
  const hex = (v: unknown, fb: string) => (typeof v === 'string' && (/^#[0-9a-f]{6}$/i.test(v) || v === 'none') ? v : fb)
  return {
    hairColor: hex(r.hairColor, d.hairColor),
    outfitColor: hex(r.outfitColor, d.outfitColor),
    scarfColor: hex(r.scarfColor, d.scarfColor),
    hat: HAT_OPTIONS.some((h) => h.id === r.hat) ? (r.hat as Hat) : d.hat,
    glasses: typeof r.glasses === 'boolean' ? r.glasses : d.glasses,
    blush: typeof r.blush === 'boolean' ? r.blush : d.blush,
    prop: PROP_OPTIONS.some((p) => p.id === r.prop) ? (r.prop as Prop) : d.prop,
  }
}

/** 같은 설정이면 같은 텍스처를 쓰도록 짧은 키 */
export function lookKey(id: PartyId, look: Look) {
  return [id, look.hairColor, look.outfitColor, look.scarfColor, look.hat, +look.glasses, +look.blush, look.prop].join('_').replace(/#/g, '')
}
