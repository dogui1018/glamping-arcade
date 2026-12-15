import * as Phaser from 'phaser'
import { SPEED } from './constants'
import { AVATAR_ORIGIN_Y, AVATAR_SCALE, facingFrom, idleFrame, makeNameTag, type Facing } from './actor'
import { AVATAR_FEET_Y } from '@/avatar/render'
import { AVATAR_FRAME_W, AVATAR_TEX_SCALE } from '@/avatar/texture'
import { gameStore } from './store'

/** 내 캐릭터: 조이스틱(또는 키보드)으로 움직이고, 창이 열려 있으면 멈춰요. */
export class LocalPlayer {
  sprite: Phaser.Types.Physics.Arcade.SpriteWithDynamicBody
  tag: Phaser.GameObjects.Text
  light?: Phaser.GameObjects.Light
  private facing: Facing = 'down'
  private keys?: Record<'up' | 'down' | 'left' | 'right' | 'w' | 'a' | 's' | 'd', Phaser.Input.Keyboard.Key>

  constructor(private scene: Phaser.Scene, private texKey: string, name: string, x: number, y: number, zoom: number) {
    this.sprite = scene.physics.add.sprite(x, y, texKey, idleFrame('down'))
    this.sprite.setOrigin(0.5, AVATAR_ORIGIN_Y).setScale(AVATAR_SCALE)
    // 발밑만 충돌하게 해서 나무와 텐트 앞을 자연스럽게 지나가요 (크기는 텍스처 픽셀 기준)
    const bw = 12 / AVATAR_SCALE
    const bh = 6 / AVATAR_SCALE
    this.sprite.body.setSize(bw, bh).setOffset((AVATAR_FRAME_W - bw) / 2, AVATAR_FEET_Y * AVATAR_TEX_SCALE - bh)
    this.sprite.setCollideWorldBounds(true)
    this.tag = makeNameTag(scene, name, zoom, true)

    const kb = scene.input.keyboard
    if (kb) {
      this.keys = kb.addKeys('UP,DOWN,LEFT,RIGHT,W,A,S,D') as never
      const k = this.keys as unknown as Record<string, Phaser.Input.Keyboard.Key>
      this.keys = { up: k.UP, down: k.DOWN, left: k.LEFT, right: k.RIGHT, w: k.W, a: k.A, s: k.S, d: k.D }
      kb.on('keydown-SPACE', () => gameStore.getState().pressA())
      kb.on('keydown-ENTER', () => gameStore.getState().pressA())
      kb.on('keydown-ESC', () => gameStore.getState().pressB())
      kb.on('keydown-X', () => gameStore.getState().pressB())
    }
  }

  update() {
    const st = gameStore.getState()
    let { x, y } = st.stick
    if (this.keys) {
      const k = this.keys
      const kx = (k.right.isDown || k.d.isDown ? 1 : 0) - (k.left.isDown || k.a.isDown ? 1 : 0)
      const ky = (k.down.isDown || k.s.isDown ? 1 : 0) - (k.up.isDown || k.w.isDown ? 1 : 0)
      if (kx || ky) {
        const len = Math.hypot(kx, ky)
        x = kx / len
        y = ky / len
      }
    }
    const blocked = st.openSpot !== null || st.stageClear
    if (blocked) x = y = 0

    this.sprite.setVelocity(x * SPEED, y * SPEED)
    const moving = Math.hypot(x, y) > 0.15
    if (moving) {
      this.facing = facingFrom(x, y, this.facing)
      this.sprite.anims.play(`${this.texKey}-walk-${this.facing}`, true)
    } else {
      this.sprite.anims.stop()
      this.sprite.setFrame(idleFrame(this.facing))
    }
    this.sprite.setDepth(this.sprite.y)
    this.tag.setPosition(this.sprite.x, this.sprite.y - 32)
    this.light?.setPosition(this.sprite.x, this.sprite.y - 4)
  }
}

/** 화면 높이에 맞는 정수배 확대 (픽셀이 뭉개지지 않게) */
export function pixelZoom(scene: Phaser.Scene) {
  return Phaser.Math.Clamp(Math.floor(scene.scale.height / 150), 2, 4)
}
