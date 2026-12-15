import * as Phaser from 'phaser'
import { INTERACT_RADIUS, WORLD_H, WORLD_W } from '../constants'
import { SPOTS, type SpotId } from '../spots'
import { gameStore } from '../store'
import { LocalPlayer, pixelZoom } from '../player'
import { RemoteActor, spawnBots } from '../bots'
import { ART_SCALE, ensureAnims, loadCharacter } from '../actor'
import { CAMP_LAYOUT, FIRE, POND, SPAWN, SPAWN_GATE } from '../campLayout'
import { DM } from '../dmManifest'
import type { GameActors } from '../createGame'

/** W-01 글램핑장 */
export class CampScene extends Phaser.Scene {
  private player!: LocalPlayer
  private bots: RemoteActor[] = []
  private spotMarks = new Map<SpotId, Phaser.GameObjects.Text>()
  private gate!: Phaser.GameObjects.Image
  private gateBody!: Phaser.GameObjects.Zone
  private gateZone!: Phaser.GameObjects.Zone
  private unsub?: () => void
  private leaving = false

  constructor() {
    super('camp')
  }

  preload() {
    // 추억의 길(RoadScene)은 아직 예전 타일을 써요
    this.load.image('tiles', '/game/tiles.png')
    this.load.spritesheet('gateOld', '/game/gate.png', { frameWidth: 32, frameHeight: 32 })
    this.load.image('sign', '/game/sign.png')

    this.load.image('map_camp', '/game/dm/map_camp.png')
    for (const k of Object.keys(DM.props)) this.load.image(k, `/game/dm/${k}.png`)
    const actors: GameActors = this.registry.get('actors')
    for (const key of new Set([actors.me.key, ...actors.bots.map((b) => b.key)])) loadCharacter(this, key)
  }

  create() {
    this.leaving = false
    const actors: GameActors = this.registry.get('actors')
    for (const a of [actors.me, ...actors.bots]) ensureAnims(this, a.key)
    for (const k of ['tiles', 'sign']) this.textures.get(k).setFilter(Phaser.Textures.FilterMode.NEAREST)
    const zoom = pixelZoom(this)
    const lit = this.renderer.type === Phaser.WEBGL
    const litObjects: (Phaser.GameObjects.Image | Phaser.GameObjects.Sprite)[] = []

    // 바닥 그림
    const ground = this.add.image(0, 0, 'map_camp').setOrigin(0).setScale(ART_SCALE).setDepth(-1)
    litObjects.push(ground)
    this.physics.world.setBounds(0, 6, WORLD_W, WORLD_H - 12)

    // 소품: 바닥 가운데를 기준으로 세우고, 발밑만 부딪혀요
    const solids = this.physics.add.staticGroup()
    const block = (x: number, y: number, w: number, h: number) => {
      const z = this.add.zone(x, y - h / 2, w, h)
      solids.add(z)
      return z
    }
    const lights: [number, number, number, number, number][] = []
    for (const p of CAMP_LAYOUT) {
      const img = this.add.image(p.x, p.y, p.key).setOrigin(0.5, 1).setScale(ART_SCALE).setFlipX(!!p.flip).setDepth(p.y)
      litObjects.push(img)
      const body = p.body ? block(p.x, p.y, p.body[0], p.body[1]) : undefined
      if (p.light) lights.push([p.x, p.y - p.light[3], p.light[0], p.light[1], p.light[2]])
      if (p.ref === 'gate' && body) {
        this.gate = img
        this.gateBody = body
      }
    }
    block(POND.x, POND.y + POND.h / 2, POND.w, POND.h)
    block(POND.x, POND.y + POND.h / 2 - 6, POND.w + 14, POND.h - 20)

    // 게이트가 열리면 여기에 들어가면 추억의 길로 이동
    this.gateZone = this.add.zone(this.gate.x, this.gate.y - 4, 24, 10)
    this.physics.add.existing(this.gateZone, true)

    // 스팟 위 "!" 표시
    const family = getComputedStyle(document.body).getPropertyValue('--font-galmuri11-bold').trim() || 'monospace'
    for (const s of SPOTS) {
      const mark = this.add
        .text(s.x, s.y - 52, '!', { fontFamily: family, fontSize: '22px', color: '#FFD15C', stroke: '#14122B', strokeThickness: 4, resolution: zoom * devicePixelRatio })
        .setOrigin(0.5)
        .setScale(1 / zoom)
        .setDepth(20_000)
      this.tweens.add({ targets: mark, y: mark.y - 3, duration: 400, yoyo: true, repeat: -1, ease: 'Stepped' })
      this.spotMarks.set(s.id, mark)
    }

    // 나와 친구들
    const fromGate = this.registry.get('spawn') === 'gate'
    this.registry.set('spawn', null)
    const start = fromGate ? SPAWN_GATE : SPAWN
    this.player = new LocalPlayer(this, actors.me.key, actors.me.nickname, start.x, start.y, zoom)
    this.physics.add.collider(this.player.sprite, solids)
    this.bots = spawnBots(this, zoom, actors.bots.map((b) => [b.key, b.nickname]))
    litObjects.push(this.player.sprite, ...this.bots.map((b) => b.sprite))

    // 카메라
    const cam = this.cameras.main
    cam.setZoom(zoom).setBounds(0, 0, WORLD_W, WORLD_H).startFollow(this.player.sprite, true, 0.15, 0.15)
    cam.setRoundPixels(true)
    cam.setBackgroundColor('#14122B')
    if (fromGate) cam.fadeIn(400, 20, 18, 43)

    // 밤 조명: 캠프파이어와 전구 주변만 밝게
    if (lit) {
      this.lights.enable().setAmbientColor(0x4a4678)
      litObjects.forEach((o) => o.setLighting(true))
      const flame = this.lights.addLight(FIRE.x, FIRE.y, 130, 0xff9a50, 2.2)
      this.tweens.add({ targets: flame, intensity: 1.7, duration: 180, yoyo: true, repeat: -1, ease: 'Stepped' })
      for (const [x, y, r, c, i] of lights) this.lights.addLight(x, y, r, c, i)
      this.player.light = this.lights.addLight(this.player.sprite.x, this.player.sprite.y, 56, 0xfff0d0, 0.7)
    }
    // 캠프파이어 불꽃은 조명 없이 늘 밝게, 살짝 일렁이게
    const fire = CAMP_LAYOUT.find((p) => p.key === 'campfire')
    if (fire) {
      const glow = this.add.image(fire.x, fire.y, 'campfire').setOrigin(0.5, 1).setScale(ART_SCALE).setDepth(fire.y + 0.5).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.35)
      this.tweens.add({ targets: glow, alpha: 0.15, duration: 220, yoyo: true, repeat: -1, ease: 'Stepped' })
    }

    // 엔딩이 열리면 게이트를 열고(옆으로 젖혀짐), 닫힌 게이트는 다시 부딪히게
    const closedX = this.gate.x
    const applyGate = (open: boolean) => {
      this.gate.setScale(open ? ART_SCALE * 0.3 : ART_SCALE, ART_SCALE).setX(open ? closedX - 14 : closedX)
      ;(this.gateBody.body as Phaser.Physics.Arcade.StaticBody).enable = !open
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

    // 열린 게이트 안으로 걸어 들어가면 추억의 길
    if (st.endingOpen && !this.leaving && this.physics.overlap(p, this.gateZone)) {
      this.leaving = true
      this.cameras.main.fadeOut(300, 20, 18, 43)
      this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => this.scene.start('road'))
    }
  }
}
