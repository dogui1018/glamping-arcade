import { CHIBI } from './chibiManifest'
import type { AvatarConfig, Facing } from './types'

/**
 * 치비 파츠를 겹쳐서 한 장으로 굽는 곳.
 * 그림: "Build a character [REWORKED]" by MaelleMarylloup (itch.io). 파츠는 scripts/prepare_chibi.py로 준비해요.
 */
const BASE = '/game/chibi'
export const PART_W = CHIBI.frame.w
export const PART_H = CHIBI.frame.h
/** 걷기 기울기 때문에 양옆에 여백을 둬요 */
export const PAD = 16
export const FRAME_W = PART_W + PAD * 2
export const FRAME_H = PART_H
export const FEET_Y = CHIBI.feetY
export const SHEET_FACINGS: Facing[] = ['down', 'left', 'right', 'up']

const cache = new Map<string, Promise<HTMLImageElement>>()
function img(src: string) {
  let p = cache.get(src)
  if (!p) {
    p = new Promise((resolve, reject) => {
      const el = new Image()
      el.onload = () => resolve(el)
      el.onerror = () => reject(new Error(`파츠를 불러오지 못했어요: ${src}`))
      el.src = src
    })
    cache.set(src, p)
  }
  return p
}

/** 그리는 순서 (뒤 → 앞) */
export function layerPaths(a: AvatarConfig) {
  const c = a.hairColor
  const layers = [`hairBack/${a.hair}${c}`, `skin/${a.skin}`, `shoes/${a.shoes}`]
  if (a.dress) layers.push(`dress/${a.dress}`)
  else layers.push(`bottom/${a.bottom}`, `top/${a.top}`)
  layers.push(`pupil/${a.pupil}`, `lash/${a.lash}`, `brow/${a.brow}`, `mouth/${a.mouth}`, `hair/${a.hair}${c}`)
  if (a.bonus) layers.push(`bonus/${a.bonus}${c}`)
  layers.push(`bangs/${a.bangs}${c}`)
  return layers.map((l) => `${BASE}/${l}.png`)
}

/** 파츠를 합친 한 장 (PART_W x PART_H) */
export async function composeAvatar(a: AvatarConfig): Promise<HTMLCanvasElement> {
  const parts = await Promise.all(layerPaths(a).map(img))
  const canvas = document.createElement('canvas')
  canvas.width = PART_W
  canvas.height = PART_H
  const ctx = canvas.getContext('2d')!
  for (const p of parts) ctx.drawImage(p, 0, 0, PART_W, PART_H)
  return canvas
}

/**
 * 게임용 걷기 시트: 아래/왼/오른/위 x (서기, 걸음A, 걸음B) = 12프레임.
 * 이 에셋은 정면(3/4) 그림 한 장뿐이라, 걸음은 발을 축으로 살짝 기울이고 통통 튀는 걸로 표현해요.
 * 왼쪽은 좌우 반전, 위쪽은 정면 그대로 써요.
 */
export async function avatarSheetImage(a: AvatarConfig): Promise<HTMLImageElement> {
  const one = await composeAvatar(a)
  const sheet = document.createElement('canvas')
  sheet.width = FRAME_W * 12
  sheet.height = FRAME_H
  const ctx = sheet.getContext('2d')!
  const feetX = PAD + PART_W / 2
  const feetY = FRAME_H * FEET_Y
  SHEET_FACINGS.forEach((f, fi) => {
    ;([0, 1, 2] as const).forEach((step, si) => {
      const ox = (fi * 3 + si) * FRAME_W
      ctx.save()
      ctx.translate(ox + feetX, feetY)
      if (step) ctx.translate(0, -4)
      ctx.rotate(((step === 1 ? -4 : step === 2 ? 4 : 0) * Math.PI) / 180)
      if (f === 'left') ctx.scale(-1, 1)
      ctx.drawImage(one, -PART_W / 2, -feetY)
      ctx.restore()
    })
  })
  return loadImage(sheet.toDataURL('image/png'))
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image()
    el.onload = () => resolve(el)
    el.onerror = reject
    el.src = src
  })
}
