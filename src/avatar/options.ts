import { CHIBI } from './chibiManifest'
import type { AvatarConfig } from './types'

export const DEFAULT_AVATAR: AvatarConfig = {
  skin: 2,
  hair: 5,
  bangs: 2,
  bonus: 0,
  hairColor: '',
  pupil: 3,
  lash: 1,
  brow: 4,
  mouth: 3,
  dress: 0,
  top: 12,
  bottom: 1,
  shoes: 1,
}

/** 시드가 같으면 항상 같은 랜덤 아바타 (가짜 친구, '랜덤' 버튼) */
export function randomAvatar(seed = Math.random() * 1e9): AvatarConfig {
  let s = Math.floor(seed) % 2147483647 || 1
  const r = () => (s = (s * 48271) % 2147483647) / 2147483647
  const pick = <T,>(xs: readonly T[]) => xs[Math.floor(r() * xs.length)]
  const useDress = r() < 0.25
  return {
    skin: pick(CHIBI.skin),
    hair: pick(CHIBI.hair),
    bangs: pick(CHIBI.bangs),
    bonus: r() < 0.25 ? pick(CHIBI.bonus) : 0,
    hairColor: pick(CHIBI.hairColors).suffix,
    pupil: pick(CHIBI.pupil),
    lash: pick(CHIBI.lash),
    brow: pick(CHIBI.brow),
    mouth: pick(CHIBI.mouth),
    dress: useDress ? pick(CHIBI.dress) : 0,
    top: pick(CHIBI.top),
    bottom: pick(CHIBI.bottom),
    shoes: pick(CHIBI.shoes),
  }
}

/** 텍스처 캐시 키 */
export function avatarKey(a: AvatarConfig) {
  const s = JSON.stringify(a)
  let h = 0
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0
  return `avatar-${(h >>> 0).toString(36)}`
}

/** 예전(벡터) 설정이 저장돼 있으면 기본값으로 바꿔요 */
export function normalizeAvatar(a: unknown): AvatarConfig {
  const v = a as Partial<AvatarConfig> | null
  if (!v || typeof v.skin !== 'number' || typeof v.hair !== 'number') return DEFAULT_AVATAR
  return { ...DEFAULT_AVATAR, ...v }
}
