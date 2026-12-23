import * as Phaser from 'phaser'
import { CHAR_H } from './constants'
import { FRAMES } from '@/characters/compose'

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

/** 시트(캔버스)를 텍스처로 한 번만 등록해요. 줄 = 정면, 왼쪽, 오른쪽, 뒤 / 칸 = 서기 1 + 걷기 8 */
export function addCharacterTexture(scene: Phaser.Scene, key: string, sheet: HTMLCanvasElement) {
  if (scene.textures.exists(key)) return
  const m = charMeta(key)
  scene.textures.addSpriteSheet(key, sheet as unknown as HTMLImageElement, { frameWidth: m.frameW, frameHeight: m.frameH })
}

export function ensureAnims(scene: Phaser.Scene, key: string) {
  FACING_ORDER.forEach((f, i) => {
    const base = i * FRAMES
    const anim = `${key}-walk-${f}`
    if (!scene.anims.exists(anim)) {
      scene.anims.create({ key: anim, frames: scene.anims.generateFrameNumbers(key, { start: base + 1, end: base + FRAMES - 1 }), frameRate: 14, repeat: -1 })
    }
  })
}

export function idleFrame(facing: Facing) {
  return FACING_ORDER.indexOf(facing) * FRAMES
}

export function facingFrom(dx: number, dy: number, prev: Facing): Facing {
  if (Math.abs(dx) < 0.01 && Math.abs(dy) < 0.01) return prev
  return Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down'
}

/** 캐릭터 머리 위 (이름표 자리) */
export const TAG_OFFSET_Y = CHAR_H + 5

/** 맵 위 글자 크기(화면 px): 큰 화면에서는 같이 커져요 */
const LABEL_BASE = 20
export function labelScale(zoom: number, size = 1) {
  return (Math.min(18, Math.max(10, zoom * 2.6)) * size) / LABEL_BASE / zoom
}

/** 카메라 확대와 상관없이 선명한 글자. 화면 크기가 바뀌면 setScale(labelScale(zoom))로 맞춰요. */
export function makeLabel(scene: Phaser.Scene, text: string, zoom: number, style: Phaser.Types.GameObjects.Text.TextStyle = {}) {
  return scene.add
    .text(0, 0, text, {
      fontFamily: "'Noto Sans KR', sans-serif",
      fontSize: `${LABEL_BASE}px`,
      fontStyle: 'bold',
      color: '#F4E9D2',
      backgroundColor: 'rgba(20,18,43,0.78)',
      padding: { x: 7, y: 3 },
      resolution: window.devicePixelRatio || 1,
      ...style,
    })
    .setOrigin(0.5, 1)
    .setScale(labelScale(zoom))
}

/** 닉네임 이름표. 내 것은 금색 바탕이라 한눈에 보여요. */
export function makeNameTag(scene: Phaser.Scene, name: string, zoom: number, mine: boolean) {
  return makeLabel(scene, mine ? `▼ ${name}` : name, zoom, mine ? { color: '#3A2208', backgroundColor: '#FFC55C' } : {}).setDepth(10_000 + (mine ? 1 : 0))
}

/** 발밑 그림자. 내 캐릭터는 금색 고리가 더 있어요. */
export function makeFootMark(scene: Phaser.Scene, mine: boolean) {
  const g = scene.add.graphics()
  g.fillStyle(0x0c0a1e, 0.4).fillEllipse(0, 0, 13, 5)
  if (mine) g.lineStyle(1, 0xffc55c, 0.95).strokeEllipse(0, 0, 17, 7.5)
  return g.setDepth(-5)
}

/** 캐릭터 둘레 효과 (반짝이, 하트, 색종이, 불꽃) */
export function makeEffect(scene: Phaser.Scene, effect: string) {
  const key = `fx_${effect}`
  if (effect === 'none' || !scene.textures.exists(key)) return undefined
  const img = scene.add.image(0, 0, key)
  img.setScale(30 / img.width)
  scene.tweens.add({ targets: img, alpha: { from: 0.95, to: 0.35 }, angle: { from: -4, to: 4 }, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.inOut' })
  return img
}
