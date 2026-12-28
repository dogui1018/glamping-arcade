import * as THREE from 'three'
import { softDot } from './softDot'
import type { Person } from './people'

const N = 130
const POP = 34
const draw = (paint: (g: CanvasRenderingContext2D) => void) => {
  const c = Object.assign(document.createElement('canvas'), { width: 64, height: 64 })
  paint(c.getContext('2d')!)
  return new THREE.CanvasTexture(c)
}
const soft = (g: CanvasRenderingContext2D, core: number, edge: number) => {
  const a = g.createRadialGradient(32, 32, 0, 32, 32, 32)
  a.addColorStop(0, '#ffffff')
  a.addColorStop(core, 'rgba(255,255,255,0.9)')
  a.addColorStop(edge, 'rgba(255,255,255,0.22)')
  a.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = a
  g.fillRect(0, 0, 64, 64)
}
let art: { star: THREE.Texture; halo: THREE.Texture } | null = null
/** 불티는 끝이 뾰족한 별, 빛무리는 둥근 빛 */
const pictures = () =>
  (art ??= {
    star: draw((g) => {
      soft(g, 0.3, 0.5)
      g.fillStyle = '#fff'
      g.beginPath()
      for (let i = 0; i < 8; i++) {
        const [a, r] = [(i / 8) * Math.PI * 2, i % 2 ? 7 : 31]
        g.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r)
      }
      g.fill()
    }),
    halo: softDot([
      [0, 1],
      [0.12, 0.9],
      [0.42, 0.22],
      [1, 0],
    ]),
  })
const POPS = ['#ff5f9e', '#3fb6ff', '#ffc022', '#9a6bff', '#3fdc94'].map((c) => new THREE.Color(c))

/** 손에 든 작은 폭죽: 끝에서 불티가 쏟아지고, 이따금 머리 위에서 조그맣게 팡 터져요 */
export class Sparkler {
  private stick = new THREE.Group()
  private tip = new THREE.Object3D()
  private pts: THREE.Points<THREE.BufferGeometry, THREE.PointsMaterial>
  private glow: THREE.Sprite
  private p = Array.from({ length: N }, () => ({ at: new THREE.Vector3(0, -9, 0), v: new THREE.Vector3(), life: 0, max: 1, c: new THREE.Color() }))
  private at = new THREE.Vector3()
  private next = 0
  private popAt = 0.9
  private age = 0
  private turn = 0
  constructor(
    private scene: THREE.Scene,
    who: Person,
  ) {
    const std = (color: string) => new THREE.MeshStandardMaterial({ color, roughness: 0.7 })
    const add = (geo: THREE.BufferGeometry, m: THREE.Material, y: number) => {
      const o = new THREE.Mesh(geo, m)
      o.position.y = y
      this.stick.add(o)
    }
    add(new THREE.CylinderGeometry(0.02, 0.02, 0.5, 8), std('#cfc6d8'), 0.2)
    add(new THREE.CylinderGeometry(0.05, 0.05, 0.42, 12), std('#d9373c'), 0.6)
    add(new THREE.CylinderGeometry(0.054, 0.054, 0.07, 12), std('#ffd76a'), 0.5)
    add(new THREE.CylinderGeometry(0.054, 0.054, 0.07, 12), std('#ffd76a'), 0.72)
    this.tip.position.y = 0.86
    this.stick.add(this.tip)
    who.bone('handslotr')?.add(this.stick)
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3).fill(-9), 3))
    geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(N * 4), 4))
    this.pts = new THREE.Points(geo, new THREE.PointsMaterial({ map: pictures().star, size: 0.36, vertexColors: true, toneMapped: false, transparent: true, depthWrite: false }))
    this.pts.frustumCulled = false
    this.glow = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: pictures().halo, color: '#ffcf7a', transparent: true, opacity: 1, toneMapped: false, depthWrite: false, blending: THREE.AdditiveBlending }),
    )
    this.glow.renderOrder = 5 // 모닥불 빛무리나 흐려진 깃발에 묻히지 않게 나중에 그려요
    this.pts.renderOrder = 6
    scene.add(this.pts, this.glow)
  }
  update(dt: number, t: number) {
    this.age += dt
    this.tip.getWorldPosition(this.at)
    this.glow.position.copy(this.at)
    this.glow.scale.setScalar(1.5 + Math.sin(t * 31) * 0.14 + Math.sin(t * 47) * 0.1)
    // 막대 끝에서 사방으로 튀는 불티
    this.next += dt * 95
    const free = this.p.slice(POP)
    while (this.next > 1) {
      this.next--
      const s = free.find((x) => x.life <= 0)
      if (!s) break
      const a = Math.random() * Math.PI * 2
      const u = Math.random() * 2 - 0.55
      const speed = 1.5 + Math.random() * 1.9
      s.at.copy(this.at)
      s.v.set(Math.cos(a) * speed * 0.75, u * speed * 0.8, Math.sin(a) * speed * 0.75)
      s.life = s.max = 0.35 + Math.random() * 0.45
      s.c.set(Math.random() < 0.6 ? '#ffb52e' : '#fff0b8')
    }
    if (this.age > this.popAt) {
      this.popAt = this.age + 1.9
      const c = POPS[this.turn++ % POPS.length]
      for (let i = 0; i < POP; i++) {
        const y = 1 - (2 * (i + 0.5)) / POP
        const a = i * 2.39996
        const r = Math.sqrt(1 - y * y)
        const s = this.p[i]
        s.at.copy(this.at).setY(this.at.y + 1.25)
        s.v.set(Math.cos(a) * r, y, Math.sin(a) * r).multiplyScalar(2.1)
        s.life = s.max = 0.95
        s.c.copy(c)
      }
    }
    const pos = this.pts.geometry.attributes.position as THREE.BufferAttribute
    const col = this.pts.geometry.attributes.color as THREE.BufferAttribute
    this.p.forEach((s, i) => {
      s.life -= dt
      if (s.life > 0) {
        s.v.multiplyScalar(1 - dt * 1.8)
        s.v.y -= dt * (i < POP ? 1.1 : 3.2)
        s.at.addScaledVector(s.v, dt)
        const k = Math.min(1, (s.life / s.max) * 1.6)
        col.setXYZW(i, s.c.r, s.c.g, s.c.b, k)
        pos.setXYZ(i, s.at.x, s.at.y, s.at.z)
      } else pos.setXYZ(i, 0, -9, 0)
    })
    pos.needsUpdate = col.needsUpdate = true
  }
  dispose() {
    this.stick.removeFromParent()
    this.stick.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return
      o.geometry.dispose()
      ;(o.material as THREE.Material).dispose()
    })
    this.scene.remove(this.pts, this.glow)
    this.pts.geometry.dispose()
    this.pts.material.dispose()
    this.glow.material.dispose()
  }
}
