import * as Phaser from 'phaser'
import { SPEED, VIEW_H } from './constants'
import { TAG_OFFSET_Y, charMeta, facingFrom, idleFrame, labelScale, makeEffect, makeFootMark, makeNameTag, type Facing } from './actor'
import { gameStore } from './store'

/** 내 캐릭터: 조이스틱(또는 키보드)으로 움직이고, 창이 열려 있으면 멈춰요. */
export class LocalPlayer {
  sprite: Phaser.Types.Physics.Arcade.SpriteWithDynamicBody
  tag: Phaser.GameObjects.Text
  private foot: Phaser.GameObjects.Graphics
  private fx?: Phaser.GameObjects.Image
  light?: Phaser.GameObjects.Light
  private facing: Facing = 'down'
  /** 발이 설 수 있는 곳인지 (없으면 물리 충돌만) */
  canWalk?: (x: number, y: number) => boolean
  private keys?: Record<'up' | 'down' | 'left' | 'right' | 'w' | 'a' | 's' | 'd', Phaser.Input.Keyboard.Key>

  constructor(
    private scene: Phaser.Scene,
    private texKey: string,
    name: string,
    x: number,
    y: number,
    zoom: number,
    effect = 'none',
  ) {
    this.sprite = scene.physics.add.sprite(x, y, texKey, idleFrame('down'))
    const m = charMeta(texKey)
    this.sprite.setOrigin(0.5, m.feetY).setScale(m.scale)
    // 발밑만 충돌하게 해서 나무와 텐트 앞을 자연스럽게 지나가요 (크기는 텍스처 픽셀 기준)
    const bw = 9 / m.scale
    const bh = 4 / m.scale
    this.sprite.body.setSize(bw, bh).setOffset((m.frameW - bw) / 2, m.feetY * m.frameH - bh)
    this.sprite.setCollideWorldBounds(true)
    this.tag = makeNameTag(scene, name, zoom, true)
    this.foot = makeFootMark(scene, true)
    this.fx = makeEffect(scene, effect)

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

  setZoom(zoom: number) {
    this.tag.setScale(labelScale(zoom))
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
    // 대각선 없이 상하좌우로만: 더 많이 기운 축 하나만 남겨요 (세기는 유지)
    if (Math.abs(x) >= Math.abs(y)) y = 0
    else x = 0

    let vx = x * SPEED
    let vy = y * SPEED
    // 걸을 수 있는 곳 지도: 다음 걸음의 발 양끝이 막히면 그 방향으로는 멈춰요
    if (this.canWalk && (vx || vy)) {
      const dt = this.scene.game.loop.delta / 1000
      const { x: px, y: py } = this.sprite
      const ok = (fx: number, fy: number) => this.canWalk!(fx - 3, fy) && this.canWalk!(fx + 3, fy)
      if (vx && !ok(px + vx * dt + Math.sign(vx), py)) vx = 0
      if (vy && !ok(px, py + vy * dt + Math.sign(vy))) vy = 0
    }
    this.sprite.setVelocity(vx, vy)
    const moving = Math.hypot(x, y) > 0.15
    if (moving) {
      this.facing = facingFrom(x, y, this.facing)
      this.sprite.anims.play(`${this.texKey}-walk-${this.facing}`, true)
      // 조이스틱을 살짝 밀면 발도 천천히
      this.sprite.anims.timeScale = Math.max(0.5, Math.hypot(x, y))
    } else {
      this.sprite.anims.stop()
      this.sprite.setFrame(idleFrame(this.facing))
    }
    this.sprite.setDepth(this.sprite.y)
    this.tag.setPosition(this.sprite.x, this.sprite.y - TAG_OFFSET_Y)
    this.foot.setPosition(this.sprite.x, this.sprite.y)
    this.fx?.setPosition(this.sprite.x, this.sprite.y - 15).setDepth(this.sprite.y + 0.5)
    this.light?.setPosition(this.sprite.x, this.sprite.y - 4)
  }
}

/** 화면 높이에 맞는 정수배 확대 (픽셀이 뭉개지지 않게) */
export function pixelZoom(scene: Phaser.Scene) {
  return Phaser.Math.Clamp(Math.floor(scene.scale.height / 150), 2, 4)
}

/** 맵이 화면을 빈틈없이 채우는 확대. 남는 쪽은 캐릭터를 따라 조금씩 움직여요. */
export function coverZoom(scene: Phaser.Scene, worldW: number, worldH: number) {
  return Math.max(scene.scale.width / worldW, scene.scale.height / worldH)
}

/** ZEP처럼 캐릭터를 따라다니는 확대: 세로로 VIEW_H만큼 보이고, 아주 넓은 화면도 맵 밖은 안 보여요. */
export function followZoom(scene: Phaser.Scene, worldW: number, worldH: number) {
  return Math.max(scene.scale.height / (scene.scale.height < 500 ? VIEW_H.phone : VIEW_H.desktop), coverZoom(scene, worldW, worldH))
}
