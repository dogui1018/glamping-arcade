import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { HAND_FONT, TITLE_FONT } from '@/config/fonts'

/** 제야의 종: 작은 종각과 당목, 그리고 소원을 거는 줄 */
const std = (color: string, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, ...o })
/** 당목이 종에 닿는 때 (초) */
export const HIT_AT = 0.55

export class BellHouse {
  readonly root = new THREE.Group()
  private bell = new THREE.Group()
  private log = new THREE.Group()
  private waves: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>[] = []
  private age = 99
  /** 카메라를 가릴 때 흐리게 할 재질들 */
  readonly mats: THREE.Material[]

  constructor() {
    const [stone, red, green, tile, gold, bronze, wood, rope] = [
      std('#a9a0b4'),
      std('#b8443c'),
      std('#2f7a68'),
      std('#3d4a63', { roughness: 0.65 }),
      std('#f0bd4a', { metalness: 0.4, roughness: 0.35 }),
      std('#6d8f7c', { metalness: 0.55, roughness: 0.38 }),
      std('#8a5a38'),
      std('#e6d3a8'),
    ]
    const add = (geo: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D = this.root) => {
      const o = new THREE.Mesh(geo, m)
      o.position.set(x, y, z)
      o.castShadow = o.receiveShadow = true
      parent.add(o)
      return o
    }
    add(new RoundedBoxGeometry(3.5, 0.24, 3.5, 2, 0.06), stone, 0, 0.12, 0)
    for (const x of [-1.3, 1.3])
      for (const z of [-1.3, 1.3]) {
        add(new THREE.CylinderGeometry(0.13, 0.15, 2.7, 16), red, x, 1.58, z)
        add(new THREE.CylinderGeometry(0.21, 0.24, 0.16, 16), stone, x, 0.3, z)
      }
    // 단청: 초록 보와 금색 띠
    for (const s of [-1.3, 1.3]) {
      add(new RoundedBoxGeometry(3.1, 0.26, 0.2, 2, 0.04), green, 0, 2.86, s)
      add(new RoundedBoxGeometry(0.2, 0.26, 3.1, 2, 0.04), green, s, 2.86, 0)
      for (const k of [-0.65, 0, 0.65]) {
        add(new RoundedBoxGeometry(0.2, 0.16, 0.24, 2, 0.03), gold, k, 2.86, s)
        add(new RoundedBoxGeometry(0.24, 0.16, 0.2, 2, 0.03), gold, s, 2.86, k)
      }
    }
    add(new RoundedBoxGeometry(3.3, 0.14, 3.3, 2, 0.04), red, 0, 3.05, 0)
    // 끝이 살짝 들린 기와지붕
    const pts = [
      [2.62, 3.22],
      [2.55, 3.1],
      [2.1, 3.24],
      [1.5, 3.5],
      [0.9, 3.86],
      [0.45, 4.2],
      [0.16, 4.4],
      [0.001, 4.42],
    ].map(([x, y]) => new THREE.Vector2(x, y))
    const roof = new THREE.LatheGeometry(pts, 4)
    const p = roof.attributes.position
    // 네 귀퉁이를 들어 올려요
    for (let i = 0; i < p.count; i++) {
      const r = Math.hypot(p.getX(i), p.getZ(i))
      if (r > 1.6) p.setY(i, p.getY(i) + (r - 1.6) * 0.24)
    }
    roof.computeVertexNormals()
    const tiles = std('#3d4a63', { roughness: 0.65, side: THREE.DoubleSide, flatShading: true })
    add(roof, tiles, 0, 0, 0).rotation.y = Math.PI / 4
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + Math.PI / 4
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(Math.cos(a) * 0.12, 4.46, Math.sin(a) * 0.12),
        new THREE.Vector3(Math.cos(a) * 0.95, 3.88, Math.sin(a) * 0.95),
        new THREE.Vector3(Math.cos(a) * 1.75, 3.47, Math.sin(a) * 1.75),
        new THREE.Vector3(Math.cos(a) * 2.6, 3.48, Math.sin(a) * 2.6),
      ])
      add(new THREE.TubeGeometry(curve, 20, 0.085, 8), tile, 0, 0, 0)
      add(new THREE.SphereGeometry(0.12, 12, 10), gold, Math.cos(a) * 2.64, 3.5, Math.sin(a) * 2.64)
    }
    add(new THREE.SphereGeometry(0.2, 18, 14), gold, 0, 4.56, 0)

    // 종 (위쪽 고리를 축으로 흔들려요)
    const body = new THREE.LatheGeometry(
      [
        [0.001, 0],
        [0.26, -0.02],
        [0.42, -0.12],
        [0.5, -0.34],
        [0.57, -0.75],
        [0.62, -1.15],
        [0.61, -1.42],
        [0.58, -1.55],
        [0.51, -1.55],
        [0.5, -1.2],
      ].map(([x, y]) => new THREE.Vector2(x, y)),
      40,
    )
    bronze.side = THREE.DoubleSide
    add(body, bronze, 0, 0, 0, this.bell)
    for (const [y, r] of [
      [-0.3, 0.5],
      [-1.38, 0.622],
    ])
      add(new THREE.TorusGeometry(r, 0.035, 10, 44).rotateX(Math.PI / 2), gold, 0, y, 0, this.bell)
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2
      add(new THREE.CylinderGeometry(0.15, 0.15, 0.05, 20).rotateX(Math.PI / 2), gold, Math.sin(a) * 0.59, -0.98, Math.cos(a) * 0.59, this.bell).rotation.y = a
    }
    add(new THREE.TorusGeometry(0.13, 0.05, 10, 24), gold, 0, 0.1, 0, this.bell)
    this.bell.position.y = 2.66
    this.root.add(this.bell)

    // 당목: 줄 두 가닥에 매단 통나무
    add(new THREE.CylinderGeometry(0.13, 0.13, 1.5, 18).rotateX(Math.PI / 2), wood, 0, 0, 0, this.log)
    for (const z of [-0.62, 0.62]) add(new THREE.CylinderGeometry(0.145, 0.145, 0.09, 18).rotateX(Math.PI / 2), gold, 0, 0, z, this.log)
    for (const z of [-0.45, 0.45]) add(new THREE.CylinderGeometry(0.018, 0.018, 1.3, 6), rope, 0, 0.72, z, this.log)
    this.log.position.set(0, 1.68, 1.62)
    this.root.add(this.log)

    // 울림: 종에서 퍼져 나가는 금빛 고리
    for (let i = 0; i < 4; i++) {
      const o = new THREE.Mesh(
        new THREE.TorusGeometry(1, 0.022, 8, 64).rotateX(Math.PI / 2),
        new THREE.MeshBasicMaterial({ color: '#ffe08a', transparent: true, opacity: 0, depthWrite: false }),
      )
      o.position.y = 1.65
      o.visible = false
      this.waves.push(o)
      this.root.add(o)
    }
    this.mats = [red, green, tile, tiles, gold, bronze, wood, rope]
    this.mats.forEach((m) => (m.transparent = true))
  }
  ring() {
    this.age = 0
  }
  update(dt: number) {
    this.age += dt
    const a = this.age
    // 뒤로 당겼다가 쿵
    const back =
      a < 0.35
        ? Math.sin((a / 0.35) * (Math.PI / 2))
        : a < HIT_AT
          ? 1 - ((a - 0.35) / (HIT_AT - 0.35)) ** 2 * 1.55
          : -0.55 * Math.exp(-(a - HIT_AT) * 2.2) * Math.cos((a - HIT_AT) * 5)
    this.log.position.z = 1.62 + back * 0.42
    const h = a - HIT_AT
    this.bell.rotation.x = h > 0 ? -0.11 * Math.exp(-h * 0.7) * Math.sin(h * 4.2) : 0
    this.waves.forEach((w, i) => {
      const v = (h - i * 0.42) / 2.1
      w.visible = v > 0 && v < 1
      if (!w.visible) return
      w.scale.setScalar(0.7 + v * 4.6)
      w.material.opacity = (1 - v) ** 1.5 * 0.8
    })
  }
}

export type Wish = { id: string; nickname: string; body: string }
/** 소원을 적은 종이를 거는 줄. 여덟 장까지 보여요 */
export class WishRack {
  readonly root = new THREE.Group()
  private tags: { pivot: THREE.Group; canvas: HTMLCanvasElement; map: THREE.CanvasTexture }[] = []
  private shown = ''
  constructor() {
    const [wood, rope] = [std('#8a4b34'), std('#e6d3a8')]
    const add = (geo: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number) => {
      const o = new THREE.Mesh(geo, m)
      o.position.set(x, y, z)
      o.castShadow = true
      this.root.add(o)
      return o
    }
    for (const x of [-1.62, 1.62]) {
      add(new THREE.CylinderGeometry(0.08, 0.1, 2.7, 12), wood, x, 1.35, 0)
      add(new THREE.SphereGeometry(0.13, 14, 10), std('#f0bd4a', { metalness: 0.4, roughness: 0.35 }), x, 2.74, 0)
    }
    add(new RoundedBoxGeometry(3.7, 0.16, 0.2, 2, 0.04), wood, 0, 2.5, 0)
    for (const y of [2.2, 1.3]) add(new THREE.CylinderGeometry(0.02, 0.02, 3.24, 6).rotateZ(Math.PI / 2), rope, 0, y, 0.05)
    for (let i = 0; i < 8; i++) {
      const canvas = Object.assign(document.createElement('canvas'), { width: 256, height: 280 })
      const map = new THREE.CanvasTexture(canvas)
      map.colorSpace = THREE.SRGBColorSpace
      const pivot = new THREE.Group()
      pivot.position.set(-1.17 + (i % 4) * 0.78, i < 4 ? 2.2 : 1.3, 0.08)
      const card = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.744), new THREE.MeshBasicMaterial({ map, side: THREE.DoubleSide, toneMapped: false }))
      card.position.y = -0.4
      pivot.add(card)
      pivot.visible = false
      this.root.add(pivot)
      this.tags.push({ pivot, canvas, map })
    }
    this.set([])
  }
  set(list: Wish[]) {
    const key = JSON.stringify(list)
    if (key === this.shown) return
    this.shown = key
    const last = list.slice(-8)
    void document.fonts
      .load(`40px ${HAND_FONT}`, last.map((w) => w.body + w.nickname).join(''))
      .catch(() => {})
      .then(() => {
        if (key !== this.shown) return
        this.tags.forEach((t, i) => {
          const w = last[i]
          t.pivot.visible = !!w || (!last.length && i === 1)
          this.write(t.canvas, w ?? { body: '첫 소원을 걸어 주세요', nickname: '' }, i)
          t.map.needsUpdate = true
        })
      })
  }
  private write(c: HTMLCanvasElement, w: { body: string; nickname: string }, i: number) {
    const g = c.getContext('2d')!
    g.fillStyle = ['#fff6e0', '#ffe3e0', '#e6f1ff', '#e8f7e2'][i % 4]
    g.fillRect(0, 0, 256, 280)
    g.fillStyle = ['#d9434f', '#e0913a', '#3f7fc4', '#2f9a6c'][i % 4]
    g.fillRect(0, 0, 256, 34)
    g.beginPath()
    g.fillStyle = '#fff6e0'
    g.arc(128, 17, 8, 0, 7)
    g.fill()
    g.textAlign = 'center'
    g.fillStyle = '#3a2a3e'
    // 글이 길면 조금 작게
    let size = 46
    let lines: string[] = []
    for (; size > 26; size -= 3) {
      g.font = `${size}px ${HAND_FONT}`
      lines = []
      let line = ''
      for (const word of w.body.split(' ')) {
        let rest = line ? `${line} ${word}` : word
        if (g.measureText(rest).width > 226 && line) {
          lines.push(line)
          rest = word
        }
        while (g.measureText(rest).width > 226) {
          let n = rest.length - 1
          while (g.measureText(rest.slice(0, n)).width > 226) n--
          lines.push(rest.slice(0, n))
          rest = rest.slice(n)
        }
        line = rest
      }
      lines.push(line)
      if (lines.length * size * 1.02 < 184) break
    }
    lines.forEach((l, k) => g.fillText(l, 128, 142 + size * 0.3 + (k - (lines.length - 1) / 2) * size * 1.02))
    g.fillStyle = '#a5503c'
    g.font = `24px ${TITLE_FONT}`
    g.fillText(w.nickname, 128, 264)
  }
  update(t: number) {
    this.tags.forEach(({ pivot }, i) => (pivot.rotation.x = 0.06 + Math.sin(t * 1.5 + i * 1.3) * 0.07))
  }
}
