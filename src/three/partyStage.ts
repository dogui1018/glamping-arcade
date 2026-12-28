import * as THREE from 'three'
import { TITLE_FONT } from '@/config/fonts'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import type { Look } from '@/characters/look'
import { sfx } from '@/game/sound'
import { pensOf, inGame, party, send, targets, type PartyState } from '@/party/engine'
import { PEEK_TIME, RACE_GOAL, SPIN_TIME, TEETH, type GameId } from '@/party/games'
import { sheep } from './newyear'
import { label } from './label'
import { Person, type ClipName } from './people'

/** 레트로 TV 속 무대: 둥근 무대에 모두 둘러서고, 가운데에 게임마다 다른 물건이 놓여요 */
const std = (color: string, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.65, ...o })
type V3 = [number, number, number]
const add = (g: THREE.Object3D, geo: THREE.BufferGeometry, m: THREE.Material, p: V3 = [0, 0, 0], r: V3 = [0, 0, 0], s: V3 = [1, 1, 1]) => {
  const o = new THREE.Mesh(geo, m)
  o.position.set(...p)
  o.rotation.set(...r)
  o.scale.set(...s)
  o.castShadow = o.receiveShadow = true
  g.add(o)
  return o
}
const clamp = THREE.MathUtils.clamp
const smooth = (v: number) => v * v * (3 - 2 * v)
const FUN = ['#ff6b6b', '#ffb347', '#ffd93d', '#6bcb77', '#4d96ff', '#b07cff', '#ff8fc7', '#4fd1c5']

type Actor = {
  id: string
  person?: Person
  tag?: THREE.Sprite
  mark?: THREE.Sprite
  markText?: string
  at: THREE.Vector3
  face: number
  jumped: number
  fell: boolean
  gone?: boolean
  mount?: THREE.Group
  run: number
}
/** 가운데 놓이는 물건 하나 */
type Prop = { root: THREE.Group; update: (dt: number, t: number, s: PartyState) => void }

export type LookOf = (id: string) => Look
const CAMERA: Record<GameId | 'wheel' | 'lobby', [V3, V3]> = {
  lobby: [
    [0, 3.3, 11.4],
    [0, 1.75, -0.8],
  ],
  bomb: [
    [0, 4.4, 11.6],
    [0, 1.9, -0.8],
  ],
  croc: [
    [0, 4.6, 8.4],
    [0, 1.25, -0.6],
  ],
  bottle: [
    [0, 6.6, 9.6],
    [0, 0.9, -0.7],
  ],
  nunchi: [
    [0, 3.7, 11.4],
    [0, 2, -0.8],
  ],
  race: [
    [0, 5.4, 12.6],
    [0, 1, -0.4],
  ],
  ten: [
    [0, 3.5, 11.4],
    [0, 1.9, -0.8],
  ],
  wheel: [
    [0, 3, 9.6],
    [0, 2.2, 0],
  ],
}

/** 룰렛 칸은 안쪽으로 갈수록 좁아져요. 줄마다 그 자리의 너비(wide)에 맞는 가장 큰 글자를 찾아요 */
function fitLines(g: CanvasRenderingContext2D, text: string, wide: (radius: number) => number) {
  const words = text.split(' ')
  for (let size = 62; size > 24; size -= 2) {
    g.font = `${size}px ${TITLE_FONT}`
    for (const byLetter of [false, true]) {
      if (byLetter && size > 40) continue // 낱말은 되도록 자르지 않아요
      const parts = byLetter ? [...text] : words
      const lines: string[] = []
      let rest = parts
      while (rest.length && lines.length < 3) {
        const room = wide(418 - lines.length * size * 1.08 - size * 0.4)
        let k = rest.length
        const join = (m: number) =>
          rest
            .slice(0, m)
            .join(byLetter ? '' : ' ')
            .trim()
        while (k > 0 && g.measureText(join(k)).width > room) k--
        if (!k) break
        lines.push(join(k))
        rest = rest.slice(k)
      }
      if (!rest.length) return { lines, size }
    }
  }
  return { lines: [text.slice(0, 5), text.slice(5, 9), text.slice(9)].filter(Boolean), size: 26 }
}

export class PartyStage {
  readonly scene = new THREE.Scene()
  readonly camera = new THREE.PerspectiveCamera(38, 2, 0.3, 120)
  private actors = new Map<string, Actor>()
  private props: Partial<Record<GameId | 'wheel', Prop>> = {}
  /** 지금 룰렛에 그려진 벌칙들 */
  private wheelOf = ''
  private eye = new THREE.Vector3(0, 3.3, 14)
  readonly look = new THREE.Vector3(0, 1.7, 0)
  private t = 0
  private dead = false
  private bulbs: THREE.InstancedMesh
  private flecks: THREE.InstancedMesh
  private bits: { p: THREE.Vector3; v: THREE.Vector3; r: number }[] = []
  private shake = 0
  private lastPhase = ''
  private hits: { key: string; at: THREE.Vector3; tooth?: number; id?: string }[] = []
  private glow: THREE.PointLight

  constructor(private lookOf: LookOf) {
    const s = this.scene
    s.background = new THREE.Color('#1c1238')
    s.fog = new THREE.Fog('#1c1238', 18, 40)
    s.add(new THREE.HemisphereLight('#cfc4ff', '#5a3350', 1.5))
    const sun = new THREE.DirectionalLight('#fff0d8', 2.6)
    sun.position.set(4, 11, 8)
    sun.castShadow = true
    sun.shadow.mapSize.set(1024, 1024)
    Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 30 })
    sun.shadow.bias = -0.0008
    sun.shadow.normalBias = 0.03
    s.add(sun)
    this.glow = new THREE.PointLight('#ff9a4a', 0, 14, 1.6)
    this.glow.position.set(0, 3, 1)
    s.add(this.glow)

    // 무대 바닥: 부챗살 무늬
    const c = document.createElement('canvas')
    c.width = c.height = 1024
    const g = c.getContext('2d')!
    for (let i = 0; i < 24; i++) {
      g.fillStyle = i % 2 ? '#e9a15c' : '#d98848'
      g.beginPath()
      g.moveTo(512, 512)
      g.arc(512, 512, 512, (i * Math.PI) / 12, ((i + 1) * Math.PI) / 12)
      g.fill()
    }
    for (const [r, col] of [
      [500, '#fff0cf'],
      [470, '#c4434f'],
      [250, '#fff0cf'],
      [235, '#7a4fb0'],
    ] as const) {
      g.strokeStyle = col
      g.lineWidth = r > 400 ? 22 : 12
      g.beginPath()
      g.arc(512, 512, r, 0, 7)
      g.stroke()
    }
    const map = new THREE.CanvasTexture(c)
    map.colorSpace = THREE.SRGBColorSpace
    map.anisotropy = 4
    add(s, new THREE.CylinderGeometry(7.4, 7.7, 0.5, 64), std('#8a3346'), [0, -0.27, 0])
    add(s, new THREE.CircleGeometry(7.3, 64), std('#ffffff', { map, roughness: 0.8 }), [0, 0, 0], [-Math.PI / 2, 0, 0])
    // 가장자리 전구
    this.bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.13, 12, 10), new THREE.MeshBasicMaterial({ toneMapped: false }), 44)
    const m = new THREE.Matrix4()
    for (let i = 0; i < 44; i++) this.bulbs.setMatrixAt(i, m.makeTranslation(Math.sin((i / 44) * Math.PI * 2) * 7.5, 0.02, Math.cos((i / 44) * Math.PI * 2) * 7.5))
    s.add(this.bulbs)
    // 뒤에 두른 커튼
    const curtain = new THREE.CylinderGeometry(10.5, 10.5, 9, 220, 1, true, Math.PI * 0.55, Math.PI * 0.9)
    const p = curtain.attributes.position
    for (let i = 0; i < p.count; i++) {
      const a = Math.atan2(p.getX(i), p.getZ(i))
      const r = 10.5 + Math.sin(a * 46) * 0.3
      p.setXYZ(i, Math.sin(a) * r, p.getY(i), Math.cos(a) * r)
    }
    curtain.computeVertexNormals()
    add(s, curtain, std('#a3243c', { side: THREE.DoubleSide, roughness: 0.85 }), [0, 4, 0]).castShadow = false
    const sign = label('레트로 TV 오락실', { bg: '#ffcf4a', fg: '#7a2030', size: 1.15 })
    sign.material.depthTest = true
    sign.renderOrder = 0
    sign.position.set(0, 5.1, -8.4)
    s.add(sign)
    // 색종이
    this.flecks = new THREE.InstancedMesh(new THREE.BoxGeometry(0.16, 0.02, 0.1), new THREE.MeshBasicMaterial({ toneMapped: false }), 90)
    for (let i = 0; i < 90; i++) {
      this.bits.push({ p: new THREE.Vector3(0, -9, 0), v: new THREE.Vector3(), r: i })
      this.flecks.setColorAt(i, new THREE.Color(FUN[i % FUN.length]))
      this.flecks.setMatrixAt(i, m.makeTranslation(0, -9, 0))
    }
    this.flecks.frustumCulled = false
    s.add(this.flecks)
  }

  private burst(x: number, y: number, z: number, power = 5) {
    this.bits.forEach((b, i) => {
      const a = i * 2.4
      const k = 0.3 + ((i * 7) % 10) / 10
      b.p.set(x, y, z)
      b.v.set(Math.cos(a) * power * 0.55 * k, power * (0.6 + k * 0.6), Math.sin(a) * power * 0.4 * k)
    })
  }

  /** 사람 수에 맞춰 반달 모양으로 서요 */
  private spot(i: number, n: number, game: GameId, phase: string, lost: string[], ids: string[]): [V3, number] {
    // 가운데 큰 물건(룰렛, 시계)에 가리지 않게 양옆으로 나눠 서요. 룰렛 때는 진 사람이 왼쪽 앞에 서요
    if (phase === 'wheel' || (game === 'ten' && phase !== 'lobby')) {
      const left = phase === 'wheel' ? ids.filter((id) => lost.includes(id)) : ids.filter((_, k) => k < n / 2)
      const right = ids.filter((id) => !left.includes(id))
      const [side, k] = left.includes(ids[i]) ? [-1, left.indexOf(ids[i])] : [1, right.indexOf(ids[i])]
      const x = side * (3.1 + (k % 3) * 1.45)
      return [[x, 0, 0.9 - (k % 3) * 0.5 - Math.floor(k / 3) * 1.7], -side * 0.35]
    }
    if (game === 'race' && phase !== 'lobby' && phase !== 'wheel') return [[-4.9, 0, (i - (n - 1) / 2) * Math.min(1.5, 7 / n)], Math.PI / 2]
    const span = n < 3 ? 0.62 : Math.min(1.42, 0.5 + n * 0.19)
    const a = n === 1 ? 0 : -span + (2 * span * i) / (n - 1)
    const x = Math.sin(a) * 5
    const z = -Math.cos(a) * 3.1 + 0.5
    return [[x, 0, z], Math.atan2(-x * 0.55, 5 - z)]
  }

  private cast(s: PartyState) {
    for (const [id, a] of this.actors) {
      if (s.players.some((p) => p.id === id)) continue
      a.gone = true
      for (const o of [a.person?.root, a.tag, a.mark, a.mount]) o?.removeFromParent()
      this.actors.delete(id)
    }
    const me = party.getState().me?.id
    const ids = s.players.map((p) => p.id)
    s.players.forEach((p, i) => {
      let a = this.actors.get(p.id)
      const [at, face] = this.spot(i, s.players.length, s.game, s.phase, s.losers, ids)
      if (!a) {
        a = { id: p.id, at: new THREE.Vector3(...at), face, jumped: 9, fell: false, run: 0 }
        const actor = a
        this.actors.set(p.id, a)
        a.tag = label(p.name, p.id === me ? { bg: '#ffc55c', fg: '#3a2208', size: 0.56 } : { bg: '#8fe3c0', fg: '#123326', size: 0.5 })
        this.scene.add(a.tag)
        void Person.create(this.lookOf(p.id)).then((person) => {
          if (actor.gone || this.dead) return
          actor.person = person
          person.root.position.copy(actor.at)
          person.root.rotation.y = actor.face
          this.scene.add(person.root)
        })
      }
      a.at.set(...at)
      a.face = face
    })
  }
  private head(id?: string) {
    const a = id ? this.actors.get(id) : undefined
    const o = a?.person?.root.position ?? a?.at
    return o ? new THREE.Vector3(o.x, o.y, o.z) : new THREE.Vector3()
  }
  private mark(a: Actor, text: string, bg = '#fff8ea', fg = '#3a2a4a', size = 0.6) {
    if (a.markText === text) return
    a.mark?.removeFromParent()
    a.mark?.material.map?.dispose()
    a.mark = undefined
    a.markText = text
    if (!text) return
    a.mark = label(text, { bg, fg, size })
    if (a.tag) a.mark.position.copy(a.tag.position).y += 0.72
    this.scene.add(a.mark)
  }

  update(dt: number) {
    const st = party.getState()
    const s = st.state
    if (!s) return
    this.t += dt
    const { t } = this
    const now = performance.now()
    const age = (now - st.phaseAt) / 1000
    this.cast(s)

    const playing = s.phase === 'count' || s.phase === 'play' || s.phase === 'over'
    const key = s.phase === 'wheel' ? 'wheel' : playing ? s.game : null
    // 벌칙이 바뀌었으면 룰렛을 새로 그려요
    if (key === 'wheel' && this.wheelOf !== pensOf(s).join('|')) {
      this.wheelOf = pensOf(s).join('|')
      this.props.wheel?.root.removeFromParent()
      delete this.props.wheel
    }
    if (key && !this.props[key]) {
      this.props[key] = this.build(key, s)
      this.scene.add(this.props[key]!.root)
    }
    for (const [k, p] of Object.entries(this.props)) p.root.visible = k === key
    this.hits = []

    const changed = `${s.gid}${s.phase}`
    if (changed !== this.lastPhase) {
      this.lastPhase = changed
      this.actors.forEach((a) => {
        a.fell = false
        this.mark(a, '')
        a.jumped = 9
      })
      if (s.phase === 'over') {
        if (s.game === 'bomb') {
          const h = this.head(s.losers[0])
          sfx.boom()
          this.shake = 1
          this.glow.intensity = 160
          this.glow.position.set(h.x, 2.6, h.z + 0.6)
          this.burst(h.x, 2.6, h.z, 7)
        } else {
          sfx.lose()
          this.burst(0, 4.5, 0.5, 3.5)
        }
      }
    }

    // 사람들
    const order = s.d.taken ?? []
    this.actors.forEach((a) => {
      const p = a.person
      a.jumped += dt
      const lost = s.phase === 'over' && s.losers.includes(a.id)
      const goal = a.at.clone()
      let ride = 0
      if (s.game === 'race' && playing) {
        a.mount ??= this.mountFor(a.id)
        const target = (st.taps[a.id] ?? 0) / RACE_GOAL
        const before = a.run
        a.run += (target - a.run) * (1 - Math.exp(-5 * dt))
        const pace = clamp((a.run - before) / Math.max(dt, 0.001) / 0.12, 0, 1)
        goal.x = -4.9 + a.run * 9.6
        const hopY = Math.abs(Math.sin(t * 11 + a.at.z)) * 0.32 * pace
        a.mount.visible = true
        a.mount.position.set(goal.x, hopY, goal.z)
        a.mount.rotation.set(Math.sin(t * 11 + a.at.z) * 0.12 * pace, Math.PI / 2, 0)
        ride = 0.82 + hopY
      } else if (a.mount) {
        a.mount.visible = false
        a.run = 0
      }
      if (s.phase === 'lobby' || s.phase === 'count') a.run = 0
      const hop = a.jumped < 0.7 ? 4 * (a.jumped / 0.7) * (1 - a.jumped / 0.7) * 1.1 : 0
      if (p) {
        const o = p.root.position
        const near = 1 - Math.exp(-(ride ? 20 : 7) * dt)
        o.set(o.x + (goal.x - o.x) * near, ride + hop, o.z + (goal.z - o.z) * near)
        const d = Math.atan2(Math.sin(a.face - p.root.rotation.y), Math.cos(a.face - p.root.rotation.y))
        p.root.rotation.y += d * near
        p.root.scale.setScalar(ride ? 0.72 : 1)
        const has = s.phase === 'play' && s.d.turn === a.id
        p.riding = ride > 0
        let clip: ClipName = 'Idle_A'
        if (ride) clip = s.phase === 'over' && !lost ? 'Cheering' : 'Sit_Floor_Idle'
        else if (lost) clip = s.game === 'bomb' ? 'Death_A' : age < 1 ? 'Hit_A' : 'Sit_Floor_Idle'
        else if (s.phase === 'over') clip = 'Cheering'
        else if (s.phase === 'wheel') clip = age > SPIN_TIME && !s.losers.includes(a.id) ? 'Cheering' : 'Idle_B'
        else if (s.phase === 'lobby') clip = age < 2 ? 'Waving' : 'Idle_A'
        else if (hop) clip = 'Jump_Full_Short'
        else if (s.game === 'bomb' && s.d.from === a.id && now - st.turnAt < 700) clip = 'Throw'
        else if (s.game === 'croc' && has) clip = 'Interact'
        else if (s.game === 'bottle' && has && !s.d.target) clip = 'Interact'
        p.play(
          clip,
          clip === 'Death_A' || clip === 'Hit_A' || clip === 'Throw' || clip === 'Jump_Full_Short' ? { once: true, fade: 0.08, speed: clip === 'Jump_Full_Short' ? 1.5 : 1.2 } : {},
        )
        p.update(dt)
        const tall = clip === 'Sit_Floor_Idle' ? (ride ? 1.75 : 2.15) : clip === 'Death_A' ? 1.3 : 2.95
        a.tag?.position.set(o.x, o.y + tall, o.z)
        a.mark?.position.set(o.x, o.y + tall + 0.72, o.z)
      }
      // 게임마다 머리 위 표시
      if (s.game === 'nunchi' && playing) {
        const n = order.indexOf(a.id)
        if (n >= 0 && !a.markText) {
          a.jumped = 0
          sfx.drum()
          this.mark(a, `${n + 1}!`, '#ffd93d', '#5a2a10', 0.95)
        }
      }
      if (s.game === 'ten' && playing) {
        const ms = s.d.times?.[a.id]
        if (s.phase === 'over') this.mark(a, ms ? `${(ms / 1000).toFixed(2)}초` : '…', lost ? '#ff8f8f' : '#fff8ea')
        else if (s.d.done?.includes(a.id)) this.mark(a, '멈춤!', '#ffd93d', '#5a2a10')
      }
      if (s.phase === 'play' && (s.game === 'bomb' || s.game === 'croc') && s.d.turn === a.id && s.game === 'croc') this.mark(a, '내 차례', '#ffd93d', '#5a2a10')
      else if (s.game === 'croc' && a.markText) this.mark(a, '')
      if (lost && s.game !== 'ten' && !a.markText) this.mark(a, '벌칙!', '#ff6b6b', '#ffffff', 0.7)
    })
    if (key) this.props[key]!.update(dt, t, s)

    // 폭탄은 사람을 눌러서도 던질 수 있어요
    const me = st.me?.id
    if (s.phase === 'play' && s.game === 'bomb' && s.d.turn === me && inGame(st)) for (const id of targets(s, me!)) this.hits.push({ key: id, id, at: this.head(id).setY(1.5) })

    // 전구와 색종이
    const col = new THREE.Color()
    for (let i = 0; i < 44; i++) this.bulbs.setColorAt(i, col.set((i + Math.floor(t * 3)) % 3 ? '#a8783c' : '#fff2b0'))
    this.bulbs.instanceColor!.needsUpdate = true
    const m = new THREE.Matrix4()
    const q = new THREE.Quaternion()
    const e = new THREE.Euler()
    this.bits.forEach((b, i) => {
      b.v.y -= 7 * dt
      b.v.multiplyScalar(1 - dt * 0.8)
      b.p.addScaledVector(b.v, dt)
      if (b.p.y < 0.03) b.p.y = b.v.y < -0.5 ? 0.03 : b.p.y
      this.flecks.setMatrixAt(i, m.compose(b.p, q.setFromEuler(e.set(t * 5 + b.r, b.r, t * 3)), new THREE.Vector3(1, 1, 1)))
    })
    this.flecks.instanceMatrix.needsUpdate = true
    this.glow.intensity *= Math.exp(-5 * dt)

    // 카메라. 화면이 좁으면 조금 물러나요
    const [eye, look] = CAMERA[key ?? 'lobby']
    const back = Math.max(1, 1.95 / this.camera.aspect) * (s.players.length > 5 ? 1.2 : 1.12)
    const k = 1 - Math.exp(-3 * dt)
    this.look.lerp(new THREE.Vector3(...look), k)
    this.eye.lerp(new THREE.Vector3((eye[0] - look[0]) * back + look[0], (eye[1] - look[1]) * back + look[1], (eye[2] - look[2]) * back + look[2]), k)
    this.shake = Math.max(0, this.shake - dt * 1.6)
    this.camera.position.copy(this.eye).add(new THREE.Vector3(Math.sin(t * 61), Math.sin(t * 53), 0).multiplyScalar(this.shake * 0.22))
    this.camera.lookAt(this.look)
  }

  /** 무대를 눌렀을 때 (화면 좌표 -1~1). 가장 가까운 이빨이나 친구를 골라요 */
  tap(x: number, y: number) {
    this.camera.updateMatrixWorld()
    let best: (typeof this.hits)[number] | null = null
    let near = 1
    for (const h of this.hits) {
      const p = h.at.clone().project(this.camera)
      const reach = h.id ? [0.13, 0.42] : [0.075, 0.15]
      const d = Math.hypot(((p.x - x) / reach[0]) * 1, (p.y - y) / reach[1])
      if (d < near) [near, best] = [d, h]
    }
    if (!best) return
    if (best.id) send({ to: best.id })
    else send({ tooth: best.tooth })
  }

  private mountFor(id: string) {
    const i = [...this.actors.keys()].indexOf(id)
    const o = sheep(['#cf3436', '#fff1df', '#f2806e', '#ffb347', '#b07cff', '#6bbf9a', '#74a8ec'][i % 7])
    o.scale.setScalar(0.72)
    this.scene.add(o)
    return o
  }

  private build(k: GameId | 'wheel', s: PartyState): Prop {
    return {
      bomb: () => this.bomb(),
      croc: () => this.croc(),
      bottle: () => this.bottle(),
      nunchi: () => this.buzzer(),
      race: () => this.track(),
      ten: () => this.watch(),
      wheel: () => this.wheel(pensOf(s)),
    }[k]()
  }

  private bomb(): Prop {
    const root = new THREE.Group()
    const skin = std('#2c2a3a', { roughness: 0.3, metalness: 0.2 })
    const ball = new THREE.Group()
    add(ball, new THREE.SphereGeometry(0.52, 28, 20), skin)
    add(ball, new THREE.CylinderGeometry(0.15, 0.17, 0.18, 16), std('#77748c'), [0, 0.53, 0])
    const rope = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.6, 0), new THREE.Vector3(0.05, 0.8, 0), new THREE.Vector3(0.25, 0.9, 0), new THREE.Vector3(0.36, 0.8, 0)])
    add(ball, new THREE.TubeGeometry(rope, 16, 0.035, 8), std('#e8c98a'))
    const spark = new THREE.Mesh(new THREE.IcosahedronGeometry(0.16, 0), new THREE.MeshBasicMaterial({ color: '#ffd93d', toneMapped: false }))
    spark.position.set(0.36, 0.8, 0)
    ball.add(spark)
    for (const s of [-1, 1]) add(ball, new THREE.SphereGeometry(0.075, 12, 10), new THREE.MeshBasicMaterial({ color: '#ffffff' }), [s * 0.17, 0.08, 0.48])
    root.add(ball)
    const blast = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 20), new THREE.MeshBasicMaterial({ color: '#ffc04a', transparent: true, toneMapped: false }))
    const smoke = Array.from({ length: 12 }, (_, i) => {
      const o = new THREE.Mesh(new THREE.SphereGeometry(0.55, 14, 10), new THREE.MeshStandardMaterial({ color: i % 2 ? '#4a4458' : '#7a7388', transparent: true, roughness: 1 }))
      root.add(o)
      return o
    })
    root.add(blast)
    let beat = 0
    return {
      root,
      update: (dt, t, s) => {
        const { turnAt, phaseAt } = party.getState()
        const age = (performance.now() - phaseAt) / 1000
        const boom = s.phase === 'over'
        ball.visible = s.phase !== 'over'
        blast.visible = boom && age < 0.45
        const to = this.head(s.d.turn).add(new THREE.Vector3(0, s.d.turn ? 3.75 : 1, 0.25))
        if (s.phase === 'count') to.set(0, 1.4 + Math.sin(t * 3) * 0.1, 0.4)
        if (boom) {
          blast.position.copy(to).setY(2.4)
          blast.scale.setScalar(0.4 + age * 5.5)
          blast.material.opacity = 1 - age / 0.45
          smoke.forEach((o, i) => {
            const v = clamp(age / 1.8, 0, 1)
            const a = i * 2.4
            o.visible = v < 1
            o.position.set(to.x + Math.cos(a) * (0.5 + v * 1.6), 1.7 + (i % 4) * 0.4 + v * 2.2, to.z + Math.sin(a) * (0.5 + v) + 0.4)
            o.scale.setScalar(0.5 + v * 1.5)
            o.material.opacity = 0.9 * (1 - v)
          })
          return
        }
        smoke.forEach((o) => (o.visible = false))
        const fly = clamp((performance.now() - turnAt) / 480, 0, 1)
        const from = s.d.from ? this.head(s.d.from).add(new THREE.Vector3(0, 3.6, 0.25)) : new THREE.Vector3(0, 1.4, 0.4)
        ball.position.lerpVectors(from, to, s.phase === 'play' ? smooth(fly) : 1)
        ball.position.y += Math.sin(fly * Math.PI) * 1.3 * (s.phase === 'play' ? 1 : 0)
        ball.rotation.z = fly < 1 ? fly * Math.PI * 2 : Math.sin(t * 9) * 0.08
        // 시간이 갈수록 빨라져요. 언제 터질지는 아무도 몰라요
        const rate = s.phase === 'play' ? 1.6 + Math.min(age, 24) * 0.17 : 1.2
        beat += dt * rate
        if (beat > 1) {
          beat -= 1
          if (s.phase === 'play') sfx.tick()
        }
        const hot = Math.max(0, 1 - beat * 2.2)
        skin.emissive.set('#ff2a1a')
        skin.emissiveIntensity = hot * 1.3
        ball.scale.setScalar(1 + hot * 0.16)
        spark.scale.setScalar(0.8 + Math.sin(t * 40) * 0.35)
        spark.rotation.set(t * 9, t * 7, 0)
      },
    }
  }

  private croc(): Prop {
    const root = new THREE.Group()
    const [green, dark, red, white, eyeball, black] = [
      std('#4fae5a'),
      std('#3a8a48'),
      std('#d9525e', { roughness: 0.5 }),
      std('#fffaf0', { roughness: 0.35 }),
      std('#fff6c8'),
      std('#1d1a2b', { roughness: 0.2 }),
    ]
    // 아래턱: 앞이 둥근 판
    const plate = (w: number, d: number, h: number) => {
      const sh = new THREE.Shape()
      sh.moveTo(-w, 0).lineTo(-w, -d * 0.45)
      sh.absellipse(0, -d * 0.45, w, d * 0.55, Math.PI, Math.PI * 2, false, 0)
      sh.lineTo(w, 0).closePath()
      return new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.12, bevelSegments: 4, curveSegments: 28 }).rotateX(-Math.PI / 2)
    }
    add(root, plate(1.95, 3.5, 0.5), green, [0, 0.12, -1.35])
    add(root, plate(1.45, 2.95, 0.1), red, [0, 0.62, -1.3])
    add(root, new THREE.SphereGeometry(0.8, 24, 14), std('#f08a94'), [0, 0.78, 0.1], [0, 0, 0], [0.85, 0.18, 1.35])
    add(root, new RoundedBoxGeometry(3.6, 1.5, 1.6, 4, 0.5), dark, [0, 0.7, -2])
    const teeth = Array.from({ length: TEETH }, (_, i) => {
      const a = Math.PI + (Math.PI * (i + 0.5)) / TEETH // 왼쪽 → 앞 → 오른쪽
      const x = Math.cos(a) * 1.72
      const z = -Math.sin(a) * 2.35 - 0.62
      const o = new THREE.Group()
      add(o, new THREE.CapsuleGeometry(0.2, 0.26, 6, 16), white.clone(), [0, 0.2, 0])
      o.position.set(x, 0.72, z)
      o.rotation.y = -a
      root.add(o)
      return o
    })
    const jaw = new THREE.Group()
    jaw.position.set(0, 1.05, -1.7)
    add(jaw, plate(1.9, 3.4, 0.55), green, [0, 0.1, 0.25])
    add(jaw, plate(1.4, 2.8, 0.06), red, [0, -0.02, 0.3])
    for (const s of [-1, 1]) {
      add(jaw, new THREE.SphereGeometry(0.5, 20, 14), green, [s * 0.85, 1, 0.55])
      add(jaw, new THREE.SphereGeometry(0.34, 20, 14), eyeball, [s * 0.88, 1.14, 0.84])
      add(jaw, new THREE.SphereGeometry(0.16, 16, 12), black, [s * 0.86, 1.18, 1.13])
      add(jaw, new THREE.SphereGeometry(0.15, 14, 10), dark, [s * 0.42, 0.86, 3.2])
      for (let i = 0; i < 4; i++) add(jaw, new THREE.ConeGeometry(0.14, 0.34, 10), white, [s * (1.72 - i * i * 0.08), -0.12, 1 + i * 0.62], [Math.PI, 0, 0])
    }
    root.add(jaw)
    root.position.set(0, 0, 1.5)
    root.scale.setScalar(0.92)
    let open = -0.95
    let snapped = -1
    return {
      root,
      update: (dt, t, s) => {
        const pressed = s.d.pressed ?? []
        teeth.forEach((o, i) => {
          const down = pressed.includes(i)
          o.position.y += ((down ? 0.42 : 0.72) - o.position.y) * Math.min(1, dt * 14)
          const m = (o.children[0] as THREE.Mesh).material as THREE.MeshStandardMaterial
          m.color.set(i === s.d.bit ? '#ff5a5a' : down ? '#cbbfae' : '#fffaf0')
          const mine = s.phase === 'play' && s.d.turn === party.getState().me?.id && s.d.bit === undefined && !down
          m.emissive.set('#ffd93d')
          m.emissiveIntensity = mine ? 0.12 + Math.sin(t * 5) * 0.1 : 0
          if (mine) this.hits.push({ key: `t${i}`, tooth: i, at: o.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.25, 0)) })
        })
        if (pressed.length !== snapped) {
          if (pressed.length > snapped && snapped >= 0 && s.d.bit === undefined) sfx.pop()
          if (s.d.bit !== undefined && s.phase === 'play') {
            sfx.drum()
            this.shake = 0.8
          }
          snapped = pressed.length
        }
        const bite = s.d.bit !== undefined
        const want = bite ? 0.02 : -0.95 + Math.sin(t * 1.6) * 0.04
        open += (want - open) * Math.min(1, dt * (bite ? 26 : 4))
        jaw.rotation.x = open
      },
    }
  }

  private bottle(): Prop {
    const root = new THREE.Group()
    add(root, new THREE.CylinderGeometry(2, 1.85, 0.24, 48), std('#8a5b40'), [0, 0.55, 0.7])
    add(root, new THREE.CylinderGeometry(0.35, 0.6, 0.5, 24), std('#6b4432'), [0, 0.22, 0.7])
    add(root, new THREE.TorusGeometry(1.95, 0.05, 10, 60), std('#ffcf4a', { metalness: 0.4 }), [0, 0.67, 0.7], [Math.PI / 2, 0, 0])
    const b = new THREE.Group()
    const pts = [
      [0, 0],
      [0.3, 0],
      [0.32, 0.05],
      [0.32, 0.95],
      [0.27, 1.15],
      [0.13, 1.4],
      [0.11, 1.85],
      [0.14, 1.87],
      [0.14, 1.97],
      [0.1, 1.98],
    ].map(([x, y]) => new THREE.Vector2(x, y))
    const glass = add(b, new THREE.LatheGeometry(pts, 32), std('#3fae6a', { roughness: 0.12, metalness: 0.1, transparent: true, opacity: 0.86 }))
    const paper = add(b, new THREE.CylinderGeometry(0.327, 0.327, 0.5, 32, 1, true), std('#fff6df', { side: THREE.DoubleSide }), [0, 0.5, 0])
    const seal = add(b, new THREE.CylinderGeometry(0.332, 0.332, 0.16, 32, 1, true), std('#d9525e', { side: THREE.DoubleSide }), [0, 0.5, 0])
    for (const o of [glass, paper, seal]) o.position.y -= 0.95
    b.rotation.x = Math.PI / 2 // 눕혀서 입구가 +z
    const turn = new THREE.Group()
    turn.add(b)
    turn.position.set(0, 1.0, 0.7)
    root.add(turn)
    let from = 0
    let had = ''
    let clicks = 0
    return {
      root,
      update: (_dt, t, s) => {
        const { target } = s.d
        if (!target) {
          had = ''
          from = turn.rotation.y % (Math.PI * 2)
          turn.position.y = 1 + (s.phase === 'play' ? Math.abs(Math.sin(t * 3)) * 0.04 : 0)
          return
        }
        if (had !== target) {
          had = target
          turn.userData.at = performance.now()
          clicks = 0
        }
        const h = this.head(target)
        const aim = Math.atan2(h.x, h.z - 0.7)
        const end = from + Math.PI * 10 + ((((aim - from) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2))
        const v = clamp((performance.now() - turn.userData.at) / 1000 / SPIN_TIME, 0, 1)
        turn.rotation.y = from + (end - from) * (1 - (1 - v) ** 3)
        const c = Math.floor(turn.rotation.y / (Math.PI / 2))
        if (c !== clicks && v < 1) sfx.tick()
        clicks = c
        if (v >= 1) turn.position.y = 1 + Math.abs(Math.sin(t * 8)) * 0.08
      },
    }
  }

  /** 눈치게임: 가운데 커다란 빨간 단추 */
  private buzzer(): Prop {
    const root = new THREE.Group()
    add(root, new THREE.CylinderGeometry(1.25, 1.45, 0.6, 40), std('#ffcf4a', { roughness: 0.4 }), [0, 0.3, 1])
    add(root, new THREE.CylinderGeometry(1.05, 1.05, 0.16, 40), std('#5a3a78'), [0, 0.64, 1])
    const cap = add(
      root,
      new THREE.SphereGeometry(0.95, 36, 18, 0, Math.PI * 2, 0, Math.PI / 2),
      std('#f0413c', { roughness: 0.3, emissive: '#ff2a1a', emissiveIntensity: 0.25 }),
      [0, 0.7, 1],
      [0, 0, 0],
      [1, 0.62, 1],
    )
    let count = 0
    let push = 0
    return {
      root,
      update: (dt, _t, s) => {
        const n = s.d.taken?.length ?? 0
        if (n > count) push = 1
        count = n
        push = Math.max(0, push - dt * 4)
        cap.position.y = 0.7 - Math.sin(push * Math.PI) * 0.22
      },
    }
  }

  private track(): Prop {
    const root = new THREE.Group()
    add(root, new RoundedBoxGeometry(12.4, 0.12, 8.2, 3, 0.05), std('#6bbf6a', { roughness: 0.95 }), [0, 0.02, 0])
    for (let i = 0; i < 16; i++)
      for (const c of [0, 1]) add(root, new THREE.BoxGeometry(0.24, 0.02, 0.51), std((i + c) % 2 ? '#2a2436' : '#ffffff'), [4.72 + c * 0.24, 0.09, -3.83 + i * 0.51])
    for (const z of [-4.1, 4.1]) {
      add(root, new THREE.CylinderGeometry(0.09, 0.09, 3.6, 10), std('#ffffff'), [4.84, 1.8, z])
      add(root, new THREE.SphereGeometry(0.2, 14, 10), std('#ffcf4a'), [4.84, 3.65, z])
    }
    for (let i = 0; i < 12; i++)
      add(root, new THREE.ConeGeometry(0.24, 0.46, 3), std(FUN[i % 8]), [4.84, 3.2 - Math.sin(((i + 0.5) / 12) * Math.PI) * 0.3, -3.75 + i * 0.68], [Math.PI, 0, 0])
    return { root, update: () => {} }
  }

  private watch(): Prop {
    const root = new THREE.Group()
    const face = document.createElement('canvas')
    face.width = face.height = 512
    const map = new THREE.CanvasTexture(face)
    map.colorSpace = THREE.SRGBColorSpace
    const g = face.getContext('2d')!
    const draw = (goal: number) => {
      g.fillStyle = '#fffaf0'
      g.fillRect(0, 0, 512, 512)
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2
        g.fillStyle = i === goal % 12 ? '#e8483f' : '#3a2a4a'
        g.font = `700 ${i === goal % 12 ? 74 : 46}px ${TITLE_FONT}`
        g.fillText(String(i || 12), 256 + Math.sin(a) * 196, 256 - Math.cos(a) * 196)
      }
      map.needsUpdate = true
    }
    draw(0)
    const body = new THREE.Group()
    add(body, new THREE.CylinderGeometry(1.5, 1.5, 0.45, 56), std('#d9434f', { roughness: 0.35 }), [0, 0, 0], [Math.PI / 2, 0, 0])
    add(body, new THREE.TorusGeometry(1.42, 0.12, 14, 60), std('#ffcf4a', { metalness: 0.4, roughness: 0.3 }), [0, 0, 0.24])
    add(body, new THREE.CylinderGeometry(0.2, 0.2, 0.4, 20), std('#ffcf4a', { metalness: 0.4 }), [0, 1.68, 0])
    const dial = new THREE.Mesh(new THREE.CircleGeometry(1.34, 56), new THREE.MeshBasicMaterial({ map, toneMapped: false }))
    dial.position.z = 0.235
    body.add(dial)
    const hand = new THREE.Group()
    add(hand, new THREE.BoxGeometry(0.075, 1, 0.05), std('#2a2140'), [0, 0.45, 0])
    add(hand, new THREE.CylinderGeometry(0.12, 0.12, 0.08, 18), std('#e8483f'), [0, 0, 0], [Math.PI / 2, 0, 0])
    hand.position.z = 0.32
    body.add(hand)
    // 가리는 뚜껑
    const lid = new THREE.Group()
    add(lid, new THREE.SphereGeometry(1.38, 44, 16, 0, Math.PI * 2, 0, Math.PI / 2), std('#7a4fb0', { roughness: 0.4 }), [0, 0, 0], [Math.PI / 2, 0, 0], [1, 0.2, 1])
    const q = label('?', { bg: '#7a4fb0', fg: '#ffd93d', size: 1.5 })
    q.position.set(0, 0, 0.6)
    q.material.depthTest = true
    lid.add(q)
    lid.position.z = 0.3
    body.add(lid)
    body.position.set(0, 1.75, 1.1)
    root.add(body)
    let drawn = 0
    let sec = 0
    return {
      root,
      update: (dt, t, s) => {
        const goal = s.d.goal ?? 0
        if (goal !== drawn) draw((drawn = goal))
        const age = (performance.now() - party.getState().phaseAt) / 1000
        const run = s.phase === 'play' ? age : s.phase === 'over' ? goal : 0
        if (Math.floor(run) !== sec && s.phase === 'play' && age < PEEK_TIME + 0.1) sfx.tick()
        sec = Math.floor(run)
        hand.rotation.z = -(run / 12) * Math.PI * 2
        const hide = s.phase === 'play' && age > PEEK_TIME ? 1 : 0
        const v = lid.scale.x + (hide - lid.scale.x) * Math.min(1, dt * 12)
        lid.scale.setScalar(Math.max(0.001, v))
        lid.visible = v > 0.02
        body.rotation.z = Math.sin(t * 5) * 0.03
      },
    }
  }

  private wheel(pens: string[]): Prop {
    const root = new THREE.Group()
    const n = pens.length
    const c = document.createElement('canvas')
    c.width = c.height = 1024
    const g = c.getContext('2d')!
    const paint = () =>
      pens.forEach((text, i) => {
        const a0 = (i / n) * Math.PI * 2 - Math.PI / 2 - Math.PI / n
        // 첫 칸과 마지막 칸이 같은 색으로 붙지 않게
        g.fillStyle = FUN[i === n - 1 && i % FUN.length === 0 ? 1 : i % FUN.length]
        g.beginPath()
        g.moveTo(512, 512)
        g.arc(512, 512, 512, a0, a0 + (Math.PI * 2) / n)
        g.fill()
        g.save()
        g.translate(512, 512)
        g.rotate((i / n) * Math.PI * 2)
        g.fillStyle = '#2a1a3a'
        g.textAlign = 'center'
        // 칸에 들어갈 만큼만 크게. 안 되면 두세 줄로 나눠요
        const { lines, size } = fitLines(g, text, (y) => 2 * y * Math.tan(Math.PI / n) * 0.86)
        g.font = `${size}px ${TITLE_FONT}`
        lines.forEach((l, j) => g.fillText(l, 0, -418 + size * 0.36 + j * size * 1.08))
        g.restore()
      })
    paint()
    const map = new THREE.CanvasTexture(c)
    map.colorSpace = THREE.SRGBColorSpace
    map.anisotropy = 8
    // 직접 적은 글자는 글씨체를 아직 안 받았을 수 있어요. 받으면 다시 그려요
    void document.fonts
      .load(`62px ${TITLE_FONT}`, pens.join(''))
      .then(() => {
        paint()
        map.needsUpdate = true
      })
      .catch(() => {})
    const disc = new THREE.Group()
    const front = new THREE.Mesh(new THREE.CircleGeometry(2.05, 72), new THREE.MeshBasicMaterial({ map, toneMapped: false }))
    front.position.z = 0.17
    disc.add(front)
    add(disc, new THREE.CylinderGeometry(2.1, 2.1, 0.32, 72), std('#7a2f45'), [0, 0, 0], [Math.PI / 2, 0, 0])
    add(disc, new THREE.TorusGeometry(2.1, 0.11, 14, 72), std('#ffcf4a', { metalness: 0.4, roughness: 0.3 }), [0, 0, 0.1])
    add(disc, new THREE.SphereGeometry(0.28, 24, 16), std('#ffcf4a', { metalness: 0.4, roughness: 0.3 }), [0, 0, 0.18])
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.5) / n) * Math.PI * 2
      add(disc, new THREE.SphereGeometry(0.09, 12, 10), std('#fffaf0'), [Math.sin(a) * 1.96, Math.cos(a) * 1.96, 0.24])
    }
    disc.position.set(0, 2.5, 1)
    root.add(disc)
    const pin = add(root, new THREE.ConeGeometry(0.24, 0.62, 4), std('#e8483f', { roughness: 0.35 }), [0, 4.72, 1.3], [Math.PI, 0, 0])
    for (const s of [-1, 1]) add(root, new THREE.BoxGeometry(0.22, 3.3, 0.22), std('#6b4432'), [s * 0.95, 1.2, 0.6], [0, 0, s * 0.3])
    let last = 0
    let done = false
    return {
      root,
      update: (dt, _t, s) => {
        const age = (performance.now() - party.getState().phaseAt) / 1000
        const v = clamp(age / SPIN_TIME, 0, 1)
        // 위에 있는 바늘에 고른 칸이 오도록
        const end = Math.PI * 2 * 5 + ((s.penalty ?? 0) / n) * Math.PI * 2 + (((s.gid.charCodeAt(0) + (s.penalty ?? 0) * 5) % 9) - 4) * 0.06
        disc.rotation.z = end * (1 - (1 - v) ** 3)
        const c = Math.floor((disc.rotation.z / (Math.PI * 2)) * n + 0.5)
        if (c !== last && v < 1) {
          sfx.tick()
          pin.rotation.z = 0.35
        }
        last = c
        pin.rotation.z *= Math.exp(-14 * dt)
        if (v < 1) done = false
        else if (!done) {
          done = true
          sfx.win()
          this.burst(0, 4.6, 1.6, 5)
        }
      },
    }
  }

  dispose() {
    this.dead = true
    // 사람 모델은 캠프와 같이 쓰는 것이라 빼고 정리해요
    this.actors.forEach((a) => a.person?.root.removeFromParent())
    this.scene.traverse((o) => {
      if (o instanceof THREE.InstancedMesh) o.dispose()
      if (!(o instanceof THREE.Mesh) || o instanceof THREE.SkinnedMesh) return
      o.geometry.dispose()
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
        m.map?.dispose?.()
        m.dispose()
      }
    })
  }
}
