import * as Phaser from 'phaser'
import { DM } from './dmManifest'

export type Facing = 'down' | 'left' | 'right' | 'up'
const FACING_ORDER: Facing[] = ['down', 'left', 'right', 'up']

export type CharId = keyof typeof DM.chars
export const CHAR_IDS = Object.keys(DM.chars) as CharId[]

/** 그림은 게임 크기의 2배 해상도로 만들어 두고 절반으로 줄여서 그려요 */
export const ART_SCALE = 1 / DM.map.res

export function charMeta(key: string) {
  return DM.chars[key as CharId] ?? DM.chars[CHAR_IDS[0]]
}

export function charUrl(key: string) {
  return `/game/dm/char_${key}.png`
}

/** 캐릭터 시트: 정면, 왼쪽, 오른쪽, 뒷면 순서로 [서기, 걸음A, 걸음B] 3칸씩 */
export function loadCharacter(scene: Phaser.Scene, key: string) {
  const m = charMeta(key)
  scene.load.spritesheet(key, charUrl(key), { frameWidth: m.frameW, frameHeight: m.frameH })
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
export const TAG_OFFSET_Y = 52

/** 닉네임 이름표. 카메라 확대와 상관없이 글자가 선명하게 보이도록 해상도를 올려요. */
export function makeNameTag(scene: Phaser.Scene, name: string, zoom: number, mine: boolean) {
  const family = getComputedStyle(document.body).getPropertyValue('--font-galmuri11').trim() || 'monospace'
  return scene.add
    .text(0, 0, name, {
      fontFamily: family,
      fontSize: '11px',
      color: mine ? '#FFD15C' : '#F4E9D2',
      backgroundColor: 'rgba(20,18,43,0.75)',
      padding: { x: 3, y: 1 },
      resolution: zoom * (window.devicePixelRatio || 1),
    })
    .setOrigin(0.5, 1)
    .setScale(1 / zoom)
    .setDepth(10_000)
}
