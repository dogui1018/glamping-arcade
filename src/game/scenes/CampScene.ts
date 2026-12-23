import * as Phaser from 'phaser'
import { SPOT_RX, SPOT_RY, WORLD_H, WORLD_W } from '../constants'
import { SPOTS, type SpotId } from '../spots'
import { gameStore } from '../store'
import { LocalPlayer, followZoom } from '../player'
import { RemoteActor, spawnBots } from '../bots'
import { addCharacterTexture, ensureAnims, labelScale, makeLabel } from '../actor'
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

type SpotMark = { ring: Phaser.GameObjects.Ellipse; label: Phaser.GameObjects.Text; title: string; prompt: string; near: boolean }

/** 마우스와 키보드로 하는 화면인지 (안내 글자를 바꿔요) */
const onDesktop = () => window.matchMedia('(hover: hover) and (pointer: fine)').matches

/** W-01 글램핑장: 호숫가 캠프, 별 보는 숲, 새해 광장, 선착장이 이어진 큰 맵 */
export class CampScene extends Phaser.Scene {
  private player!: LocalPlayer
  private bots: RemoteActor[] = []
  private spotMarks = new Map<SpotId, SpotMark>()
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
    for (const key of new Set([...REF_CAMP.sprites, ...REF_CAMP.props].map((s) => s.key))) this.load.image(key, `${REF}/${key}.png`)
    for (const fx of ['sparkles', 'hearts_notes', 'confetti', 'embers']) this.load.image(`fx_${fx}`, `/game/ui/fx_${fx}.png`)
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
    for (const a of [actors.me, ...actors.bots]) {
      addCharacterTexture(this, a.key, a.sheet)
      ensureAnims(this, a.key)
    }
    // 추억의 길 타일만 픽셀 그대로, 캠프 배경은 원본 해상도를 매끄럽게 줄여 그려요
    for (const k of ['tiles', 'sign']) this.textures.get(k).setFilter(Phaser.Textures.FilterMode.NEAREST)
    this.readWalkMap()
    const zoom = followZoom(this, WORLD_W, WORLD_H)
    this.physics.world.setBounds(0, 0, WORLD_W, WORLD_H)

    // 배경 한 장 + 캐릭터를 가릴 물체만 같은 그림에서 오려 다시 세워요 (발 위치로 앞뒤 정렬)
    const art = REF_CAMP.artScale
    this.add.image(0, 0, 'camp_bg').setOrigin(0).setScale(art).setDepth(-10)
    for (const s of REF_CAMP.sprites) this.add.image(s.x, s.y, s.key).setOrigin(0).setScale(art).setDepth(s.foot)
    for (const s of REF_CAMP.props) this.add.image(s.x, s.y, s.key).setOrigin(0).setScale(art).setFlipX(s.flip).setDepth(s.foot)

    // 살아 있는 빛: 전구 반짝임, 캠프파이어 일렁임, 하늘 폭죽
    for (const [bx, by] of REF_CAMP.bulbs) {
      const g = this.add.circle(bx, by, 2.2, 0xffd890, 0.0).setBlendMode(Phaser.BlendModes.ADD).setDepth(-9)
      this.tweens.add({
        targets: g,
        alpha: { from: 0, to: 0.55 },
        duration: Phaser.Math.Between(500, 1100),
        delay: Phaser.Math.Between(0, 2000),
        yoyo: true,
        repeat: -1,
        ease: 'Stepped',
        easeParams: [3],
      })
    }
    for (const [fx, fy] of REF_CAMP.fires) {
      const glow = this.add.ellipse(fx, fy, 64, 34, 0xff9a50, 0.16).setBlendMode(Phaser.BlendModes.ADD).setDepth(-9)
      this.tweens.add({ targets: glow, alpha: 0.05, scaleX: 0.9, duration: 180, yoyo: true, repeat: -1, ease: 'Stepped' })
    }
    this.startFireworks()

    // 엔딩이 열리면 호숫가 울타리 앞이 빛나요
    const [gx, gy] = REF_CAMP.spots.gate
    this.exitGlow = this.add
      .ellipse(gx, gy - 4, 16, 8, 0xffd15c, 0.5)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(-8)
      .setVisible(false)
    this.tweens.add({ targets: this.exitGlow, alpha: 0.15, duration: 500, yoyo: true, repeat: -1, ease: 'Stepped' })

    // 스팟: 바닥 타원 = 실제 상호작용 범위, 위에는 이름표. 가까이 가면 밝아지고, 눌러서 열 수도 있어요.
    for (const s of SPOTS) {
      const ring = this.add.ellipse(s.x, s.y, SPOT_RX * 2, SPOT_RY * 2).setDepth(s.y - 1)
      const label = makeLabel(this, s.title, zoom)
        .setPosition(s.x, s.y - 41)
        .setDepth(20_000)
      this.tweens.add({ targets: ring, alpha: { from: 0.65, to: 1 }, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.inOut' })
      const press = () => {
        const st = gameStore.getState()
        if (st.nearSpot === s.id && !st.openSpot && !st.stageClear) st.pressA()
      }
      label.setInteractive({ useHandCursor: true }).on('pointerdown', press)
      const mark: SpotMark = { ring, label, title: s.title, prompt: s.prompt, near: false }
      this.drawSpot(mark)
      this.spotMarks.set(s.id, mark)
    }

    // 나와 친구들
    const fromGate = this.registry.get('spawn') === 'gate'
    this.registry.set('spawn', null)
    const [sx, sy] = fromGate ? [gx, gy + 6] : REF_CAMP.spawn
    this.player = new LocalPlayer(this, actors.me.key, actors.me.nickname, sx, sy, zoom, actors.me.effect)
    this.player.canWalk = this.canWalk
    this.bots = spawnBots(
      this,
      zoom,
      actors.bots.map((b) => [b.key, b.nickname]),
    )

    const cam = this.cameras.main
    cam.setZoom(zoom).setBounds(0, 0, WORLD_W, WORLD_H).startFollow(this.player.sprite, true, 0.12, 0.12)
    cam.setRoundPixels(false)
    cam.setBackgroundColor('#14122B')
    if (fromGate) cam.fadeIn(400, 20, 18, 43)

    // 창 크기나 전체 화면이 바뀌면 확대와 글자 크기를 다시 맞춰요
    const onResize = () => {
      const z = followZoom(this, WORLD_W, WORLD_H)
      cam.setZoom(z)
      this.player.setZoom(z)
      this.bots.forEach((b) => b.setZoom(z))
      this.spotMarks.forEach((m) => m.label.setScale(labelScale(z)))
    }
    this.scale.on(Phaser.Scale.Events.RESIZE, onResize)
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.scale.off(Phaser.Scale.Events.RESIZE, onResize))

    const applyGate = (open: boolean) => this.exitGlow.setVisible(open)
    applyGate(gameStore.getState().endingOpen)
    this.unsub = gameStore.subscribe((s, prev) => {
      if (s.endingOpen !== prev.endingOpen) applyGate(s.endingOpen)
    })
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.unsub?.())

    gameStore.getState().setScene('camp')
  }

  /** 스팟 모양: 평소에는 은은한 고리, 범위 안에 들어오면 금색으로 채워요 */
  private drawSpot(m: SpotMark) {
    if (m.near) m.ring.setFillStyle(0xffc55c, 0.4).setStrokeStyle(1.4, 0xffe09a, 1)
    else m.ring.setFillStyle(0xb9a4ff, 0.24).setStrokeStyle(1, 0xe9dcff, 0.9)
    m.label.setText(m.near ? `${onDesktop() ? 'Space' : 'A'} · ${m.prompt}` : m.title)
    m.label.setStyle(m.near ? { color: '#3A2208', backgroundColor: '#FFC55C' } : { color: '#F4E9D2', backgroundColor: 'rgba(20,18,43,0.78)' })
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
      const x = Phaser.Math.Between(REF_CAMP.sky[0], REF_CAMP.sky[2])
      const y = Phaser.Math.Between(REF_CAMP.sky[1], REF_CAMP.sky[3])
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
    let best = 1
    for (const s of SPOTS) {
      const d = Math.hypot((p.x - s.x) / SPOT_RX, (p.y - s.y) / SPOT_RY)
      if (d < best) {
        best = d
        near = s.id
      }
    }
    const st = gameStore.getState()
    st.setNearSpot(near)
    this.spotMarks.forEach((m, id) => {
      if (m.near === (id === near)) return
      m.near = id === near
      this.drawSpot(m)
    })

    // 열린 울타리 너머(호숫가)로 걸어 나가면 추억의 길
    const [gx, gy] = REF_CAMP.spots.gate
    if (st.endingOpen && !this.leaving && Math.abs(p.x - gx) < 7 && p.y < gy - 4) {
      this.leaving = true
      this.cameras.main.fadeOut(300, 20, 18, 43)
      this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => this.scene.start('road'))
    }
  }
}
