import * as Phaser from 'phaser'
import { TILE } from './constants'
import { ensureCharacterAnims, facingFrom, idleFrame, makeNameTag, type Facing } from './actor'

/**
 * 프로토타입용 가짜 친구. 산책로 위 지점을 오가요.
 * M2에서 Supabase Realtime으로 받은 위치를 같은 방식(목표 지점으로 보간)으로 그려요.
 */
export class RemoteActor {
  sprite: Phaser.GameObjects.Sprite
  tag: Phaser.GameObjects.Text
  private target = new Phaser.Math.Vector2()
  private facing: Facing = 'down'

  constructor(private scene: Phaser.Scene, public charIndex: number, name: string, x: number, y: number, zoom: number) {
    ensureCharacterAnims(scene, charIndex)
    this.sprite = scene.add.sprite(x, y, 'characters', idleFrame(charIndex, 'down')).setOrigin(0.5, 30 / 32)
    this.tag = makeNameTag(scene, name, zoom, false)
    this.target.set(x, y)
  }

  /** 네트워크에서 받은 위치를 목표로 둬요 */
  setTarget(x: number, y: number) {
    this.target.set(x, y)
  }

  update(dt: number) {
    const s = this.sprite
    const dx = this.target.x - s.x
    const dy = this.target.y - s.y
    const dist = Math.hypot(dx, dy)
    const step = 64 * dt
    if (dist > 1) {
      const k = Math.min(1, step / dist)
      s.x += dx * k
      s.y += dy * k
      this.facing = facingFrom(dx, dy, this.facing)
      s.anims.play(`c${this.charIndex}-walk-${this.facing}`, true)
    } else {
      s.anims.stop()
      s.setFrame(idleFrame(this.charIndex, this.facing))
    }
    s.setDepth(s.y)
    this.tag.setPosition(s.x, s.y - 32)
  }
}

const WAYPOINTS = [
  [20, 12], [12, 11], [9, 9], [9, 11], [27, 11], [31, 9], [31, 11], [20, 13], [9, 15], [9, 13], [30, 13], [34, 16], [34, 13],
].map(([x, y]) => ({ x: x * TILE + 8, y: y * TILE + 8 }))

export function spawnBots(scene: Phaser.Scene, zoom: number) {
  const bots = [new RemoteActor(scene, 3, '마시멜로', WAYPOINTS[0].x, WAYPOINTS[0].y, zoom), new RemoteActor(scene, 6, '눈사람', WAYPOINTS[4].x, WAYPOINTS[4].y, zoom)]
  bots.forEach((b, i) => {
    let idx = i * 4
    scene.time.addEvent({
      delay: 2600 + i * 700,
      loop: true,
      callback: () => {
        idx = (idx + 1) % WAYPOINTS.length
        b.setTarget(WAYPOINTS[idx].x, WAYPOINTS[idx].y)
      },
    })
  })
  return bots
}
