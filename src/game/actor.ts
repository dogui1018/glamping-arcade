import * as Phaser from 'phaser'
import { CHAR_W } from './constants'
import { AVATAR_FEET_Y, AVATAR_W } from '@/avatar/render'
import { AVATAR_FRAME_H, AVATAR_FRAME_W, AVATAR_TEX_SCALE } from '@/avatar/texture'

export type Facing = 'down' | 'left' | 'right' | 'up'
const FACING_ORDER: Facing[] = ['down', 'left', 'right', 'up']

/** 텍스처 → 맵에 보이는 크기 */
export const AVATAR_SCALE = CHAR_W / AVATAR_W / AVATAR_TEX_SCALE
export const AVATAR_ORIGIN_Y = (AVATAR_FEET_Y * AVATAR_TEX_SCALE) / AVATAR_FRAME_H

/** 아바타 이미지를 스프라이트시트 텍스처와 걷기 애니메이션으로 한 번만 등록해요. */
export function ensureAvatar(scene: Phaser.Scene, key: string, img: HTMLImageElement) {
  if (!scene.textures.exists(key)) {
    scene.textures.addSpriteSheet(key, img, { frameWidth: AVATAR_FRAME_W, frameHeight: AVATAR_FRAME_H })
  }
  FACING_ORDER.forEach((f, i) => {
    const base = i * 3
    const anim = `${key}-walk-${f}`
    if (!scene.anims.exists(anim)) {
      scene.anims.create({ key: anim, frames: scene.anims.generateFrameNumbers(key, { frames: [base + 1, base, base + 2, base] }), frameRate: 8, repeat: -1 })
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
