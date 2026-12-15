import * as Phaser from 'phaser'
import { TILE } from '../constants'
import { BLOCKING, buildRoadMap } from '../campMap'
import { gameStore } from '../store'
import { LocalPlayer, pixelZoom } from '../player'
import type { GameActors } from '../createGame'

/** 프로토타입용 가짜 추억. M4에서 봉인이 풀린 실제 사진과 글로 바꿔요. */
const SAMPLE = [
  { speaker: '도국', time: '1/1 15:20', text: '도착! 텐트가 생각보다 훨씬 크다' },
  { speaker: '마시멜로', time: '1/1 16:05', text: '장작 패는 거 생각보다 어려움…' },
  { speaker: '눈사람', time: '1/1 18:40', text: '고기 다 탔다. 그래도 맛있음' },
  { speaker: '도국', time: '1/1 23:59', text: '3, 2, 1… 해피 뉴 이어 2027!!' },
  { speaker: '마시멜로', time: '1/2 08:10', text: '아침 공기 미쳤다. 다들 아직 자는 중' },
  { speaker: '눈사람', time: '1/2 10:30', text: '내년에도 여기 오자. 약속' },
]

/** E-02 추억의 길: 사진 팻말이 시간순으로 서 있어요. */
export class RoadScene extends Phaser.Scene {
  private player!: LocalPlayer
  private signs: { x: number; y: number; speaker: string; text: string }[] = []
  private stageX = 0
  private leaving = false

  constructor() {
    super('road')
  }

  create() {
    this.leaving = false
    const actors: GameActors = this.registry.get('actors')
    const zoom = pixelZoom(this)
    const { map: data, width, height } = buildRoadMap(SAMPLE.length)
    const map = this.make.tilemap({ data, tileWidth: TILE, tileHeight: TILE })
    const ground = map.createLayer(0, map.addTilesetImage('tiles')!, 0, 0)!
    ground.setCollision([...BLOCKING])
    this.physics.world.setBounds(0, 0, width * TILE, height * TILE)

    const family = getComputedStyle(document.body).getPropertyValue('--font-galmuri11').trim() || 'monospace'
    const label = (x: number, y: number, text: string, color = '#F4E9D2') =>
      this.add
        .text(x, y, text, { fontFamily: family, fontSize: '11px', color, resolution: zoom * devicePixelRatio })
        .setOrigin(0.5, 1)
        .setScale(1 / zoom)
        .setDepth(20_000)

    // 팻말: 6칸 간격, 길 위쪽과 아래쪽을 번갈아
    this.signs = SAMPLE.map((m, i) => {
      const x = (6 + i * 6) * TILE
      const y = (i % 2 === 0 ? 5.6 : 9) * TILE
      const sign = this.add.image(x, y, 'sign').setOrigin(0.5, 1).setDepth(y)
      if (this.renderer.type === Phaser.WEBGL) sign.setLighting(true)
      label(x, y - 26, m.time, '#9C93B8')
      return { x, y: 6.5 * TILE, speaker: m.speaker, text: m.text }
    })
    label(3 * TILE, 5.2 * TILE, '← 글램핑장')
    this.stageX = (width - 3) * TILE
    this.add.rectangle(this.stageX, 6.5 * TILE, 3 * TILE, 5 * TILE, 0xff7a3d, 0.25).setDepth(1)
    label(this.stageX, 4 * TILE, 'RESULT', '#FFD15C')

    this.player = new LocalPlayer(this, actors.me.key, actors.me.nickname, 2.5 * TILE, 6.5 * TILE, zoom)
    this.physics.add.collider(this.player.sprite, ground)

    const cam = this.cameras.main
    cam.setZoom(zoom).setBounds(0, 0, width * TILE, height * TILE).startFollow(this.player.sprite, true, 0.15, 0.15)
    cam.setRoundPixels(true).setBackgroundColor('#14122B').fadeIn(400, 20, 18, 43)

    if (this.renderer.type === Phaser.WEBGL) {
      this.lights.enable().setAmbientColor(0x2e2a52)
      ground.setLighting(true)
      this.player.sprite.setLighting(true)
      this.player.light = this.lights.addLight(0, 0, 72, 0xfff0d0, 0.9)
      this.signs.forEach((s) => this.lights.addLight(s.x, s.y - 20, 40, 0xffd15c, 0.8))
      this.lights.addLight(this.stageX, 6.5 * TILE, 90, 0xff7a3d, 1.6)
    }
    gameStore.getState().setScene('road')
  }

  update() {
    this.player.update()
    const p = this.player.sprite
    const st = gameStore.getState()

    const near = this.signs.find((s) => Math.abs(s.x - p.x) < TILE * 1.2)
    if (near) st.setDialog({ speaker: near.speaker, text: near.text })
    else if (Math.abs(this.stageX - p.x) < TILE * 1.5)
      st.setDialog({ speaker: 'RESULT', text: `총 ${SAMPLE.length}장 · 가장 많이 찍은 사람: 도국 · 가장 긴 글: 마시멜로` })
    else st.setDialog(null)

    if (!this.leaving && p.x < 1.6 * TILE) {
      this.leaving = true
      this.registry.set('spawn', 'gate')
      this.cameras.main.fadeOut(300, 20, 18, 43)
      this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => this.scene.start('camp'))
    }
  }
}
