import type { AvatarConfig, Accessory, Brows, Eyes, HairStyle, Hat, Mouth, Skin, Top } from './types'

/** 꾸미기 화면에 보여줄 선택지와 한국어 이름 */
export const SKINS: Record<Skin, { label: string; base: string; shade: string }> = {
  porcelain: { label: '아주 밝게', base: '#ffe9d8', shade: '#f3c9ad' },
  light: { label: '밝게', base: '#ffdcbf', shade: '#efb894' },
  medium: { label: '중간', base: '#f1c095', shade: '#d89a6c' },
  tan: { label: '구릿빛', base: '#d49866', shade: '#b4774a' },
  deep: { label: '진하게', base: '#966141', shade: '#74472d' },
}

export const HAIR_STYLES: Record<HairStyle, string> = {
  short: '짧은 머리',
  part: '가르마',
  twoblock: '투블럭',
  bob: '단발',
  long: '긴 머리',
  ponytail: '포니테일',
  bun: '똥머리',
  curly: '곱슬',
}
export const EYES: Record<Eyes, string> = { round: '동글', sharp: '날카롭게', sleepy: '졸린', smile: '웃는 눈' }
export const BROWS: Record<Brows, string> = { soft: '부드럽게', straight: '일자', raised: '올라간' }
export const MOUTHS: Record<Mouth, string> = { smile: '미소', laugh: '활짝', grin: '이빨 웃음', cat: '고양이', o: '오' }
export const HATS: Record<Hat, string> = { none: '없음', beanie: '비니', cap: '캡', bearHood: '곰 후드', bunnyHood: '토끼 후드' }
export const ACCESSORIES: Record<Accessory, string> = { none: '없음', glasses: '안경', sunglasses: '선글라스', earmuffs: '귀마개' }
export const TOPS: Record<Top, string> = { puffer: '패딩', hoodie: '후드티', knit: '니트', coat: '코트' }

export const HAIR_COLORS = ['#1d1612', '#3b2418', '#6b4128', '#a46a3c', '#d9b27a', '#f1e2c6', '#b5452e', '#5a6fd6', '#c86fb4', '#8a8f9c']
export const EYE_COLORS = ['#2b2238', '#5a3a26', '#2f6b8f', '#3e7a4a', '#7a4ad0', '#b5452e']
export const CLOTH_COLORS = ['#ff7a3d', '#ff4d6d', '#ffcf4d', '#3fae72', '#3b5bc4', '#7a4ad0', '#f4ecdc', '#98a3b8', '#2e3456', '#2b2b3a', '#6b4a32', '#5b8a42']

export const DEFAULT_AVATAR: AvatarConfig = {
  skin: 'medium',
  hairStyle: 'short',
  hairColor: '#3b2418',
  eyes: 'round',
  eyeColor: '#5a3a26',
  brows: 'soft',
  mouth: 'smile',
  hat: 'none',
  hatColor: '#c8413a',
  accessory: 'none',
  accessoryColor: '#2b2238',
  top: 'puffer',
  topColor: '#ff7a3d',
  pantsColor: '#2e3456',
  shoesColor: '#6b4a32',
  scarfColor: '',
}

/** 시드가 같으면 항상 같은 랜덤 아바타 (가짜 친구, '랜덤' 버튼) */
export function randomAvatar(seed = Math.random() * 1e9): AvatarConfig {
  let s = Math.floor(seed) % 2147483647 || 1
  const r = () => ((s = (s * 48271) % 2147483647) / 2147483647)
  const pick = <T,>(xs: readonly T[]) => xs[Math.floor(r() * xs.length)]
  const keys = <T extends string>(o: Record<T, unknown>) => Object.keys(o) as T[]
  return {
    skin: pick(keys(SKINS)),
    hairStyle: pick(keys(HAIR_STYLES)),
    hairColor: pick(HAIR_COLORS),
    eyes: pick(keys(EYES)),
    eyeColor: pick(EYE_COLORS),
    brows: pick(keys(BROWS)),
    mouth: pick(keys(MOUTHS)),
    hat: r() < 0.5 ? 'none' : pick(keys(HATS)),
    hatColor: pick(CLOTH_COLORS),
    accessory: r() < 0.6 ? 'none' : pick(keys(ACCESSORIES)),
    accessoryColor: pick(['#2b2238', '#c8413a', '#f4ecdc', '#3b5bc4']),
    top: pick(keys(TOPS)),
    topColor: pick(CLOTH_COLORS),
    pantsColor: pick(['#2e3456', '#2b2b3a', '#6b4a32', '#3b5bc4', '#98a3b8']),
    shoesColor: pick(['#6b4a32', '#2b2b3a', '#f4ecdc', '#ff4d6d', '#ffcf4d']),
    scarfColor: r() < 0.5 ? '' : pick(CLOTH_COLORS),
  }
}

/** 텍스처 캐시 키 */
export function avatarKey(a: AvatarConfig) {
  const s = JSON.stringify(a)
  let h = 0
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0
  return `avatar-${(h >>> 0).toString(36)}`
}
