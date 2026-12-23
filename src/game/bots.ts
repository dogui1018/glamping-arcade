import * as Phaser from 'phaser'
import { TAG_OFFSET_Y, charMeta, facingFrom, idleFrame, labelScale, makeFootMark, makeNameTag, type Facing } from './actor'
import { SPEED } from './constants'

/**
 * 프로토타입용 가짜 친구. 산책로 위 지점을 오가요.
 * M2에서 Supabase Realtime으로 받은 위치를 같은 방식(목표 지점으로 보간)으로 그려요.
 */
export class RemoteActor {
  sprite: Phaser.GameObjects.Sprite
  tag: Phaser.GameObjects.Text
  private foot: Phaser.GameObjects.Graphics
  private target = new Phaser.Math.Vector2()
  private facing: Facing = 'down'

  constructor(
    private scene: Phaser.Scene,
    public texKey: string,
    name: string,
    x: number,
    y: number,
    zoom: number,
  ) {
    this.sprite = scene.add.sprite(x, y, texKey, idleFrame('down')).setOrigin(0.5, charMeta(texKey).feetY).setScale(charMeta(texKey).scale)
    this.tag = makeNameTag(scene, name, zoom, false)
    this.foot = makeFootMark(scene, false)
    this.target.set(x, y)
  }

  setZoom(zoom: number) {
    this.tag.setScale(labelScale(zoom))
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
    const step = SPEED * 0.7 * dt
    if (dist > 1) {
      // 내 캐릭터처럼 상하좌우로만: 가로를 먼저 맞추고 세로로 가요 (ㄱ자)
      const mx = Math.abs(dx) > 1 ? Math.sign(dx) * Math.min(step, Math.abs(dx)) : 0
      const my = mx === 0 ? Math.sign(dy) * Math.min(step, Math.abs(dy)) : 0
      s.x += mx
      s.y += my
      this.facing = facingFrom(mx, my, this.facing)
      s.anims.play(`${this.texKey}-walk-${this.facing}`, true)
    } else {
      s.anims.stop()
      s.setFrame(idleFrame(this.facing))
    }
    s.setDepth(s.y)
    this.foot.setPosition(s.x, s.y)
    this.tag.setPosition(s.x, s.y - TAG_OFFSET_Y)
  }
}

/** 캠프 풀밭 위 지점 (월드 px) */
const WAYPOINTS = [
  [344, 200],
  [344, 236],
  [180, 248],
  [112, 236],
  [345, 168],
  [390, 170],
  [345, 172],
  [344, 240],
  [470, 238],
  [545, 226],
  [600, 224],
  [470, 238],
].map(([x, y]) => ({ x, y }))

/** 프로토타입 가짜 친구들. keys: [텍스처 키, 닉네임] */
export function spawnBots(scene: Phaser.Scene, zoom: number, keys: [string, string][]) {
  const bots = keys.map(([key, name], i) => new RemoteActor(scene, key, name, WAYPOINTS[i * 4].x, WAYPOINTS[i * 4].y, zoom))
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
