import * as Phaser from 'phaser'
import { CHAR_H } from './constants'

export type Facing = 'down' | 'left' | 'right' | 'up'
const FACING_ORDER: readonly Facing[] = ['down', 'left', 'right', 'up']

/** 캐릭터 시트 정보 (브라우저에서 꾸미기대로 그린 시트, createGame이 등록해요) */
export type CharMeta = { frameW: number; frameH: number; feetY: number; /** 텍스처 → 월드 배율 */ scale: number }
const metas = new Map<string, CharMeta>()

export function setCharMeta(key: string, m: Omit<CharMeta, 'scale'> & { bodyH: number }) {
  metas.set(key, { frameW: m.frameW, frameH: m.frameH, feetY: m.feetY, scale: CHAR_H / m.bodyH })
}

export function charMeta(key: string): CharMeta {
  return metas.get(key) ?? { frameW: 64, frameH: 96, feetY: 0.95, scale: 0.3 }
}

/** 시트(캔버스)를 텍스처로 한 번만 등록해요. 칸 순서: 정면, 왼쪽, 오른쪽, 뒤 × [서기, 걸음A, 걸음B] */
export function addCharacterTexture(scene: Phaser.Scene, key: string, sheet: HTMLCanvasElement) {
  if (scene.textures.exists(key)) return
  const m = charMeta(key)
  scene.textures.addSpriteSheet(key, sheet as unknown as HTMLImageElement, { frameWidth: m.frameW, frameHeight: m.frameH })
}

export function ensureAnims(scene: Phaser.Scene, key: string) {
  FACING_ORDER.forEach((f, i) => {
    const base = i * 3
    const anim = `${key}-walk-${f}`
    if (!scene.anims.exists(anim)) {
      scene.anims.create({ key: anim, frames: scene.anims.generateFrameNumbers(key, { frames: [base + 1, base, base + 2, base] }), frameRate: 6, repeat: -1 })
    }
  })
}

export function idleFrame(facing: Facing) {
  return FACING_ORDER.indexOf(facing) * 3
}

export function facingFrom(dx: number, dy: number, prev: Facing): Facing {
  if (Math.abs(dx) < 0.01 && Math.abs(dy) < 0.01) return prev
  return Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down'
}

/** 캐릭터 머리 위 (이름표 자리) */
export const TAG_OFFSET_Y = CHAR_H + 5

/** 닉네임 이름표. 카메라 확대와 상관없이 글자가 선명하게 보이도록 해상도를 올려요. */
export function makeNameTag(scene: Phaser.Scene, name: string, zoom: number, mine: boolean) {
  const family = "'Noto Sans KR', sans-serif"
  return scene.add
    .text(0, 0, name, {
      fontFamily: family,
      fontSize: '10px',
      color: mine ? '#FFD15C' : '#F4E9D2',
      backgroundColor: 'rgba(20,18,43,0.75)',
      padding: { x: 3, y: 1 },
      resolution: zoom * (window.devicePixelRatio || 1),
    })
    .setOrigin(0.5, 1)
    .setScale(1 / zoom)
    .setDepth(10_000)
}
