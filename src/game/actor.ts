import * as Phaser from 'phaser'
import { FRAMES_PER_CHAR } from './constants'

export type Facing = 'down' | 'left' | 'right' | 'up'
const FACING_ORDER: Facing[] = ['down', 'left', 'right', 'up']

/** 캐릭터 시트(characters.png)에서 캐릭터별 걷기 애니메이션을 한 번만 만들어요. */
export function ensureCharacterAnims(scene: Phaser.Scene, charIndex: number) {
  FACING_ORDER.forEach((f, i) => {
    const base = charIndex * FRAMES_PER_CHAR + i * 3
    const key = `c${charIndex}-walk-${f}`
    if (!scene.anims.exists(key)) {
      scene.anims.create({
        key,
        frames: scene.anims.generateFrameNumbers('characters', { frames: [base + 1, base, base + 2, base] }),
        frameRate: 8,
        repeat: -1,
      })
    }
  })
}

export function idleFrame(charIndex: number, facing: Facing) {
  return charIndex * FRAMES_PER_CHAR + FACING_ORDER.indexOf(facing) * 3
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
