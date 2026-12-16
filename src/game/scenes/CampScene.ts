import * as Phaser from 'phaser'
import { INTERACT_RADIUS, WORLD_H, WORLD_W } from '../constants'
import { SPOTS, type SpotId } from '../spots'
import { gameStore } from '../store'
import { LocalPlayer, coverZoom } from '../player'
import { RemoteActor, spawnBots } from '../bots'
import { ensureAnims, loadCharacter } from '../actor'
import { REF_CAMP } from '../refCamp'
import type { GameActors } from '../createGame'

const REF = '/game/ref'
const FIREWORK_COLORS = [0xff6fb5, 0x7ad8ff, 0xffd15c, 0xb48cff, 0x8cffc0]

/** 캐릭터 색조: 배경 그림의 밤빛에 맞추고, 불빛 가까이 가면 그 색으로 */
const NIGHT = [0.74, 0.72, 0.9]
const LAMPS = REF_CAMP.lamps.map(([x, y, r, hex]) => {
  const n = parseInt(String(hex).slice(1), 16)
  return { x: Number(x), y: Number(y), r: Number(r), c: [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255] }
})
function lightAt(x: number, y: number) {
  const c = [...NIGHT]
  for (const l of LAMPS) {
    const f = Math.max(0, 1 - Math.hypot(x - l.x, y - l.y) / l.r) ** 1.3
    for (let i = 0; i < 3; i++) c[i] += l.c[i] * f * 0.6
  }
  return c.reduce((acc, v, i) => acc | (Math.round(Math.min(1, v) * 255) << (16 - 8 * i)), 0)
}

/** W-01 글램핑장: 카라반·벨텐트·캠프파이어가 있는 호숫가 캠프 (AI로 뽑은 배경을 정리한 그림) */
export class CampScene extends Phaser.Scene {
  private player!: LocalPlayer
  private bots: RemoteActor[] = []
  private spotMarks = new Map<SpotId, Phaser.GameObjects.Text>()
  private exitGlow!: Phaser.GameObjects.Ellipse
  private walk!: Uint8Array
  private unsub?: () => void
  private leaving = false

  constructor() {
    super('camp')
  }

  preload() {
    // 추억의 길(RoadScene)은 아직 예전 타일을 써요
    this.load.image('tiles', '/game/tiles.png')
    this.load.image('sign', '/game/sign.png')

    this.load.image('camp_bg', `${REF}/camp_bg.jpg`)
    this.load.image('camp_walk', `${REF}/camp_walk.png`)
    for (const s of REF_CAMP.sprites) this.load.image(s.key, `${REF}/${s.key}.png`)
    const actors: GameActors = this.registry.get('actors')
    for (const key of new Set([actors.me.key, ...actors.bots.map((b) => b.key)])) loadCharacter(this, key)
  }

  /** 걸을 수 있는 곳 지도(흰색)를 한 번 읽어 둬요 */
  private readWalkMap() {
    const img = this.textures.get('camp_walk').getSourceImage() as HTMLImageElement
    const c = document.createElement('canvas')
    c.width = WORLD_W
    c.height = WORLD_H
    const ctx = c.getContext('2d', { willReadFrequently: true })!
    ctx.drawImage(img, 0, 0)
    const px = ctx.getImageData(0, 0, WORLD_W, WORLD_H).data
    this.walk = new Uint8Array(WORLD_W * WORLD_H)
    for (let i = 0; i < this.walk.length; i++) this.walk[i] = px[i * 4] > 127 ? 1 : 0
  }

  private canWalk = (x: number, y: number) => {
    const ix = Math.round(x)
    const iy = Math.round(y)
    if (ix < 0 || iy < 0 || ix >= WORLD_W || iy >= WORLD_H) return false
    if (this.walk[iy * WORLD_W + ix]) return true
    // 엔딩이 열리면 호숫가 울타리 쪽으로 걸어 나갈 수 있어요
    const [gx, gy] = REF_CAMP.spots.gate
    return gameStore.getState().endingOpen && Math.abs(x - gx) < 7 && y > gy - 8 && y < gy + 3
  }

  create() {
    this.leaving = false
    const actors: GameActors = this.registry.get('actors')
    for (const a of [actors.me, ...actors.bots]) ensureAnims(this, a.key)
    // 추억의 길 타일만 픽셀 그대로, 캠프 배경은 원본 해상도를 매끄럽게 줄여 그려요
    for (const k of ['tiles', 'sign']) this.textures.get(k).setFilter(Phaser.Textures.FilterMode.NEAREST)
    this.readWalkMap()
    const zoom = coverZoom(this, WORLD_W, WORLD_H)

    // 배경 한 장 + 캐릭터를 가릴 물체만 같은 그림에서 오려 다시 세워요 (발 위치로 앞뒤 정렬)
    const art = REF_CAMP.artScale
    this.add.image(0, 0, 'camp_bg').setOrigin(0).setScale(art).setDepth(-10)
    for (const s of REF_CAMP.sprites) this.add.image(s.x, s.y, s.key).setOrigin(0).setScale(art).setDepth(s.foot)

    // 살아 있는 빛: 전구 반짝임, 캠프파이어 일렁임, 하늘 폭죽
    for (const [bx, by] of REF_CAMP.bulbs) {
      const g = this.add.circle(bx, by, 2.2, 0xffd890, 0.0).setBlendMode(Phaser.BlendModes.ADD).setDepth(-9)
      this.tweens.add({ targets: g, alpha: { from: 0, to: 0.55 }, duration: Phaser.Math.Between(500, 1100), delay: Phaser.Math.Between(0, 2000), yoyo: true, repeat: -1, ease: 'Stepped', easeParams: [3] })
    }
    const [fx, fy] = REF_CAMP.fire
    const glow = this.add.ellipse(fx, fy, 64, 34, 0xff9a50, 0.16).setBlendMode(Phaser.BlendModes.ADD).setDepth(-9)
    this.tweens.add({ targets: glow, alpha: 0.05, scaleX: 0.9, duration: 180, yoyo: true, repeat: -1, ease: 'Stepped' })
    this.startFireworks()

    // 엔딩이 열리면 호숫가 울타리 앞이 빛나요
    const [gx, gy] = REF_CAMP.spots.gate
    this.exitGlow = this.add.ellipse(gx, gy - 4, 16, 8, 0xffd15c, 0.5).setBlendMode(Phaser.BlendModes.ADD).setDepth(-8).setVisible(false)
    this.tweens.add({ targets: this.exitGlow, alpha: 0.15, duration: 500, yoyo: true, repeat: -1, ease: 'Stepped' })

    // 스팟 위 "!" 표시
    const family = getComputedStyle(document.body).getPropertyValue('--font-galmuri11-bold').trim() || 'monospace'
    for (const s of SPOTS) {
      const mark = this.add
        .text(s.x, s.y - 34, '!', { fontFamily: family, fontSize: '18px', color: '#FFD15C', stroke: '#14122B', strokeThickness: 4, resolution: zoom * devicePixelRatio })
        .setOrigin(0.5)
        .setScale(1 / zoom)
        .setDepth(20_000)
      this.tweens.add({ targets: mark, y: mark.y - 2, duration: 400, yoyo: true, repeat: -1, ease: 'Stepped' })
      this.spotMarks.set(s.id, mark)
    }

    // 나와 친구들
    const fromGate = this.registry.get('spawn') === 'gate'
    this.registry.set('spawn', null)
    const [sx, sy] = fromGate ? [gx, gy + 6] : REF_CAMP.spawn
    this.player = new LocalPlayer(this, actors.me.key, actors.me.nickname, sx, sy, zoom)
    this.player.canWalk = this.canWalk
    this.bots = spawnBots(this, zoom, actors.bots.map((b) => [b.key, b.nickname]))

    const cam = this.cameras.main
    cam.setZoom(zoom).setBounds(0, 0, WORLD_W, WORLD_H).startFollow(this.player.sprite, true, 0.12, 0.12)
    cam.setRoundPixels(true)
    cam.setBackgroundColor('#14122B')
    if (fromGate) cam.fadeIn(400, 20, 18, 43)

    const applyGate = (open: boolean) => this.exitGlow.setVisible(open)
    applyGate(gameStore.getState().endingOpen)
    this.unsub = gameStore.subscribe((s, prev) => {
      if (s.endingOpen !== prev.endingOpen) applyGate(s.endingOpen)
    })
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.unsub?.())

    gameStore.getState().setScene('camp')
  }

  /** 새해 폭죽: 하늘 오른쪽 위에서 몇 초마다 한 번씩 */
  private startFireworks() {
    if (!this.textures.exists('spark')) {
      // 부드러운 동그란 불꽃 알갱이 (가운데가 밝고 가장자리는 흐리게)
      const g = this.make.graphics({}, false)
      for (let r = 4; r >= 1; r--) g.fillStyle(0xffffff, 0.25 + (4 - r) * 0.25).fillCircle(4, 4, r)
      g.generateTexture('spark', 8, 8)
      g.destroy()
    }
    const burst = () => {
      const x = Phaser.Math.Between(150, 300)
      const y = Phaser.Math.Between(10, 40)
      const color = Phaser.Utils.Array.GetRandom(FIREWORK_COLORS)
      const p = this.add.particles(x, y, 'spark', {
        speed: { min: 18, max: 34 },
        angle: { min: 0, max: 360 },
        lifespan: 1100,
        scale: { start: 0.35, end: 0.1 },
        alpha: { start: 1, end: 0 },
        gravityY: 12,
        tint: color,
        quantity: 28,
        emitting: false,
        blendMode: Phaser.BlendModes.ADD,
      })
      p.setDepth(-9)
      p.explode(28)
      this.time.delayedCall(1400, () => p.destroy())
    }
    this.time.addEvent({ delay: 2600, loop: true, callback: burst })
    burst()
  }

  update(_t: number, deltaMs: number) {
    this.player.update()
    this.bots.forEach((b) => b.update(deltaMs / 1000))
    for (const s of [this.player.sprite, ...this.bots.map((b) => b.sprite)]) s.setTint(lightAt(s.x, s.y - 8))

    const p = this.player.sprite
    let near: SpotId | null = null
    let best = INTERACT_RADIUS
    for (const s of SPOTS) {
      const d = Phaser.Math.Distance.Between(p.x, p.y, s.x, s.y)
      if (d < best) {
        best = d
        near = s.id
      }
    }
    const st = gameStore.getState()
    st.setNearSpot(near)
    this.spotMarks.forEach((m, id) => m.setVisible(id !== near))

    // 열린 울타리 너머(호숫가)로 걸어 나가면 추억의 길
    const [gx, gy] = REF_CAMP.spots.gate
    if (st.endingOpen && !this.leaving && Math.abs(p.x - gx) < 7 && p.y < gy - 4) {
      this.leaving = true
      this.cameras.main.fadeOut(300, 20, 18, 43)
      this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => this.scene.start('road'))
    }
  }
}
