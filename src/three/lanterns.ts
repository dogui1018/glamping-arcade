import * as THREE from 'three'
import { HAND_FONT } from '@/config/fonts'
import { LAMP_COLORS, type Lamp } from '@/game/together'

/** 풍등 한 개: 안에서 불이 비치는 종이와 적은 글 */
class Lantern {
  readonly root = new THREE.Group()
  private canvas = Object.assign(document.createElement('canvas'), { width: 1024, height: 384 })
  private map = new THREE.CanvasTexture(this.canvas)
  private paper: THREE.MeshBasicMaterial
  private glow: THREE.Sprite
  private shown = ''
  age = 0
  from = new THREE.Vector3()
  drift = Math.random() * 6
  constructor(dot: THREE.Texture) {
    this.map.colorSpace = THREE.SRGBColorSpace
    this.map.wrapS = THREE.RepeatWrapping
    this.paper = new THREE.MeshBasicMaterial({ map: this.map, toneMapped: false, transparent: true, side: THREE.DoubleSide })
    const shape = [
      [0.3, 0],
      [0.38, 0.22],
      [0.45, 0.55],
      [0.46, 0.8],
      [0.4, 1],
      [0.26, 1.12],
      [0.001, 1.16],
    ].map(([x, y]) => new THREE.Vector2(x, y))
    this.root.add(new THREE.Mesh(new THREE.LatheGeometry(shape, 28), this.paper))
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.018, 8, 28).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#8a5a38' }))
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.2, 12), new THREE.MeshBasicMaterial({ color: '#fff0a8', toneMapped: false }))
    flame.position.y = 0.08
    this.glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, color: '#ffb35a', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))
    this.glow.position.y = 0.55
    this.glow.scale.setScalar(2.9)
    this.root.add(ring, flame, this.glow)
  }
  write({ color, text }: Lamp) {
    const key = `${color}|${text}`
    if (key === this.shown) return
    this.shown = key
    const draw = () => {
      if (key !== this.shown) return
      const g = this.canvas.getContext('2d')!
      const [top, low] = LAMP_COLORS[color] ?? LAMP_COLORS[0]
      const a = g.createLinearGradient(0, 0, 0, 384)
      a.addColorStop(0, top)
      a.addColorStop(0.62, low)
      a.addColorStop(1, '#fff3b8')
      g.fillStyle = a
      g.fillRect(0, 0, 1024, 384)
      g.strokeStyle = 'rgba(120,50,20,0.16)'
      g.lineWidth = 4
      for (let x = 0; x < 1024; x += 128) g.strokeRect(x, -4, 128, 392)
      g.fillStyle = '#5a2320'
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      // 네 글자가 넘으면 두 줄로
      const words =
        text.length > 5
          ? text.includes(' ')
            ? [text.slice(0, text.lastIndexOf(' ')), text.slice(text.lastIndexOf(' ') + 1)]
            : [text.slice(0, Math.ceil(text.length / 2)), text.slice(Math.ceil(text.length / 2))]
          : [text]
      let size = 118
      do g.font = `${size}px ${HAND_FONT}`
      while (words.some((w) => g.measureText(w).width > 330) && (size -= 6) > 40)
      // 앞과 뒤 양쪽에서 읽을 수 있게 두 번 써요
      for (const x of [0, 512, 1024]) words.forEach((w, i) => g.fillText(w, x, 196 + (i - (words.length - 1) / 2) * size * 0.98))
      this.map.needsUpdate = true
    }
    draw()
    void document.fonts.load(`100px ${HAND_FONT}`, text).then(draw, () => {})
  }
  light(t: number, night: number, fade: number) {
    this.paper.opacity = fade
    this.glow.material.opacity = fade * (0.22 + 0.6 * night) * (0.92 + Math.sin(t * 9 + this.drift) * 0.08)
  }
  dispose() {
    this.root.removeFromParent()
    this.root.traverse((o) => {
      if (o instanceof THREE.Mesh) {
        o.geometry.dispose()
        ;(o.material as THREE.Material).dispose()
      }
    })
    this.glow.material.dispose()
    this.map.dispose()
  }
}

/** 떠 있는 시간 (초)과 하늘에 한꺼번에 떠 있을 수 있는 수 */
const LIFE = 80
const MOST = 16

/** 선착장의 풍등: 머리 위에 들고 있다가, 날리면 천천히 하늘로 올라가요 */
export class SkyLanterns {
  private held = new Map<string, Lantern>()
  private flying: Lantern[] = []
  constructor(
    private scene: THREE.Scene,
    private dot: THREE.Texture,
  ) {}
  /** 들고 있는 풍등. at이 없으면 치워요 */
  hold(key: string, at: THREE.Vector3 | null, style: Lamp, t = 0) {
    let l = this.held.get(key)
    if (!at) {
      l?.dispose()
      this.held.delete(key)
      return
    }
    if (!l) {
      l = new Lantern(this.dot)
      this.held.set(key, l)
      this.scene.add(l.root)
    }
    l.write(style)
    l.root.position.set(at.x, at.y + (key === 'me' ? 2.75 : 3.2) + Math.sin(t * 2 + l.drift) * 0.04, at.z)
  }
  launch(key: string, at: THREE.Vector3, style: Lamp) {
    const l = this.held.get(key) ?? new Lantern(this.dot)
    this.held.delete(key)
    l.write(style)
    if (l.root.parent) l.from.copy(l.root.position)
    else l.from.set(at.x, at.y + 2.75, at.z)
    l.age = 0
    this.scene.add(l.root)
    this.flying.push(l)
    if (this.flying.length > MOST) this.flying.shift()!.dispose()
  }
  update(dt: number, t: number, night: number) {
    this.held.forEach((l) => l.light(t, night, 1))
    this.flying = this.flying.filter((l) => {
      l.age += dt
      const a = l.age
      if (a > LIFE) {
        l.dispose()
        return false
      }
      // 처음엔 살며시, 점점 빠르게. 바람에 조금씩 흔들려요
      const up = a < 4 ? 0.13 * a * a : 2.08 + (a - 4) * 1.04 - Math.max(0, a - 30) * 0.35
      const w = Math.min(1, a / 6)
      l.root.position.set(l.from.x + Math.sin(a * 0.31 + l.drift) * 1.3 * w, l.from.y + up, l.from.z - a * 0.1 + Math.cos(a * 0.24 + l.drift) * 0.9 * w)
      l.root.rotation.set(Math.sin(a * 1.1 + l.drift) * 0.05, Math.sin(a * 0.35 + l.drift) * 0.35 * w, Math.cos(a * 0.9) * 0.05)
      l.light(t, night, Math.min(1, (LIFE - a) / 8))
      return true
    })
  }
}
