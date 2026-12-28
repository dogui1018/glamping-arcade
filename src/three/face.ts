import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

/**
 * 얼굴: 까만 점눈, 발그레한 볼, 작은 입. 원래 모델은 눈과 입이 굳어 있어서 새로 그리고,
 * 머리뼈에 매달아 깜빡임과 표정(웃음, 놀람)을 바꿔요
 */
export type Mood = 'calm' | 'happy' | 'wow' | 'asleep'
type Find = (i: number) => number
type Surface = (x: number, y: number) => number

/** 점들을 지나는 부드러운 면 z = f(x, y)를 최소제곱으로 구해요 */
function fit(points: number[][]) {
  const terms = (x: number, y: number) => {
    const h = y - 1.4
    return [1, x * x, h, h * h, x * x * h, x * x * x * x]
  }
  const n = 6
  const m = Array.from({ length: n }, () => new Array<number>(n + 1).fill(0))
  for (const [x, y, z] of points) {
    const t = terms(x, y)
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) m[i][j] += t[i] * t[j]
      m[i][n] += t[i] * z
    }
  }
  for (let i = 0; i < n; i++) {
    m[i][i] += 1e-6
    let p = i
    for (let k = i + 1; k < n; k++) if (Math.abs(m[k][i]) > Math.abs(m[p][i])) p = k
    ;[m[i], m[p]] = [m[p], m[i]]
    for (let k = 0; k < n; k++) {
      if (k === i) continue
      const f = m[k][i] / m[i][i]
      for (let j = i; j <= n; j++) m[k][j] -= f * m[i][j]
    }
  }
  const c = m.map((row, i) => row[n] / row[i])
  return (x: number, y: number) => terms(x, y).reduce((sum, t, i) => sum + t * c[i], 0)
}

/** 원래 눈을 빼고, 코와 눈썹을 작게, 입술 자리를 매끈하게 */
export function softHead(src: THREE.BufferGeometry, find: Find, { nose = 0.62, brow = 0.72, beard = false } = {}) {
  const geo = src.clone()
  const pos = geo.attributes.position
  const uv = geo.attributes.uv
  const boxes = new Map<number, THREE.Box3>()
  const v = new THREE.Vector3()
  for (let i = 0; i < pos.count; i++) {
    const b = boxes.get(find(i)) ?? new THREE.Box3()
    boxes.set(find(i), b.expandByPoint(v.fromBufferAttribute(pos, i)))
  }
  const kind = (i: number) => {
    const b = boxes.get(find(i))!
    const [w, h, d] = [b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z]
    if (b.min.z < 0.2) return ''
    if (w < 0.16 && b.min.y > 1.5 && b.max.y < 1.7 && Math.abs(b.min.x + b.max.x) > 0.2) return 'eye'
    if (Math.abs(b.min.x + b.max.x) < 0.05 && b.max.y < 1.75 && w < 0.25) return 'nose'
    if (h < 0.17 && b.min.y > 1.62 && b.max.y < 1.88 && w > 0.15 && w < 0.36 && Math.abs(b.min.x + b.max.x) > 0.2 && d < 0.25) return 'brow'
    return ''
  }
  const skin: number[] = []
  const mouth: number[] = []
  const snout: number[] = []
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i)
    const k = kind(i)
    if (k) {
      const b = boxes.get(find(i))!
      const c = b.getCenter(new THREE.Vector3())
      if (k === 'nose') pos.setXYZ(i, v.x * nose, c.y - 0.04 + (v.y - c.y) * nose, b.min.z + 0.01 + (v.z - b.min.z) * nose)
      if (k === 'brow') pos.setXYZ(i, c.x + (v.x - c.x) * 0.86, c.y + 0.035 + (v.y - c.y) * brow, v.z - 0.006)
      continue
    }
    if (boxes.get(find(i))!.max.y < 1.9) continue
    const plain = uv.getX(i) < 0.125 && uv.getY(i) < 0.25
    if (Math.abs(v.x) < 0.27 && v.y > 1.27 && v.y < 1.49 && v.z > 0.24 && (plain || uv.getY(i) >= 0.25 || uv.getX(i) >= 0.25)) mouth.push(i)
    else if (Math.abs(v.x) < 0.13 && v.y > 1.45 && v.y < 1.74 && v.z > 0.4 && plain) snout.push(i)
    else if (v.z > 0.12 && v.y > 1.2 && v.y < 1.72 && Math.abs(v.x) < 0.42 && plain) skin.push(i)
  }
  if (beard || skin.length < 12) mouth.length = 0
  // 코가 따로 떨어져 있는 얼굴은 그 코를 작게 줄여 쓰고, 얼굴에 붙어 있는 코만 펴요
  if ([...boxes.keys()].some((k) => kind(k) === 'nose')) snout.length = 0
  // 볼과 턱을 지나는 매끈한 면을 구해서, 튀어나온 입과 코를 그 면으로 눌러요
  // 입술 겉면도 함께 지나게 해서 앞으로 부풀지 않게 하고, 움푹 팬 입 안쪽 점은 빼고 다시 구해요
  const points = [...skin, ...mouth].map((i) => [pos.getX(i), pos.getY(i), pos.getZ(i)])
  const rough = fit(points)
  const smooth = fit(points.filter(([x, y, z]) => Math.abs(z - rough(x, y)) < 0.03))
  const face = (x: number, y: number) => smooth(x, y) - 0.012
  const normal = geo.attributes.normal
  for (const i of [...mouth, ...snout]) {
    const [x, y] = [pos.getX(i), pos.getY(i)]
    // 턱 끝에서는 원래 얼굴과 부드럽게 이어요
    pos.setZ(i, THREE.MathUtils.lerp(pos.getZ(i), face(x, y) - (y > 1.47 ? 0.022 : 0.004), THREE.MathUtils.smoothstep(y, 1.26, 1.335)))
    // 빛을 받는 방향은 둘레 볼의 방향을 이어요 (얼굴뼈가 모두 같아서 한 식으로 충분해요)
    v.set(2.6 * x, -0.2 - 0.42 * THREE.MathUtils.smoothstep(1.42 - y, 0, 0.15), 1)
    v.z = Math.sqrt(Math.max(0.12, 1 - v.x * v.x - v.y * v.y))
    v.normalize()
    normal.setXYZ(i, v.x, v.y, v.z)
  }
  // 입가의 색도 둘레 피부의 명암을 따라 자연스럽게
  if (mouth.length) {
    const tone = fit(skin.map((i) => [pos.getX(i), pos.getY(i), uv.getY(i)]))
    const u = skin.map((i) => uv.getX(i)).sort((a, b) => a - b)[skin.length >> 1]
    for (const i of mouth) uv.setXY(i, u, THREE.MathUtils.clamp(tone(pos.getX(i), pos.getY(i)), 0.004, 0.246))
  }
  const ix = geo.index!
  const keep: number[] = []
  for (let i = 0; i < ix.count; i += 3) if (kind(ix.getX(i)) !== 'eye') keep.push(ix.getX(i), ix.getX(i + 1), ix.getX(i + 2))
  geo.setIndex(keep)
  return { geo, face: beard ? undefined : face, nose: snout.length > 8 }
}

const basic = (color: string) => new THREE.MeshBasicMaterial({ color })
const INK = basic('#2a1c22')
const LIP = basic('#8a433b')
const TONGUE = basic('#ff8f8a')
const NOSE = new THREE.MeshStandardMaterial({ color: '#f6cbb4', roughness: 0.8 })
type P3 = [number, number, number]
const ball = (x: number, y: number, z: number, p: P3 = [0, 0, 0]) => new THREE.SphereGeometry(1, 18, 12).scale(x, y, z).translate(...p)
/** 양 끝이 둥근 선 */
const line = (pts: P3[], r: number) => [
  new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 14, r, 7),
  ball(r, r, r, pts[0]),
  ball(r, r, r, pts[pts.length - 1]),
]
const at = (g: THREE.BufferGeometry, p: P3, r: P3) => g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...r)).setPosition(...p))
const join = (list: THREE.BufferGeometry[]) => mergeGeometries(list.map((g) => (g.index ? g.toNonIndexed() : g)))

type Parts = Record<'open' | 'shut' | 'arc' | 'smile' | 'laugh' | 'tongue' | 'oh' | 'nose', THREE.BufferGeometry | null>
function build(face: Surface | undefined, lash: boolean, nose: boolean): Parts {
  /** 두 눈에 같은 모양을. s는 왼쪽 -1, 오른쪽 1 */
  const eyes = (shape: (s: number) => THREE.BufferGeometry[]) => join([-1, 1].flatMap((s) => shape(s).map((g) => at(g, [s * 0.192, 1.595, 0.412], [0, s * 0.36, 0]))))
  const curve = (k: number): P3[] => [
    [-0.06, -0.014 * k, 0.04],
    [0, 0.034 * k, 0.05],
    [0.06, -0.014 * k, 0.04],
  ]
  /** 눈꼬리에서 바깥으로 살짝 올라가는 속눈썹 두 가닥 */
  const lashes = (s: number, y: number): THREE.BufferGeometry[] =>
    lash
      ? [
          ...line(
            [
              [s * 0.022, y + 0.056, 0.02],
              [s * 0.052, y + 0.05, 0.014],
              [s * 0.088, y + 0.068, -0.004],
            ],
            0.0105,
          ),
          ...line(
            [
              [s * 0.04, y + 0.03, 0.02],
              [s * 0.066, y + 0.027, 0.008],
              [s * 0.09, y + 0.036, -0.006],
            ],
            0.0082,
          ),
        ]
      : []
  const parts: Parts = {
    open: eyes((s) => [ball(0.05, 0.068, 0.034, [0, 0, 0.006]), ...lashes(s, 0)]),
    shut: eyes((s) => [...line(curve(-0.7), 0.0125), ...lashes(s, -0.05)]),
    arc: eyes(() => line(curve(1), 0.0145)),
    smile: null,
    laugh: null,
    tongue: null,
    oh: null,
    nose: nose && face ? ball(0.05, 0.043, 0.05, [0, 1.545, face(0, 1.545)]) : null,
  }
  if (!face) return parts // 수염 난 얼굴은 원래 입을 써요
  parts.smile = join(
    line(
      [
        [-0.058, 1.421, face(0.058, 1.421) + 0.004],
        [0, 1.4, face(0, 1.4) + 0.004],
        [0.058, 1.421, face(0.058, 1.421) + 0.004],
      ],
      0.011,
    ),
  )
  const sh = new THREE.Shape()
  sh.moveTo(-0.07, 0)
  sh.quadraticCurveTo(0, 0.012, 0.07, 0)
  sh.quadraticCurveTo(0.048, -0.078, 0, -0.078)
  sh.quadraticCurveTo(-0.048, -0.078, -0.07, 0)
  const spot: P3 = [0, 1.442, face(0, 1.41) + 0.002]
  parts.laugh = at(new THREE.ExtrudeGeometry(sh, { depth: 0.01, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 2 }), spot, [0.22, 0, 0])
  parts.tongue = at(ball(0.034, 0.02, 0.01, [0, -0.056, 0.016]), spot, [0.22, 0, 0])
  parts.oh = ball(0.03, 0.038, 0.018, [0, 1.4, face(0, 1.4) + 0.002])
  return parts
}

const built = new Map<string, Parts>()
export class Face {
  readonly root = new THREE.Group()
  private part = {} as Record<keyof Parts, THREE.Mesh | undefined>
  private mood: Mood = 'calm'
  private wait = 1 + Math.random() * 3
  private shown = ''
  /** 짙은 선글라스를 썼는지. 감은 눈이 렌즈 앞으로 비치지 않게 눈을 그리지 않아요 */
  private dark: boolean

  /** key가 같으면 만들어 둔 모양을 함께 써요 */
  constructor(key: string, face: Surface | undefined, { lash = false, nose = false, dark = false } = {}) {
    this.dark = dark
    let geo = built.get(key)
    if (!geo) built.set(key, (geo = build(face, lash, nose)))
    const skin: Partial<Record<keyof Parts, THREE.Material>> = { smile: LIP, laugh: LIP, oh: LIP, tongue: TONGUE, nose: NOSE }
    for (const [name, g] of Object.entries(geo) as [keyof Parts, THREE.BufferGeometry | null][]) {
      if (!g) continue
      const m = (this.part[name] = new THREE.Mesh(g, skin[name] ?? INK))
      m.name = `face_${name}`
      this.root.add(m)
    }
    this.show()
  }

  feel(mood: Mood) {
    if (mood === this.mood) return
    this.mood = mood
    this.show()
  }

  /** 몇 초마다 한 번씩 눈을 깜빡여요 */
  tick(dt: number) {
    this.wait -= dt
    if (this.wait < -0.13) this.wait = 2.2 + Math.random() * 3.6
    this.show()
  }

  private show() {
    const { mood } = this
    const eye = mood === 'happy' ? 'arc' : mood === 'asleep' || (this.wait < 0 && mood === 'calm') ? 'shut' : 'open'
    const mouth = mood === 'happy' ? 'laugh' : mood === 'wow' ? 'oh' : 'smile'
    if (this.shown === eye + mouth) return
    this.shown = eye + mouth
    for (const n of ['open', 'shut', 'arc', 'smile', 'laugh', 'oh'] as const) if (this.part[n]) this.part[n].visible = (n === eye && !this.dark) || n === mouth
    if (this.part.tongue) this.part.tongue.visible = mouth === 'laugh'
  }
}

/** 캐릭터 재질에 더하는 셰이더: 피부는 맑게, 볼은 발그레하게, 가장자리에는 부드러운 빛. vSpot은 차렷 자세의 자리예요 */
const SKIN_GLSL = `{ vec2 sk = vMapUv * vec2(8., 4.);
  if (sk.x >= 0. && sk.x < 1. && sk.y >= 0. && sk.y < 1.) {
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1., .76, .63), .5);
    // 얼굴은 원본 색상표의 얼룩 없이, 이마에서 턱으로 은은하게
    if (vSpot.y > 1.21) diffuseColor.rgb = mix(vec3(.87, .55, .42), vec3(.97, .665, .505), smoothstep(1.2, 1.75, vSpot.y));
    float ck = length(vec2((abs(vSpot.x) - .295) / .11, (vSpot.y - 1.452) / .074));
    if (vSpot.z > .05) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.96, .3, .28), .62 * smoothstep(1., .05, ck));
  } }`
const EDGE_GLSL = `{ float edge = pow(1. - saturate(dot(normalize(vViewPosition), normal)), 2.6); totalEmissiveRadiance += (diffuseColor.rgb * .55 + .06) * edge * .4; }`
export function soften(sh: { vertexShader: string; fragmentShader: string }) {
  sh.vertexShader = sh.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vSpot;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSpot = position;')
  sh.fragmentShader = sh.fragmentShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vSpot;')
    .replace('#include <color_fragment>', `#include <color_fragment>\n${SKIN_GLSL}`)
    .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${EDGE_GLSL}`)
}
