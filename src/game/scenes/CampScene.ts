import * as Phaser from 'phaser'
import { INTERACT_RADIUS, WORLD_H, WORLD_W } from '../constants'
import { SPOTS, type SpotId } from '../spots'
import { gameStore } from '../store'
import { LocalPlayer, coverZoom } from '../player'
import { RemoteActor, spawnBots } from '../bots'
import { ensureAnims, loadCharacter } from '../actor'
import { PC_CAMP } from '../pcCamp'
import type { GameActors } from '../createGame'

const PC = '/game/pc'

/** 밤 색조: 불빛에서 멀면 푸르스름하게, 가까우면 그 불빛 색으로. 배경은 pixelcore가 이미 불빛을 계산해 뒀어요. */
const NIGHT = [0.52, 0.56, 0.74]
const LAMPS = PC_CAMP.lamps.map(([x, y, r, hex]) => {
  const n = parseInt(String(hex).slice(1), 16)
  return { x: Number(x), y: Number(y), r: Number(r), c: [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255] }
})
function lightAt(x: number, y: number) {
  const c = [...NIGHT]
  for (const l of LAMPS) {
    const f = Math.max(0, 1 - Math.hypot(x - l.x, y - l.y) / l.r) ** 1.4
    for (let i = 0; i < 3; i++) c[i] += l.c[i] * f * 0.85
  }
  return c.reduce((acc, v, i) => acc | (Math.round(Math.min(1, v) * 255) << (16 - 8 * i)), 0)
}

/** W-01 글램핑장 (카라반 캠프, pixelcore 장면) */
export class CampScene extends Phaser.Scene {
  private player!: LocalPlayer
  private bots: RemoteActor[] = []
  private spotMarks = new Map<SpotId, Phaser.GameObjects.Text>()
  private gate?: Phaser.GameObjects.Image
  private gatePatch!: Phaser.GameObjects.Image
  private gateBlocks: Phaser.GameObjects.Zone[] = []
  private gateZone!: Phaser.GameObjects.Zone
  private unsub?: () => void
  private leaving = false

  constructor() {
    super('camp')
  }

  preload() {
    // 추억의 길(RoadScene)은 아직 예전 타일을 써요
    this.load.image('tiles', '/game/tiles.png')
    this.load.image('sign', '/game/sign.png')

    this.load.image('camp_bg', `${PC}/camp_bg.png`)
    this.load.image('camp_gate_open', `${PC}/camp_gate_open.png`)
    for (const s of PC_CAMP.sprites) this.load.image(s.key, `${PC}/${s.key}.png`)
    const actors: GameActors = this.registry.get('actors')
    for (const key of new Set([actors.me.key, ...actors.bots.map((b) => b.key)])) loadCharacter(this, key)
  }

  create() {
    this.leaving = false
    const actors: GameActors = this.registry.get('actors')
    for (const a of [actors.me, ...actors.bots]) ensureAnims(this, a.key)
    // 픽셀 그림은 확대해도 또렷하게
    for (const k of ['tiles', 'sign', 'camp_bg', 'camp_gate_open', ...PC_CAMP.sprites.map((s) => s.key)]) this.textures.get(k).setFilter(Phaser.Textures.FilterMode.NEAREST)
    const zoom = coverZoom(this, WORLD_W, WORLD_H)

    // 바닥: pixelcore가 불빛까지 계산한 한 장. 캐릭터를 가릴 물체만 같은 그림에서 오려 위에 다시 세워요.
    this.add.image(0, 0, 'camp_bg').setOrigin(0).setDepth(-10)
    this.gatePatch = this.add.image(PC_CAMP.gatePatch[0], PC_CAMP.gatePatch[1], 'camp_gate_open').setOrigin(0).setDepth(-5).setVisible(false)
    for (const s of PC_CAMP.sprites) {
      const img = this.add.image(s.x, s.y, s.key).setOrigin(0).setDepth(s.foot)
      if (s.gate) this.gate = img
    }

    // 발밑 충돌
    this.physics.world.setBounds(4, 8, WORLD_W - 8, WORLD_H - 12)
    const solids = this.physics.add.staticGroup()
    for (const b of PC_CAMP.blocks) {
      const [x, y, w, h] = b.box
      const z = this.add.zone(x + w / 2, y + h / 2, w, h)
      solids.add(z)
      if (b.id === 'gate') this.gateBlocks.push(z)
    }

    // 열린 게이트 안으로 들어가면 추억의 길로
    this.gateZone = this.add.zone(PC_CAMP.gateZone[0], PC_CAMP.gateZone[1], 14, 6)
    this.physics.add.existing(this.gateZone, true)

    // 캠프파이어 불꽃이 살짝 일렁이게 (더하기 합성)
    const [fx, fy] = PC_CAMP.fire
    const glow = this.add.circle(fx, fy + 2, 14, 0xff9a50, 0.18).setBlendMode(Phaser.BlendModes.ADD).setDepth(fy + 20)
    this.tweens.add({ targets: glow, alpha: 0.06, scale: 0.85, duration: 200, yoyo: true, repeat: -1, ease: 'Stepped' })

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
    const [sx, sy] = fromGate ? PC_CAMP.spawnGate : PC_CAMP.spawn
    this.player = new LocalPlayer(this, actors.me.key, actors.me.nickname, sx, sy, zoom)
    this.physics.add.collider(this.player.sprite, solids)
    this.bots = spawnBots(this, zoom, actors.bots.map((b) => [b.key, b.nickname]))

    // 카메라: 맵이 화면을 꽉 채우고, 남는 만큼만 따라가요
    const cam = this.cameras.main
    cam.setZoom(zoom).setBounds(0, 0, WORLD_W, WORLD_H).startFollow(this.player.sprite, true, 0.12, 0.12)
    cam.setRoundPixels(true)
    cam.setBackgroundColor('#14122B')
    if (fromGate) cam.fadeIn(400, 20, 18, 43)

    // 엔딩이 열리면 게이트가 사라지고(열린 자리 그림), 닫히면 다시 부딪히게
    const applyGate = (open: boolean) => {
      this.gate?.setVisible(!open)
      this.gatePatch.setVisible(open)
      this.gateBlocks.forEach((z) => ((z.body as Phaser.Physics.Arcade.StaticBody).enable = !open))
    }
    applyGate(gameStore.getState().endingOpen)
    this.unsub = gameStore.subscribe((s, prev) => {
      if (s.endingOpen !== prev.endingOpen) applyGate(s.endingOpen)
    })
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.unsub?.())

    gameStore.getState().setScene('camp')
  }

  update(_t: number, deltaMs: number) {
    this.player.update()
    this.bots.forEach((b) => b.update(deltaMs / 1000))
    for (const s of [this.player.sprite, ...this.bots.map((b) => b.sprite)]) s.setTint(lightAt(s.x, s.y - 8))

    // 가장 가까운 스팟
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

    if (st.endingOpen && !this.leaving && this.physics.overlap(p, this.gateZone)) {
      this.leaving = true
      this.cameras.main.fadeOut(300, 20, 18, 43)
      this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => this.scene.start('road'))
    }
  }
}
