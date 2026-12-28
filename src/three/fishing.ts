import { keepInLake } from './lake'
import * as THREE from 'three'
import { Line2 } from 'three/examples/jsm/lines/Line2.js'
import { LineGeometry } from 'three/examples/jsm/lines/LineGeometry.js'
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js'
import { TITLE_FONT } from '@/config/fonts'
import { CAST_TIME, REEL_TIME, type FishStep, type Kind, type Loot } from '@/game/fishing'
import { sheep } from './newyear'
import type { Person } from './people'

const std = (color: string, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, ...o })
const add = (
  g: THREE.Object3D,
  geo: THREE.BufferGeometry,
  m: THREE.Material,
  x = 0,
  y = 0,
  z = 0,
  r: [number, number, number] = [0, 0, 0],
  s: [number, number, number] = [1, 1, 1],
) => {
  const o = new THREE.Mesh(geo, m)
  o.position.set(x, y, z)
  o.rotation.set(...r)
  o.scale.set(...s)
  o.castShadow = true
  g.add(o)
  return o
}
const ball = (r = 1) => new THREE.SphereGeometry(r, 20, 14)
const fan = (w: number, h: number) =>
  new THREE.ExtrudeGeometry(
    new THREE.Shape()
      .moveTo(0, 0)
      .quadraticCurveTo(w * 0.2, h * 0.7, w, h)
      .quadraticCurveTo(w * 0.72, 0, w, -h)
      .quadraticCurveTo(w * 0.2, -h * 0.7, 0, 0),
    {
      depth: 0.03,
      bevelEnabled: true,
      bevelSize: 0.015,
      bevelThickness: 0.015,
      bevelSegments: 2,
    },
  ).translate(0, 0, -0.015)

/** 입이 위(원점)로 가게 매달린 물고기 */
function fish(back: string, belly: string, { fat = 1, long = 1, spots = '', fin = back } = {}) {
  const g = new THREE.Group()
  const L = 0.42 * long
  const [b, w, f] = [std(back, { roughness: 0.45 }), std(belly, { roughness: 0.45 }), std(fin)]
  add(g, ball(), b, 0, 0, 0, [0, 0, 0], [L, 0.23 * fat, 0.15 * fat])
  add(g, ball(), w, 0.02, -0.035 * fat, 0, [0, 0, 0], [L * 0.93, 0.2 * fat, 0.152 * fat])
  add(g, fan(0.3, 0.24), f, L * 0.88, 0, 0)
  add(g, fan(0.24, 0.12), f, -0.02, 0.2 * fat, 0, [0, 0, 0.5])
  for (const s of [-1, 1]) {
    add(g, fan(0.17, 0.09), f, -L * 0.35, -0.06, s * 0.13 * fat, [0, -s * 0.6, -0.5])
    add(g, ball(0.05), std('#ffffff', { roughness: 0.3 }), -L * 0.66, 0.05, s * 0.1 * fat)
    add(g, ball(0.03), std('#1d1a2b', { roughness: 0.2 }), -L * 0.69, 0.055, s * 0.135 * fat)
  }
  if (spots)
    for (let i = 0; i < 9; i++) for (const s of [-1, 1]) add(g, ball(0.035), std(spots), -L * 0.4 + i * L * 0.13, 0.08 + (i % 2) * 0.05, s * 0.125 * fat, [0, 0, 0], [1, 1, 0.5])
  g.rotation.z = -Math.PI / 2
  g.position.y = -L
  return g
}

/** 낚은 것. 줄에 매달리는 곳이 원점이에요 */
export function catchModel(kind: Kind, cm: number) {
  const g = new THREE.Group()
  const big = (from: number, to: number) => THREE.MathUtils.clamp((cm - from) / (to - from), 0, 1)
  if (kind === 'crucian') g.add(fish('#a58a3c', '#f1dc98', { fat: 1.2 })).scale.setScalar(0.85 + big(12, 31) * 0.45)
  if (kind === 'smelt') g.add(fish('#9fc4d8', '#f3fbff', { fat: 0.6 })).scale.setScalar(0.65 + big(6, 14) * 0.25)
  if (kind === 'trout') g.add(fish('#6f8f86', '#f7b7a2', { long: 1.25, spots: '#3c4a4a', fin: '#e98a6a' })).scale.setScalar(0.9 + big(25, 58) * 0.35)
  if (kind === 'carp') g.add(fish('#f4643c', '#fff4e6', { fat: 1.3, long: 1.3, spots: '#fff4e6', fin: '#ffb08a' })).scale.setScalar(1.05 + big(52, 91) * 0.3)
  if (kind === 'crayfish') {
    const r = std('#d9452f', { roughness: 0.5 })
    for (let i = 0; i < 5; i++) add(g, ball(), r, 0, -0.2 - i * 0.11, 0, [0, 0, 0], [0.14 - i * 0.014, 0.09, 0.11 - i * 0.01])
    add(g, fan(0.2, 0.17), r, 0, -0.68, 0, [0, 0, -Math.PI / 2])
    for (const s of [-1, 1]) {
      add(g, new THREE.CapsuleGeometry(0.035, 0.22, 4, 8), r, s * 0.19, -0.12, 0, [0, 0, -s * 0.9])
      add(g, ball(), r, s * 0.32, 0.03, 0, [0, 0, -s * 0.3], [0.09, 0.15, 0.06])
      add(g, ball(), r, s * 0.23, 0.05, 0, [0, 0, s * 0.3], [0.045, 0.11, 0.05])
      for (let i = 0; i < 3; i++) add(g, new THREE.CapsuleGeometry(0.018, 0.14, 3, 6), r, s * 0.18, -0.3 - i * 0.1, 0, [0, 0, s * 1.1])
      add(g, ball(0.032), std('#1d1a2b', { roughness: 0.2 }), s * 0.06, -0.12, 0.09)
    }
    g.scale.setScalar(1.25)
  }
  if (kind === 'boot') {
    const [b, d] = [std('#8a5a34'), std('#4b3226')]
    add(g, new THREE.CylinderGeometry(0.17, 0.16, 0.5, 18), b, 0, -0.3, 0)
    add(g, new THREE.TorusGeometry(0.17, 0.035, 8, 20), d, 0, -0.06, 0, [Math.PI / 2, 0, 0])
    add(g, ball(), b, 0.13, -0.56, 0, [0, 0, 0], [0.29, 0.15, 0.17])
    add(g, new THREE.CapsuleGeometry(0.17, 0.26, 4, 14), d, 0.12, -0.68, 0, [0, 0, Math.PI / 2], [0.22, 1, 1])
    for (let i = 0; i < 3; i++) add(g, new THREE.CapsuleGeometry(0.014, 0.12, 3, 6), std('#f4e3bf'), 0.165, -0.24 - i * 0.09, 0, [Math.PI / 2, 0, 0])
    g.scale.setScalar(1.2)
  }
  if (kind === 'sock') {
    const [a, b] = [std('#f3efe4', { roughness: 1 }), std('#d8474f', { roughness: 1 })]
    for (let i = 0; i < 6; i++) add(g, new THREE.CylinderGeometry(0.12, 0.12, 0.09, 16), i % 2 ? a : b, 0, -0.06 - i * 0.085, 0)
    add(g, new THREE.CapsuleGeometry(0.12, 0.2, 6, 14), a, 0.1, -0.6, 0, [0, 0, 1.25])
    add(g, ball(0.125), b, 0.24, -0.645, 0)
    g.scale.setScalar(1.25)
  }
  if (kind === 'chest') {
    const [w, y] = [std('#9a5a2e'), std('#ffcf4a', { metalness: 0.5, roughness: 0.3, emissive: '#a06a00', emissiveIntensity: 0.4 })]
    add(g, new THREE.BoxGeometry(0.66, 0.34, 0.44), w, 0, -0.52, 0)
    // 뚜껑은 뒤쪽 경첩으로 열려요
    const lid = new THREE.Group()
    lid.name = 'lid'
    lid.position.set(0, -0.35, -0.22)
    w.side = THREE.DoubleSide
    add(lid, new THREE.CylinderGeometry(0.22, 0.22, 0.66, 20, 1, false, 0, Math.PI), w, 0, 0, 0.22, [0, 0, Math.PI / 2])
    add(lid, new THREE.TorusGeometry(0.07, 0.02, 8, 16), y, 0, 0.27, 0.22)
    for (const x of [-0.24, 0.24]) {
      add(g, new THREE.BoxGeometry(0.07, 0.36, 0.47), y, x, -0.52, 0)
      add(lid, new THREE.CylinderGeometry(0.235, 0.235, 0.07, 20, 1, false, 0, Math.PI), y, x, 0, 0.22, [0, 0, Math.PI / 2])
    }
    for (const s of [-1, 1]) add(g, new THREE.BoxGeometry(0.13, 0.15, 0.05), y, 0, -0.4, s * 0.235)
    g.add(lid)
    g.scale.setScalar(1.1)
  }
  if (kind === 'sheep') {
    const s = sheep('#c4343a')
    s.scale.setScalar(0.46)
    s.position.y = -0.92
    g.add(s)
  }
  return g
}

/** 보물상자에서 나온 것. 가운데가 원점이에요 */
export function lootModel(kind: Loot) {
  const g = new THREE.Group()
  if (kind === 'pass') {
    const c = document.createElement('canvas')
    c.width = 360
    c.height = 200
    const x = c.getContext('2d')!
    x.fillStyle = '#fff4d2'
    x.fillRect(0, 0, 360, 200)
    x.strokeStyle = '#d9434f'
    x.lineWidth = 10
    x.strokeRect(14, 14, 332, 172)
    x.fillStyle = '#d9434f'
    x.textAlign = 'center'
    x.font = `72px ${TITLE_FONT}`
    x.fillText('면제권', 180, 112)
    x.font = `30px ${TITLE_FONT}`
    x.fillText('벌칙 한 번 통과', 180, 160)
    const map = new THREE.CanvasTexture(c)
    map.colorSpace = THREE.SRGBColorSpace
    add(g, new THREE.BoxGeometry(0.86, 0.48, 0.03), new THREE.MeshStandardMaterial({ map, roughness: 0.6 }))
    for (const s of [-1, 1]) add(g, new THREE.CylinderGeometry(0.07, 0.07, 0.034, 16), std('#ffcf4a'), s * 0.43, 0, 0, [Math.PI / 2, 0, 0])
  }
  if (kind === 'duck') {
    const y = std('#ffd23f', { roughness: 0.35 })
    add(g, ball(), y, 0, -0.1, 0, [0, 0, 0], [0.36, 0.26, 0.3])
    add(g, ball(), y, 0.17, 0.2, 0, [0, 0, 0], [0.21, 0.2, 0.2])
    add(g, new THREE.ConeGeometry(0.13, 0.24, 14), y, -0.35, 0.03, 0, [0, 0, 0.9])
    add(g, ball(), std('#ff8a3c', { roughness: 0.4 }), 0.39, 0.17, 0, [0, 0, 0], [0.11, 0.045, 0.11])
    for (const s of [-1, 1]) {
      add(g, ball(0.035), std('#1d1a2b', { roughness: 0.2 }), 0.29, 0.26, s * 0.13)
      add(g, ball(), y, -0.06, -0.05, s * 0.27, [0, 0, 0.3], [0.19, 0.12, 0.06])
    }
  }
  if (kind === 'ramen') {
    const [cup, red] = [std('#fff6e4'), std('#e0463c')]
    add(g, new THREE.CylinderGeometry(0.33, 0.24, 0.52, 28), cup)
    add(g, new THREE.CylinderGeometry(0.315, 0.268, 0.26, 28, 1, true), red, 0, 0.0, 0, [0, 0, 0], [1.03, 1, 1.03])
    add(g, new THREE.TorusGeometry(0.33, 0.025, 8, 32), cup, 0, 0.26, 0, [Math.PI / 2, 0, 0])
    add(g, new THREE.CylinderGeometry(0.325, 0.325, 0.02, 28), std('#ffcf4a'), 0, 0.27, 0)
    for (const x of [-0.05, 0.05]) add(g, new THREE.CylinderGeometry(0.018, 0.014, 0.9, 8), std('#a5703f'), x, 0.42, 0.05, [0.5, 0, -0.5])
  }
  if (kind === 'teeth') {
    const [gum, white] = [std('#f0808a', { roughness: 0.4 }), std('#fffdf5', { roughness: 0.25 })]
    for (const s of [-1, 1]) {
      const jaw = new THREE.Group()
      add(jaw, new THREE.TorusGeometry(0.28, 0.085, 12, 28, Math.PI), gum, 0, 0, 0, [Math.PI / 2, 0, 0], [1, 1, 1.1])
      for (let i = 0; i < 9; i++) {
        const a = ((i + 0.5) / 9) * Math.PI
        add(jaw, ball(), white, Math.cos(a) * 0.28, -s * 0.1, Math.sin(a) * 0.28, [0, 0, 0], [0.05, 0.085, 0.05])
      }
      jaw.position.set(0, s * 0.17 + (s > 0 ? 0.02 : 0), -0.1)
      jaw.rotation.x = -s * 0.2
      g.add(jaw)
    }
  }
  if (kind === 'gold') {
    const y = std('#ffc22e', { metalness: 0.55, roughness: 0.28, emissive: '#a86400', emissiveIntensity: 0.35 })
    const bar = new THREE.CylinderGeometry(0.17, 0.24, 0.22, 4, 1).rotateY(Math.PI / 4)
    for (const [x, py] of [
      [-0.27, -0.16],
      [0.27, -0.16],
      [0, 0.07],
    ])
      add(g, bar, y, x, py, 0, [0, 0, 0], [1.05, 1, 1.9])
  }
  return g
}

const WATER = 0.12
const HANG = 0.62
const ease = (v: number) => v * v * (3 - 2 * v)

/** 낚싯대를 든 한 사람: 낚싯대, 줄, 찌, 물결, 물방울, 물속 그림자, 낚은 것 */
export class Angler {
  /** 찌가 떨어지는 자리 */
  readonly spot = new THREE.Vector3()
  /** 낚은 것이 매달린 자리 (카메라가 봐요) */
  readonly prize = new THREE.Vector3()
  private rod = new THREE.Group()
  private tip = new THREE.Object3D()
  private water = new THREE.Group()
  private bob = new THREE.Group()
  /** 입질 느낌표 */
  private alert = new THREE.Group()
  private line: Line2
  private points = new Float32Array(15 * 3)
  private rings: THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>[] = []
  private drops: THREE.InstancedMesh
  private specks = Array.from({ length: 26 }, () => ({ p: new THREE.Vector3(0, -9, 0), v: new THREE.Vector3() }))
  private shade: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>
  /** 어두운 물에서도 그림자가 보이게 두르는 밝은 테두리 */
  private rim: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>
  private got?: THREE.Group
  private lid?: THREE.Object3D
  private loot?: THREE.Group
  private lootAt = 0
  private step: FishStep = 'ready'
  private age = 0
  private wait = 3
  private wet = false
  private spin = Math.random() * 6
  private ringAt = 0
  private kind: Kind = 'crucian'
  private cm = 20
  private t1 = new THREE.Vector3()
  private from = new THREE.Vector3()

  constructor(
    private scene: THREE.Scene,
    private who: Person,
  ) {
    const [wood, grip, metal] = [std('#c98b4a'), std('#3d2f4a'), std('#ffc55c', { metalness: 0.4, roughness: 0.35 })]
    add(this.rod, new THREE.CylinderGeometry(0.012, 0.035, 2, 8), wood, 0, 1.15, 0)
    add(this.rod, new THREE.CylinderGeometry(0.05, 0.055, 0.5, 10), grip, 0, 0.02, 0)
    add(this.rod, new THREE.CylinderGeometry(0.1, 0.1, 0.09, 16), metal, 0, 0.36, 0.09, [0, 0, Math.PI / 2])
    this.tip.position.y = 2.14
    this.rod.add(this.tip)
    this.rod.rotation.x = 0.6 // 호수 쪽으로 기울여요
    who.bone('handslotr')?.add(this.rod)

    const [red, white] = [
      std('#e8483f', { roughness: 0.35, emissive: '#ff3a2a', emissiveIntensity: 0.45 }),
      std('#fffaf0', { roughness: 0.35, emissive: '#ffffff', emissiveIntensity: 0.25 }),
    ]
    add(this.bob, new THREE.SphereGeometry(0.15, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), red)
    add(this.bob, new THREE.SphereGeometry(0.15, 18, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), white)
    add(this.bob, new THREE.CylinderGeometry(0.02, 0.02, 0.22, 8), red, 0, 0.22, 0)
    this.bob.scale.setScalar(1.35)
    const yell = new THREE.MeshBasicMaterial({ color: '#ffd23f' })
    add(this.alert, new THREE.CylinderGeometry(0.17, 0.08, 0.62, 14), yell, 0, 0.55, 0)
    add(this.alert, ball(0.12), yell, 0, 0.06, 0)
    this.alert.visible = false
    this.water.add(this.alert)
    const g = new LineGeometry()
    g.setPositions(this.points)
    this.line = new Line2(g, new LineMaterial({ color: '#f7f3ff', linewidth: 1.8, transparent: true, opacity: 0.85 }))
    this.line.frustumCulled = false
    for (let i = 0; i < 4; i++) {
      const r = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 40), new THREE.MeshBasicMaterial({ color: '#e8f6ff', transparent: true, opacity: 0, depthWrite: false }))
      r.rotation.x = -Math.PI / 2
      r.userData.age = 9
      r.renderOrder = 3
      this.rings.push(r)
      this.water.add(r)
    }
    this.drops = new THREE.InstancedMesh(new THREE.SphereGeometry(0.055, 8, 6), new THREE.MeshBasicMaterial({ color: '#dff3ff' }), this.specks.length)
    this.drops.frustumCulled = false
    const body = new THREE.Shape().ellipse(0, 0, 0.5, 0.17, 0, Math.PI * 2, false, 0)
    const tail = new THREE.Shape().moveTo(-0.42, 0).lineTo(-0.78, 0.2).lineTo(-0.68, 0).lineTo(-0.78, -0.2)
    this.shade = new THREE.Mesh(
      new THREE.ShapeGeometry([body as THREE.Shape, tail as THREE.Shape]).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: '#07102e', transparent: true, opacity: 0, depthWrite: false }),
    )
    this.shade.renderOrder = 2
    this.rim = new THREE.Mesh(this.shade.geometry, new THREE.MeshBasicMaterial({ color: '#a8e6ff', transparent: true, opacity: 0, depthWrite: false }))
    this.rim.renderOrder = 1
    this.rim.scale.set(1.08, 1, 1.18)
    this.rim.position.y = -0.004
    this.shade.add(this.rim)
    this.water.add(this.bob, this.line, this.drops, this.shade)
    scene.add(this.water)
  }

  show(on: boolean) {
    this.rod.visible = this.water.visible = on
  }
  /** 서 있는 곳에서 바라보는 쪽 물 위로 찌를 정해요 */
  aim(x: number, z: number, heading: number) {
    this.spot.set(x + Math.sin(heading) * 5.6 + 0.5, WATER, z + Math.cos(heading) * 5.6)
    keepInLake(this.spot, 0.78)
  }
  set(step: FishStep, o: { wait?: number; kind?: Kind; cm?: number } = {}) {
    if (o.wait) this.wait = o.wait
    if (o.kind) this.kind = o.kind
    if (o.cm) this.cm = o.cm
    if (step === this.step) return
    this.step = step
    this.age = 0
    if (step !== 'got') this.drop()
    if (step === 'cast' || step === 'ready') this.wet = false
    if (step === 'missed') this.splash(8)
    if (step === 'wait' && !this.wet) this.land()
    if (step === 'got') {
      this.got = catchModel(this.kind, this.cm)
      this.lid = this.got.getObjectByName('lid')
      this.water.add(this.got)
      this.from.copy(this.bob.position)
      this.splash(26)
    }
  }
  /** 상자를 열어요. 뚜껑이 젖혀지고 물건이 솟아올라요 */
  open(kind: Loot | null) {
    if (!kind || this.loot || !this.got || !this.lid) return
    this.loot = lootModel(kind)
    this.lootAt = this.age
    this.loot.position.y = -0.45
    this.got.add(this.loot)
  }
  private land() {
    this.wet = true
    this.bob.position.copy(this.spot)
    this.splash(12)
  }
  private drop() {
    if (!this.got) return
    this.water.remove(this.got)
    this.got.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return
      o.geometry.dispose()
      ;(o.material as THREE.Material).dispose()
    })
    this.got = this.lid = this.loot = undefined
  }
  private splash(n: number) {
    const p = this.bob.position
    this.specks.slice(0, n).forEach((s, i) => {
      const a = i * 2.4
      s.p.set(p.x, WATER, p.z)
      s.v.set(Math.cos(a) * (0.5 + (i % 5) * 0.28), 2 + (i % 4) * 0.7, Math.sin(a) * (0.5 + (i % 5) * 0.28))
    })
    this.ripple()
  }
  private wakeAt = false
  private ripple(at = this.bob.position) {
    const r = this.rings.reduce((a, b) => (a.userData.age > b.userData.age ? a : b))
    r.userData.age = 0
    r.position.set(at.x, WATER + 0.01, at.z)
  }
  private act() {
    const p = this.who
    const { step, age } = this
    if (step === 'cast') p.play('Fishing_Cast', { once: true, speed: 1.15 })
    else if (step === 'bite') p.play('Fishing_Bite', { fade: 0.08 })
    else if (step === 'reel') p.play('Fishing_Struggling', { fade: 0.12, speed: 1.3 })
    else if (step === 'got') p.play(age < 2.3 ? 'Fishing_Catch' : 'Fishing_Idle', { fade: 0.2, once: age < 2.3, speed: 1.3 })
    else p.play('Fishing_Idle')
  }

  update(dt: number, t: number) {
    this.age += dt
    const { step, age, bob } = this
    this.act()
    this.rod.updateWorldMatrix(true, true)
    const tip = this.tip.getWorldPosition(this.t1)
    const rest = tip.y - HANG

    // 찌
    bob.visible = step !== 'got'
    if (step === 'ready') bob.position.set(tip.x, rest, tip.z)
    if (step === 'cast') {
      const go = 1.05 // 이때 손을 놓아요
      if (age < go) {
        bob.position.lerp(new THREE.Vector3(tip.x, rest, tip.z), 1 - Math.exp(-16 * dt))
        this.from.copy(bob.position)
      } else if (!this.wet) {
        const v = Math.min(1, (age - go) / (CAST_TIME - go))
        bob.position.lerpVectors(this.from, this.spot, v)
        bob.position.y += Math.sin(v * Math.PI) * 1.5
        if (v >= 1) this.land()
      }
    }
    if (step === 'wait' || step === 'missed') bob.position.set(this.spot.x, WATER + 0.03 + Math.sin(t * 2.6) * 0.03, this.spot.z)
    if (step === 'bite') bob.position.set(this.spot.x + Math.sin(t * 31) * 0.05, WATER - 0.17 + Math.sin(t * 22) * 0.07, this.spot.z)
    if (step === 'reel') {
      const v = Math.min(1, age / REEL_TIME)
      const near = this.who.root.position
      bob.position.set(
        THREE.MathUtils.lerp(this.spot.x, near.x + 0.5, v * 0.55) + Math.sin(t * 7) * 0.4 * (1 - v * 0.6),
        WATER - 0.08 + Math.sin(t * 25) * 0.05,
        THREE.MathUtils.lerp(this.spot.z, near.z - 1.6, v * 0.55),
      )
    }
    bob.rotation.set(Math.sin(t * 2.1) * 0.12, 0, Math.sin(t * 1.7) * 0.12)

    this.alert.visible = step === 'bite'
    this.alert.position.set(this.spot.x, WATER + 0.6 + Math.abs(Math.sin(t * 9)) * 0.18, this.spot.z)
    this.alert.scale.setScalar(Math.min(1.7, age * 11))

    // 물결과 물방울
    this.ringAt -= dt
    if (this.ringAt < 0 && ['wait', 'bite', 'reel'].includes(step)) {
      // 기다릴 때는 찌와 물고기 쪽에서 번갈아 물결이 일어요
      this.wakeAt = !this.wakeAt
      this.ripple(step === 'wait' && this.wakeAt ? this.shade.position : this.bob.position)
      this.ringAt = step === 'wait' ? 0.75 : 0.28
      if (step === 'reel') this.splash(9)
    }
    for (const r of this.rings) {
      const a = (r.userData.age += dt)
      r.scale.setScalar(0.2 + a * 0.9)
      r.material.opacity = Math.max(0, 0.6 - a * 0.42)
    }
    const m = new THREE.Matrix4()
    this.specks.forEach((s, i) => {
      s.v.y -= 9 * dt
      s.p.addScaledVector(s.v, dt)
      if (s.p.y < WATER) s.p.y = -9
      this.drops.setMatrixAt(i, m.makeTranslation(s.p))
    })
    this.drops.instanceMatrix.needsUpdate = true

    // 물속 그림자가 맴돌다가 점점 가까이 와요
    const sh = this.shade
    const seen = step === 'wait' ? Math.min(1, age) * 0.72 : step === 'bite' || step === 'reel' ? 0.8 : 0
    sh.material.opacity += (seen - sh.material.opacity) * Math.min(1, dt * 5)
    this.rim.material.opacity = sh.material.opacity * (0.85 + Math.sin(t * 4) * 0.15)
    if (step === 'wait') {
      const v = Math.min(1, age / this.wait)
      const rad = 0.55 + (1 - ease(v)) * 2
      this.spin += (dt * (1.5 - v * 0.5)) / Math.max(0.8, rad)
      sh.position.set(this.spot.x + Math.cos(this.spin) * rad, WATER, this.spot.z + Math.sin(this.spin) * rad)
      keepInLake(sh.position, 0.86) // 물가 모래밭으로 올라오지 않게
      sh.rotation.y = -this.spin - Math.PI / 2 + Math.sin(t * 5) * 0.12
    } else if (step === 'bite' || step === 'reel') {
      sh.position.lerp(new THREE.Vector3(bob.position.x, WATER, bob.position.z), Math.min(1, dt * 9))
      sh.rotation.y += Math.sin(t * 24) * 0.06
    }

    // 낚은 것: 물 위로 튀어 올라 낚싯줄에 매달려요
    let end = bob.position
    if (this.got) {
      const v = Math.min(1, age / 0.75)
      // 낚싯대 끝에 매달되, 얼굴은 가리지 않게 해요
      const at = this.who.root.position
      this.prize.set(Math.min(tip.x, at.x - 0.95), tip.y - HANG, tip.z)
      this.got.position.lerpVectors(this.from, this.prize, ease(v))
      this.got.position.y += Math.sin(v * Math.PI) * 1.2
      const calm = Math.exp(-Math.max(0, age - 0.6) * 0.7)
      this.got.rotation.set(0, Math.PI + (v < 1 ? (v - 1) * 9 : -0.3 + Math.sin(t * 1.3) * 0.5), Math.sin(t * 15) * 0.32 * calm + Math.sin(t * 2) * 0.05)
      end = this.got.position
      if (this.loot && this.lid) {
        const o = Math.min(1, (this.age - this.lootAt) / 0.7)
        this.lid.rotation.x = -1.9 * ease(o)
        this.loot.position.y = -0.45 + ease(o) * 0.62 + Math.sin(t * 2.4) * 0.03 * o
        this.loot.scale.setScalar(0.2 + 0.85 * ease(o))
        this.loot.position.z = 0.3 * ease(o)
        // 솟아오른 물건이 위쪽 안내 글씨에 가리지 않게 상자를 조금 내려요
        const low = Math.min(this.got.position.y, at.y + 1.8)
        this.got.position.y += (low - this.got.position.y) * ease(o)
        this.got.rotation.set(0, Math.PI - 0.25 + Math.sin(t * 1.1) * 0.12, 0)
      }
    }
    // 낚싯줄: 기다릴 때는 느슨하게, 당길 때는 팽팽하게
    const sag = step === 'wait' || step === 'missed' ? 0.55 : step === 'cast' ? 0.3 : 0.03
    for (let i = 0; i < 15; i++) {
      const v = i / 14
      this.points[i * 3] = tip.x + (end.x - tip.x) * v
      this.points[i * 3 + 1] = tip.y + (end.y + (this.got ? 0 : 0.3) - tip.y) * v - Math.sin(v * Math.PI) * sag
      this.points[i * 3 + 2] = tip.z + (end.z - tip.z) * v
    }
    ;(this.line.geometry as LineGeometry).setPositions(this.points)
  }

  dispose() {
    this.drop()
    this.rod.removeFromParent()
    this.scene.remove(this.water)
    for (const g of [this.rod, this.water])
      g.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return
        o.geometry.dispose()
        ;(o.material as THREE.Material).dispose()
      })
  }
}
