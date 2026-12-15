import * as Phaser from 'phaser'
import { INTERACT_RADIUS, MAP_H, MAP_W, TILE } from '../constants'
import { BLOCKING, buildCampMap } from '../campMap'
import { SPOTS, type SpotId } from '../spots'
import { gameStore } from '../store'
import { LocalPlayer, pixelZoom } from '../player'
import { RemoteActor, spawnBots } from '../bots'

import { ensureAvatar } from '../actor'
import type { GameActors } from '../createGame'

/** W-01 글램핑장 */
export class CampScene extends Phaser.Scene {
  private player!: LocalPlayer
  private bots: RemoteActor[] = []
  private spotMarks = new Map<SpotId, Phaser.GameObjects.Text>()
  private gate!: Phaser.Physics.Arcade.Image
  private gateZone!: Phaser.GameObjects.Zone
  private unsub?: () => void
  private leaving = false

  constructor() {
    super('camp')
  }

  preload() {
    this.load.image('tiles', '/game/tiles.png')
    this.load.spritesheet('campfire', '/sprites/campfire.png', { frameWidth: 16, frameHeight: 16 })
    this.load.spritesheet('gate', '/game/gate.png', { frameWidth: 32, frameHeight: 32 })
    for (const k of ['tent', 'photo', 'arcade', 'board', 'sign']) this.load.image(k, `/game/${k}.png`)
  }

  create() {
    this.leaving = false
    const actors: GameActors = this.registry.get('actors')
    for (const a of [actors.me, ...actors.bots]) ensureAvatar(this, a.key, a.image)
    // 맵 타일과 오브젝트는 아직 픽셀 그림이라 확대해도 뭉개지지 않게 (M5 맵 아트에서 교체)
    for (const k of ['tiles', 'campfire', 'gate', 'tent', 'photo', 'arcade', 'board', 'sign']) this.textures.get(k).setFilter(Phaser.Textures.FilterMode.NEAREST)
    const zoom = pixelZoom(this)
    const lit = this.renderer.type === Phaser.WEBGL

    // 바닥
    const map = this.make.tilemap({ data: buildCampMap(), tileWidth: TILE, tileHeight: TILE })
    const tileset = map.addTilesetImage('tiles')!
    const ground = map.createLayer(0, tileset, 0, 0)!
    ground.setCollision([...BLOCKING])
    this.physics.world.setBounds(0, 0, MAP_W * TILE, MAP_H * TILE)

    // 오브젝트 (부딪히는 물체는 정적 바디)
    const solids = this.physics.add.staticGroup()
    const put = (key: string, tx: number, ty: number, w = 0, h = 0) => {
      const img = solids.create(tx * TILE, ty * TILE, key) as Phaser.Physics.Arcade.Image
      img.setOrigin(0.5, 1).refreshBody()
      img.setDepth(img.y)
      if (w && h) (img.body as Phaser.Physics.Arcade.StaticBody).setSize(w, h).setOffset((img.width - w) / 2, img.height - h)
      return img
    }
    put('tent', 5, 6, 28, 10)
    put('tent', 8.5, 6, 28, 10)
    put('tent', 12, 6, 28, 10)
    put('photo', 31.5, 6, 26, 8)
    put('arcade', 7, 18, 14, 8)
    put('arcade', 9, 18, 14, 8)
    put('board', 22.5, 11, 10, 4)
    this.gate = put('gate', 35.5, 20, 30, 8)

    const fire = this.add.sprite(20 * TILE, 12 * TILE, 'campfire').setOrigin(0.5, 1)
    if (!this.anims.exists('fire')) this.anims.create({ key: 'fire', frames: this.anims.generateFrameNumbers('campfire', {}), frameRate: 6, repeat: -1 })
    fire.play('fire').setDepth(fire.y)
    const fireBody = solids.create(20 * TILE, 12 * TILE - 4) as Phaser.Physics.Arcade.Image
    fireBody.setVisible(false).setSize(14, 8).refreshBody()

    // 게이트가 열리면 여기에 들어가면 추억의 길로 이동
    this.gateZone = this.add.zone(35.5 * TILE, 20 * TILE - 6, 20, 10)
    this.physics.add.existing(this.gateZone, true)

    // 스팟 위 "!" 표시
    const family = getComputedStyle(document.body).getPropertyValue('--font-galmuri11-bold').trim() || 'monospace'
    for (const s of SPOTS) {
      const mark = this.add
        .text(s.tileX * TILE, s.tileY * TILE - 30, '!', { fontFamily: family, fontSize: '22px', color: '#FFD15C', resolution: zoom * devicePixelRatio })
        .setOrigin(0.5)
        .setScale(1 / zoom)
        .setDepth(20_000)
      this.tweens.add({ targets: mark, y: mark.y - 3, duration: 400, yoyo: true, repeat: -1, ease: 'Stepped' })
      this.spotMarks.set(s.id, mark)
    }

    // 나와 친구들
    const fromGate = this.registry.get('spawn') === 'gate'
    this.registry.set('spawn', null)
    this.player = new LocalPlayer(this, actors.me.key, actors.me.nickname, (fromGate ? 34 : 20) * TILE, (fromGate ? 17 : 14) * TILE, zoom)
    this.physics.add.collider(this.player.sprite, ground)
    this.physics.add.collider(this.player.sprite, solids)
    this.bots = spawnBots(this, zoom, actors.bots.map((b) => [b.key, b.nickname]))

    // 카메라
    const cam = this.cameras.main
    cam.setZoom(zoom).setBounds(0, 0, MAP_W * TILE, MAP_H * TILE).startFollow(this.player.sprite, true, 0.15, 0.15)
    cam.setRoundPixels(true)
    cam.setBackgroundColor('#14122B')
    if (fromGate) cam.fadeIn(400, 20, 18, 43)

    // 밤 조명: 캠프파이어 주변만 밝게
    if (lit) {
      this.lights.enable().setAmbientColor(0x3c3868)
      ground.setLighting(true)
      solids.getChildren().forEach((o) => (o as Phaser.Physics.Arcade.Image).setLighting(true))
      fire.setLighting(false)
      this.player.sprite.setLighting(true)
      this.bots.forEach((b) => b.sprite.setLighting(true))
      const flame = this.lights.addLight(20 * TILE, 11.5 * TILE, 150, 0xff9a50, 2.2)
      this.tweens.add({ targets: flame, intensity: 1.7, duration: 180, yoyo: true, repeat: -1, ease: 'Stepped' })
      this.lights.addLight(31.5 * TILE, 5 * TILE, 70, 0xffd15c, 1.2) // 포토존 조명
      this.lights.addLight(8.5 * TILE, 5 * TILE, 90, 0xffe0a0, 1.0) // 텐트 불빛
      this.lights.addLight(8 * TILE, 17 * TILE, 60, 0xb48cff, 1.2) // 오락기 화면
      this.lights.addLight(35.5 * TILE, 18 * TILE, 60, 0xffd15c, 0.9) // 게이트 전구
      this.player.light = this.lights.addLight(this.player.sprite.x, this.player.sprite.y, 56, 0xfff0d0, 0.7)
    }

    // 엔딩이 열리면 게이트를 열고, 닫힌 게이트는 다시 부딪히게
    const applyGate = (open: boolean) => {
      this.gate.setFrame(open ? 1 : 0)
      ;(this.gate.body as Phaser.Physics.Arcade.StaticBody).enable = !open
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
      const d = Phaser.Math.Distance.Between(p.x, p.y, s.tileX * TILE, s.tileY * TILE)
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
