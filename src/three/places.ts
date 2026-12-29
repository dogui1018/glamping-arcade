import * as THREE from 'three'
import { BODY_FONT, TITLE_FONT } from '@/config/fonts'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { SEAL_TIME, scene3d } from '@/game/scene3d'
import type { SpotId } from '@/game/spots'
import type { Person } from './people'

/** 스팟을 열면 창 대신 그 자리로 다가가요: 캐릭터가 설 곳, 보는 쪽, 카메라 자리와 보는 곳 */
type V3 = [number, number, number]
export const CLOSEUP: Partial<Record<SpotId, { x: number; z: number; face: number; eye: V3; look: V3 }>> = {
  fire: { x: 2, z: -1.85, face: 0, eye: [0, 2.5, 5.9], look: [0, 1.3, -1.6] },
  sheep: { x: -3.4, z: 14.6, face: -2.35, eye: [-1.7, 2.7, 19.4], look: [-3.5, 2, 13] },
  arcade: { x: 6.3, z: -2.9, face: 2.75, eye: [8.3, 2.5, 1.6], look: [8.3, 1.55, -5.6] },
  tent: { x: -0.4, z: -5.9, face: 0.5, eye: [0.9, 2.6, -1.3], look: [0.6, 2, -9] },
  info: { x: 0.3, z: 12.6, face: 0, eye: [0.3, 2.6, 19.6], look: [0.3, 0.75, 10.4] },
  photo: { x: -8.1, z: -1.7, face: 0.3, eye: [-8.3, 2.1, 3.2], look: [-6.1, 1.6, -2.6] },
  bell: { x: 5.6, z: 13.5, face: 1.2, eye: [8.6, 2.6, 20.4], look: [6.7, 1.95, 13.4] },
  gate: { x: 22.2, z: 6.3, face: Math.PI, eye: [21.6, 2.3, -4.2], look: [21.6, 3.1, 6] },
}

const std = (color: string, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, ...o })
const mesh = (g: THREE.Object3D, geo: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => {
  const o = new THREE.Mesh(geo, m)
  o.position.set(x, y, z)
  o.castShadow = true
  g.add(o)
  return o
}
const wipe = (g: THREE.Object3D) => {
  g.removeFromParent()
  g.traverse((o) => {
    if (!(o instanceof THREE.Mesh) && !(o instanceof THREE.Sprite)) return
    if (o instanceof THREE.Mesh) o.geometry.dispose()
    o.material.map?.dispose()
    o.material.dispose()
  })
}
const outBack = (v: number) => 1 + 2.7 * (v - 1) ** 3 + 1.7 * (v - 1) ** 2

const TOAST = ['#fff8ec', '#f8dfb0', '#e0a054', '#b06a30', '#2e211f'].map((c) => new THREE.Color(c))

/** 꼬치에 꽂은 마시멜로. 익은 정도에 따라 색이 변하고, 타면 연기가 나요 */
export class Skewer {
  private stick = new THREE.Group()
  private puff = new THREE.Group()
  private smoke: { o: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>; a: number }[] = []
  private skin = std(TOAST[0].getStyle(), { roughness: 0.85 })
  private at = new THREE.Vector3()
  private marsh: THREE.Mesh
  private flame: THREE.Mesh
  constructor(
    scene: THREE.Scene,
    private who: Person,
  ) {
    mesh(this.stick, new THREE.CylinderGeometry(0.018, 0.03, 1.75, 8), std('#9a6a42'), 0, 0.75, 0)
    this.marsh = mesh(this.stick, new THREE.CapsuleGeometry(0.13, 0.1, 6, 18), this.skin, 0, 1.52, 0)
    this.flame = mesh(this.stick, new THREE.ConeGeometry(0.12, 0.42, 12), new THREE.MeshBasicMaterial({ color: '#ff9a3c', transparent: true, opacity: 0.85 }), 0, 1.72, 0)
    this.stick.scale.setScalar(0.78) // 불꽃에 파묻히지 않는 길이
    who.bone('handslotr')?.add(this.stick)
    for (let i = 0; i < 7; i++) {
      const o = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), new THREE.MeshBasicMaterial({ color: '#5a5262', transparent: true, opacity: 0, depthWrite: false }))
      this.puff.add(o)
      this.smoke.push({ o, a: i / 7 })
    }
    scene.add(this.puff)
  }
  show(on: boolean) {
    this.stick.visible = this.puff.visible = on
  }
  private now = new THREE.Quaternion()
  private set = false
  /** 손이 어느 쪽으로 꺾여 있든, 구울 때는 꼬치가 불을 똑바로 향하고 꺼내면 위로 들어 올려요 */
  private point(dt: number, up: boolean) {
    const hand = this.stick.parent
    if (!hand) return
    hand.updateWorldMatrix(true, false)
    const at = hand.getWorldPosition(new THREE.Vector3())
    // 카메라를 보고 서 있어서, 오른손 바깥쪽으로 기울이면 얼굴을 가리지 않아요
    const dir = up ? new THREE.Vector3(-0.34, 1, 0.1) : new THREE.Vector3(-at.x, 1.45 - at.y, -at.z)
    const want = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize())
    if (this.set) this.now.slerp(want, 1 - Math.exp(-8 * dt))
    else this.now.copy(want)
    this.set = true
    this.stick.quaternion.copy(hand.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(this.now))
  }
  update(dt: number, t: number, heat = scene3d.getState().heat, roast = scene3d.getState().roast) {
    const v = heat * 4
    const i = Math.min(3, Math.floor(v))
    this.skin.color.lerpColors(TOAST[i], TOAST[i + 1], v - i)
    this.marsh.scale.setScalar(2.1 + Math.min(heat, 0.8) * 0.28 + (roast === 'roasting' ? Math.sin(t * 9) * 0.02 : 0))
    this.point(dt, roast === 'done')
    this.flame.visible = heat >= 0.8
    this.flame.scale.set(1 + Math.sin(t * 21) * 0.15, 1 + Math.sin(t * 17) * 0.2, 1)
    this.marsh.getWorldPosition(this.at)
    const some = heat >= 0.8 ? 0.6 : heat > 0.5 && roast === 'roasting' ? 0.22 : 0
    for (const s of this.smoke) {
      s.a += dt * 0.7
      if (s.a > 1) {
        s.a = 0
        s.o.position.copy(this.at)
      }
      s.o.position.y += dt * 0.9
      s.o.position.x += Math.sin(t * 3 + s.a * 6) * dt * 0.2
      s.o.scale.setScalar(0.6 + s.a * 1.8)
      s.o.material.opacity = some * (1 - s.a)
    }
  }
  dispose() {
    wipe(this.stick)
    wipe(this.puff)
  }
}

/** 붉은 양이 건네주는 운세 두루마리 */
export class Scroll {
  readonly root = new THREE.Group()
  private paper: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>
  private rolls: THREE.Group[] = []
  private canvas = document.createElement('canvas')
  private map: THREE.CanvasTexture
  private open = 0
  private now: unknown = null
  constructor() {
    this.canvas.width = 900
    this.canvas.height = 560
    this.map = new THREE.CanvasTexture(this.canvas)
    this.map.colorSpace = THREE.SRGBColorSpace
    this.paper = new THREE.Mesh(new THREE.PlaneGeometry(1, 1.25), new THREE.MeshBasicMaterial({ map: this.map, toneMapped: false, side: THREE.DoubleSide }))
    this.root.add(this.paper)
    for (let i = 0; i < 2; i++) {
      const r = new THREE.Group()
      mesh(r, new THREE.CylinderGeometry(0.075, 0.075, 1.32, 18), std('#c4343a'))
      for (const s of [-1, 1]) mesh(r, new THREE.SphereGeometry(0.1, 16, 12), std('#f3c04e', { metalness: 0.4, roughness: 0.35 }), 0, s * 0.72, 0)
      this.rolls.push(r)
      this.root.add(r)
    }
    this.root.visible = false
  }
  private write(f: { title: string; line: string; item: string }) {
    const g = this.canvas.getContext('2d')!
    g.fillStyle = '#fff4dc'
    g.fillRect(0, 0, 900, 560)
    g.strokeStyle = '#d9a43c'
    g.lineWidth = 8
    g.strokeRect(46, 34, 808, 492)
    g.textAlign = 'center'
    g.fillStyle = '#c4343a'
    g.font = `150px ${TITLE_FONT}`
    g.fillText(f.title, 450, 214)
    g.fillStyle = '#4a2a22'
    g.font = `700 40px ${BODY_FONT}`
    const words = f.line.split(' ')
    const lines = ['']
    for (const w of words) {
      if (g.measureText(`${lines.at(-1)} ${w}`).width > 720) lines.push(w)
      else lines[lines.length - 1] = `${lines.at(-1)} ${w}`.trim()
    }
    lines.forEach((l, i) => g.fillText(l, 450, 306 + i * 56 + (lines.length === 1 ? 24 : 0)))
    g.fillStyle = '#9a5a3a'
    g.font = `700 34px ${BODY_FONT}`
    g.fillText(`행운의 물건 · ${f.item}`, 450, 468)
    this.map.needsUpdate = true
  }
  update(dt: number, t: number, camera: THREE.Camera) {
    const f = scene3d.getState().fortune
    if (f && f !== this.now) this.write(f)
    this.now = f
    this.open = f ? Math.min(1, this.open + dt * 1.3) : 0
    this.root.visible = this.open > 0
    if (!this.root.visible) return
    const v = Math.min(1, this.open * 1.5)
    const w = 2 * outBack(Math.max(0, Math.min(1, this.open * 1.6 - 0.6))) + 0.001
    this.paper.scale.x = Math.max(0.001, w)
    this.rolls.forEach((r, i) => (r.position.x = ((i ? 1 : -1) * w) / 2))
    this.root.position.set(0.85, -0.02 + Math.sin(t * 1.6) * 0.03 - (1 - v) * 0.8, -3.3).applyMatrix4(camera.matrixWorld)
    this.root.quaternion.copy(camera.quaternion)
    this.root.scale.setScalar(outBack(v))
  }
  dispose() {
    wipe(this.root)
  }
}

/** 텐트 앞 추억 상자. 봉인하면 사진이 날아 들어가고 뚜껑이 닫혀요 */
export class MemoryChest {
  readonly root = new THREE.Group()
  private lid = new THREE.Group()
  private card = new THREE.Group()
  private photo: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>
  private glow: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>
  private url: string | null = null
  private age = 0
  private angle = 0
  private bump = 0
  constructor(x: number, z: number, rot: number) {
    const [wood, gold] = [std('#a05c34', { side: THREE.DoubleSide }), std('#ffcf4a', { metalness: 0.4, roughness: 0.35 })]
    mesh(this.root, new RoundedBoxGeometry(1.5, 0.72, 0.95, 3, 0.07), wood, 0, 0.36, 0).receiveShadow = true
    for (const s of [-0.52, 0.52]) mesh(this.root, new RoundedBoxGeometry(0.13, 0.75, 1, 2, 0.03), gold, s, 0.365, 0)
    mesh(this.root, new RoundedBoxGeometry(0.26, 0.28, 0.08, 2, 0.03), gold, 0, 0.58, 0.49)
    const top = mesh(this.lid, new THREE.CylinderGeometry(0.475, 0.475, 1.5, 28, 1, false, 0, Math.PI), wood, 0, 0, 0.475)
    top.rotation.z = Math.PI / 2
    top.scale.x = 0.72
    for (const s of [-0.52, 0.52]) {
      const b = mesh(this.lid, new THREE.CylinderGeometry(0.5, 0.5, 0.13, 28, 1, false, 0, Math.PI), gold, s, 0, 0.475)
      b.rotation.z = Math.PI / 2
      b.scale.x = 0.72
    }
    this.lid.position.set(0, 0.72, -0.475)
    this.glow = new THREE.Mesh(new THREE.PlaneGeometry(1.36, 0.82).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffe08a', transparent: true, opacity: 0 }))
    this.glow.position.y = 0.735
    this.root.add(this.lid, this.glow)
    this.root.position.set(x, 0, z)
    this.root.rotation.y = rot
    const paper = mesh(this.card, new RoundedBoxGeometry(1, 1.16, 0.03, 2, 0.015), std('#fffaf0'))
    paper.position.y = -0.06
    this.photo = new THREE.Mesh(new THREE.PlaneGeometry(0.88, 0.88), new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }))
    this.photo.position.z = 0.018
    this.card.add(this.photo)
    this.card.visible = false
    this.root.add(this.card)
  }
  update(dt: number, t: number, near: boolean) {
    const { sealing } = scene3d.getState()
    if (sealing !== this.url) {
      this.url = sealing
      this.age = 0
      this.card.visible = !!sealing
      if (sealing)
        new THREE.TextureLoader().load(sealing, (map) => {
          map.colorSpace = THREE.SRGBColorSpace
          const { width: w, height: h } = map.image as HTMLImageElement
          // 가운데를 정사각형으로 (폴라로이드처럼)
          map.repeat.set(Math.min(1, h / w), Math.min(1, w / h))
          map.offset.set((1 - map.repeat.x) / 2, (1 - map.repeat.y) / 2)
          this.photo.material.map?.dispose()
          this.photo.material.map = map
          this.photo.material.needsUpdate = true
        })
    }
    let want = near ? -1.25 : 0
    if (sealing) {
      this.age += dt
      const v = THREE.MathUtils.clamp((this.age - 0.75) / 0.95, 0, 1)
      const e = v * v * (3 - 2 * v)
      const s = outBack(Math.min(1, this.age * 2.6)) * (1 - e * 0.45)
      this.card.scale.setScalar(Math.max(0.001, s))
      this.card.position.set(Math.sin(t * 3) * 0.04, 2.15 - e * 1.85 + Math.sin(v * Math.PI) * 0.5, 0.35 - e * 0.35)
      this.card.rotation.set(-e * 1.3, Math.sin(this.age * 2) * 0.18 * (1 - e), Math.sin(this.age * 5) * 0.06)
      this.card.visible = v < 1
      if (v >= 1) want = 0
      if (this.age > SEAL_TIME - 0.75) this.bump = Math.max(0, 1 - (this.age - (SEAL_TIME - 0.75)) * 3)
    }
    this.angle += (want - this.angle) * Math.min(1, dt * (want ? 7 : 11))
    this.lid.rotation.x = this.angle
    this.glow.material.opacity = Math.min(1, -this.angle) * (0.55 + Math.sin(t * 4) * 0.15)
    this.root.scale.set(1 + this.bump * 0.1, 1 - this.bump * 0.12, 1 + this.bump * 0.1)
  }
}
