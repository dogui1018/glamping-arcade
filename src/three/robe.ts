import * as THREE from 'three'
import { mergeGeometries, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

/**
 * 두루마기. 다른 옷을 빌리지 않고 처음부터 만들어요: 어깨에서 자락까지 한 벌로 흐르는 몸판, 넓은 소매(배래),
 * 왼쪽이 위로 오게 여민 앞자락(섶), 깃과 하얀 동정, 긴 고름, 은은한 꽃무늬.
 * 모든 조각이 가슴·허리·다리뼈를 함께 따라가서 걷거나 앉아도 한 벌로 움직여요.
 */
type Geo = THREE.BufferGeometry
type P2 = [number, number]
export type FindBone = (bone: string) => { bone: THREE.Bone; inverse: THREE.Matrix4 }
const step = THREE.MathUtils.smoothstep

/** 높이마다 몸판의 반지름 [높이, 옆, 앞뒤] */
const BODY: [number, number, number][] = [
  [1.27, 0.15, 0.14],
  [1.235, 0.23, 0.185],
  [1.19, 0.29, 0.22],
  [1.12, 0.322, 0.252],
  [1.02, 0.34, 0.28],
  [0.9, 0.352, 0.3],
  [0.78, 0.366, 0.315],
  [0.66, 0.386, 0.335],
  [0.55, 0.408, 0.357],
  [0.44, 0.434, 0.384],
  [0.33, 0.462, 0.412],
  [0.23, 0.488, 0.438],
  [0.17, 0.5, 0.45],
  [0.15, 0.492, 0.442],
]
/** 이 아래는 앉을 때 바닥에 퍼진 모양으로 바뀌어요 */
const WAIST = 0.55
const radii = (y: number): P2 => {
  const i = Math.max(
    1,
    BODY.findIndex((r) => r[0] <= y),
  )
  const [a, b] = [BODY[i - 1], BODY[i]]
  const v = THREE.MathUtils.clamp((a[0] - y) / (a[0] - b[0]), 0, 1)
  return [a[1] + (b[1] - a[1]) * v, a[2] + (b[2] - a[2]) * v]
}
/** 아래로 갈수록 생기는 자락의 주름 */
const fold = (a: number, y: number) => 1 + 0.03 * step(0.75 - y, 0, 0.6) * Math.cos(a * 7 + 0.5)
/** 몸판 겉면의 앞뒤 자리 */
const surface = (x: number, y: number) => {
  const [rx, rz] = radii(y)
  const v = THREE.MathUtils.clamp(x / rx, -0.985, 0.985)
  return rz * Math.sqrt(1 - v * v) * fold(Math.atan2(x / rx, Math.sqrt(1 - v * v)), y)
}

/** 겉면을 따라 붙는 납작한 띠. 옷에서 lift만큼 떠 있어요 */
function strip(path: P2[], width: number | ((v: number) => number), lift: number, { back = false, shift = 0, n = 22 } = {}) {
  const curve = new THREE.CatmullRomCurve3(path.map(([x, y]) => new THREE.Vector3(x, y, 0)))
  const pos: number[] = []
  const ix: number[] = []
  for (let i = 0; i <= n; i++) {
    const v = i / n
    const p = curve.getPoint(v)
    const t = curve.getTangent(v)
    const w = (typeof width === 'number' ? width : width(v)) / 2
    for (const [side, up] of [
      [-1, -0.02],
      [-1, lift],
      [0, lift + 0.004],
      [1, lift],
      [1, -0.02],
    ]) {
      const x = p.x - t.y * (side * w + shift)
      const y = p.y + t.x * (side * w + shift)
      const z = surface(x, y) + up
      pos.push(x, y, back ? -z : z)
    }
    if (i < n)
      for (let k = 0; k < 4; k++) {
        const [a, b] = [i * 5 + k, i * 5 + k + 5]
        ix.push(a, b, a + 1, a + 1, b, b + 1)
      }
  }
  // 양 끝을 막아요
  for (const s of [0, n * 5]) ix.push(s, s + 1, s + 3, s, s + 3, s + 4, s + 1, s + 2, s + 3)
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setIndex(ix)
  const out = toCreasedNormals(g, 0.7)
  return out
}

/** 깃 사이로 보이는 속저고리. 겉면을 촘촘히 따라가는 역삼각형이에요 */
function inner() {
  const g = new THREE.PlaneGeometry(1, 1, 16, 12)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const y = 0.985 + (p.getY(i) + 0.5) * 0.265
    const wide = Math.min(0.06 + Math.max(0, y - 1.0) * 0.98, radii(y)[0] * 0.93)
    const x = p.getX(i) * 2 * wide
    p.setXYZ(i, x, y, surface(x, y) + 0.011)
  }
  g.computeVertexNormals()
  return g
}

/** 몸을 한 바퀴 도는 면. from~to 높이만 (둘 다 WAIST에서 이어져요) */
function shell(from: number, to: number, lift = 0) {
  const [rows, cols] = [26, 72]
  const pos: number[] = []
  const uv: number[] = []
  const ix: number[] = []
  for (let i = 0; i <= rows; i++) {
    const y = from + (to - from) * (i / rows)
    const [rx, rz] = radii(y)
    for (let j = 0; j <= cols; j++) {
      const a = (j / cols) * Math.PI * 2 - Math.PI
      const k = fold(a, y)
      pos.push(Math.sin(a) * (rx + lift) * k, y, Math.cos(a) * (rz + lift) * k)
      uv.push((j / cols) * 12, y / 0.2)
      if (i < rows && j < cols) {
        const q = i * (cols + 1) + j
        ix.push(q, q + cols + 1, q + 1, q + 1, q + cols + 1, q + cols + 2)
      }
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex(ix)
  // 위아래가 이어지는 곳에 선이 생기지 않게 빛 방향을 식으로 구해요
  const normal: number[] = []
  const at = (a: number, y: number) => {
    const [rx, rz] = radii(y)
    const k = fold(a, y)
    return new THREE.Vector3(Math.sin(a) * rx * k, y, Math.cos(a) * rz * k)
  }
  for (let i = 0; i <= rows; i++) {
    const y = from + (to - from) * (i / rows)
    for (let j = 0; j <= cols; j++) {
      const a = (j / cols) * Math.PI * 2 - Math.PI
      const du = at(a + 0.02, y).sub(at(a - 0.02, y))
      const dv = at(a, y + 0.03).sub(at(a, y - 0.03))
      const v = du.cross(dv).normalize()
      normal.push(v.x, v.y, v.z)
    }
  }
  g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3))
  return g
}

/** 소매 [뼈를 따라간 자리, 위, 아래, 앞뒤]. 아래쪽이 둥글게 불룩해요 (배래) */
const SLEEVE: [number, number, number, number][] = [
  [0.14, 0.1, 0.12, 0.1],
  [0.24, 0.112, 0.135, 0.125],
  [0.36, 0.118, 0.165, 0.138],
  [0.48, 0.122, 0.2, 0.146],
  [0.58, 0.125, 0.222, 0.15],
  [0.67, 0.126, 0.214, 0.15],
  [0.735, 0.126, 0.172, 0.144],
]
function sleeve(s: 1 | -1, from: number, to: number, lift = 0, cap = false) {
  const line = new THREE.CatmullRomCurve3(SLEEVE.map(([x, a, b]) => new THREE.Vector3(x, a, b)))
  const deep = new THREE.CatmullRomCurve3(SLEEVE.map(([x, , , z]) => new THREE.Vector3(x, z, 0)))
  const [rows, cols] = [18, 28]
  const pos: number[] = []
  const uv: number[] = []
  const ix: number[] = []
  for (let i = 0; i <= rows; i++) {
    const v = from + (to - from) * (i / rows)
    const { x, y: top, z: low } = line.getPoint(v)
    const rz = deep.getPoint(v).y + lift
    for (let j = 0; j <= cols; j++) {
      const a = (j / cols) * Math.PI * 2
      const c = Math.cos(a)
      pos.push(s * x, 1.11 + (c > 0 ? c * (top + lift) : c * (low + lift)), Math.sin(a) * rz)
      uv.push((j / cols) * 5, x / 0.2)
      if (i < rows && j < cols) {
        const q = i * (cols + 1) + j
        ix.push(...(s > 0 ? [q, q + 1, q + cols + 1, q + 1, q + cols + 2, q + cols + 1] : [q, q + cols + 1, q + 1, q + 1, q + cols + 1, q + cols + 2]))
      }
    }
  }
  if (cap) {
    const base = rows * (cols + 1)
    for (let j = 1; j < cols - 1; j++) ix.push(base, base + j, base + j + 1)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex(ix)
  return cap ? toCreasedNormals(g, 0.9) : (g.computeVertexNormals(), g)
}

/** 역할(색)마다 조각. upper는 늘 보이고 lower는 서 있을 때만 보여요 */
function build() {
  const line = (path: P2[], back = false) => strip(path, 0.016, 0.007, { back, n: 14 })
  /** 몸판 옆선: 옆구리에서 자락까지 */
  const side = (s: number, lo: number, hi: number) => {
    const g = new THREE.BufferGeometry()
    const pos: number[] = []
    const ix: number[] = []
    for (let i = 0; i <= 12; i++) {
      const y = hi + (lo - hi) * (i / 12)
      const [rx] = radii(y)
      const x = s * rx * fold((s * Math.PI) / 2, y)
      pos.push(x, y, -0.008, x + s * 0.007, y, 0, x, y, 0.008)
      if (i < 12) for (const k of [0, 1]) ix.push(i * 3 + k, i * 3 + k + 3, i * 3 + k + 1, i * 3 + k + 1, i * 3 + k + 3, i * 3 + k + 4)
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    g.setIndex(ix)
    g.computeVertexNormals()
    return g
  }
  const taper = (a: number, b: number) => (v: number) => a + (b - a) * v
  // 깃 위쪽 가닥은 왼쪽 목에서 오른쪽 가슴으로 내려와요
  const over: P2[] = [
    [0.25, 1.215],
    [0.185, 1.13],
    [0.06, 1.0],
    [-0.115, 0.862],
  ]
  const under: P2[] = [
    [-0.25, 1.215],
    [-0.185, 1.13],
    [-0.08, 1.03],
    [-0.02, 0.975],
  ]
  const neck = new THREE.TorusGeometry(0.215, 0.05, 10, 30, Math.PI * 1.1)
    .rotateZ(-Math.PI * 0.05)
    .rotateX(-Math.PI / 2)
    .translate(0, 1.225, -0.0)
  const white = new THREE.TorusGeometry(0.195, 0.036, 8, 30, Math.PI * 1.1)
    .rotateZ(-Math.PI * 0.05)
    .rotateX(-Math.PI / 2)
    .translate(0, 1.268, -0.0)
  const knot = new THREE.SphereGeometry(0.5, 14, 10).scale(0.085, 0.075, 0.06).translate(-0.1, 0.868, surface(-0.1, 0.868) + 0.045)
  const front: P2[] = [
    [-0.128, 0.84],
    [-0.15, 0.7],
    [-0.168, WAIST],
  ]
  const frontLow: P2[] = [
    [-0.168, WAIST],
    [-0.195, 0.35],
    [-0.212, 0.18],
  ]
  const upper: Record<string, Geo[]> = {
    main: [shell(1.27, WAIST), sleeve(1, 0, 1), sleeve(-1, 0, 1)],
    second: [
      strip(over, 0.092, 0.026),
      strip(under, 0.092, 0.014),
      neck,
      knot,
      // 고름: 매듭에서 왼쪽으로 나온 고리와 길게 늘어진 두 가닥
      strip(
        [
          [-0.1, 0.872],
          [-0.02, 0.9],
          [0.085, 0.905],
        ],
        (v) => 0.045 + 0.045 * Math.sin(Math.min(1, v * 1.25) * Math.PI * 0.62),
        0.05,
        { n: 14 },
      ),
      strip(
        [
          [-0.095, 0.86],
          [-0.07, 0.66],
          [-0.055, 0.4],
        ],
        taper(0.05, 0.075),
        0.036,
      ),
      strip(
        [
          [-0.11, 0.86],
          [-0.165, 0.7],
          [-0.2, 0.5],
        ],
        taper(0.05, 0.072),
        0.026,
      ),
    ],
    white: [
      strip(over.slice(0, 3).concat([[0.0, 0.952]]), 0.036, 0.034, { shift: -0.05 }),
      strip(under, 0.036, 0.022, { shift: 0.05 }),
      white,
      // 깃 사이로 보이는 속저고리
      inner(),
      sleeve(1, 0.94, 1, 0.008, true),
      sleeve(-1, 0.94, 1, 0.008, true),
    ],
    line: [
      line(front),
      line(
        [
          [0, 1.17],
          [0, WAIST],
        ],
        true,
      ),
      side(1, WAIST, 0.95),
      side(-1, WAIST, 0.95),
    ],
  }
  const lower: Record<string, Geo[]> = {
    main: [shell(WAIST, 0.15)],
    line: [
      line(frontLow),
      line(
        [
          [0, WAIST],
          [0, 0.18],
        ],
        true,
      ),
      side(1, 0.18, WAIST),
      side(-1, 0.18, WAIST),
    ],
    second: [shell(0.215, 0.165, 0.006)],
    under: [
      new THREE.CircleGeometry(1, 40)
        .rotateX(Math.PI / 2)
        .scale(radii(0.24)[0] * 0.95, 1, radii(0.24)[1] * 0.95)
        .translate(0, 0.24, 0),
    ],
  }
  return { upper: join(upper), lower: join(lower) }
}
const BONES = ['chest', 'spine', 'hips', 'upperlegl', 'upperlegr', 'upperarml', 'lowerarml', 'wristl', 'upperarmr', 'lowerarmr', 'wristr'] as const
function join(set: Record<string, Geo[]>) {
  return Object.entries(set).map(([role, list]) => {
    const geo = mergeGeometries(
      list.map((g) => {
        const out = g.index ? g.toNonIndexed() : g
        if (!out.attributes.uv) out.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(out.attributes.position.count * 2), 2))
        return out
      }),
    )
    skin(geo)
    return [role, geo] as const
  })
}
/** 자리마다 어느 뼈를 얼마나 따라갈지 */
function skin(geo: Geo) {
  const p = geo.attributes.position
  const [index, weight] = [new Uint16Array(p.count * 4), new Float32Array(p.count * 4)]
  for (let i = 0; i < p.count; i++) {
    const [x, y] = [p.getX(i), p.getY(i)]
    const far = Math.abs(x)
    // 소매는 몸판보다 바깥에 있어요
    const arm = y > 0.85 ? step(far, 0.2, 0.36) * (far > radii(y)[0] + 0.012 ? 1 : 0.35 * step(far, 0.24, 0.34)) : 0
    const wrist = 0.55 * step(far, 0.58, 0.76)
    const lower = Math.max(0, step(far, 0.3, 0.54) - wrist)
    const chest = step(y, 0.66, 0.96)
    const hips = 1 - step(y, 0.5, 0.74)
    const leg = 0.62 * step((0.62 - y) / 0.42, 0.15, 0.9)
    const left = step(x, -0.42, 0.42)
    const k = x > 0 ? 5 : 8
    const all: P2[] = [
      [0, chest * (1 - arm)],
      [1, (1 - chest - hips) * (1 - arm)],
      [2, hips * (1 - leg)],
      [3, hips * leg * left],
      [4, hips * leg * (1 - left)],
      [k, arm * (1 - lower - wrist)],
      [k + 1, arm * lower],
      [k + 2, arm * wrist],
    ]
    const top = all.sort((a, b) => b[1] - a[1]).slice(0, 4)
    const sum = top.reduce((n, [, w]) => n + Math.max(0, w), 0) || 1
    top.forEach(([b, w], j) => {
      index[i * 4 + j] = b
      weight[i * 4 + j] = Math.max(0, w) / sum
    })
  }
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(index, 4))
  geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(weight, 4))
}

/** 옷감과 같은 색으로 은은하게 짠 꽃무늬. 밝은 회색이라 어떤 색을 골라도 그 색의 짙은 무늬가 돼요 */
let pattern: THREE.Texture | null = null
export function silk() {
  if (pattern) return pattern
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')!
  g.fillStyle = '#ffffff'
  g.fillRect(0, 0, 128, 128)
  const flower = (x: number, y: number) => {
    g.fillStyle = '#dcdcdc'
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 - Math.PI / 2
      g.beginPath()
      g.arc(x + Math.cos(a) * 11, y + Math.sin(a) * 11, 8.5, 0, 7)
      g.fill()
    }
    g.fillStyle = '#ffffff'
    g.beginPath()
    g.arc(x, y, 5, 0, 7)
    g.fill()
  }
  flower(32, 32)
  flower(96, 96)
  pattern = new THREE.CanvasTexture(c)
  pattern.wrapS = pattern.wrapT = THREE.RepeatWrapping
  pattern.colorSpace = THREE.SRGBColorSpace
  pattern.anisotropy = 4
  return pattern
}

let made: ReturnType<typeof build> | null = null
export function makeRobe(paint: (role: string) => THREE.Material, find: FindBone) {
  made ??= build()
  const list = BONES.map(find)
  const skeleton = new THREE.Skeleton(
    list.map((b) => b.bone),
    list.map((b) => b.inverse),
  )
  const wear = ([role, geo]: readonly [string, Geo]) => {
    const m = new THREE.SkinnedMesh(geo, paint(role))
    m.bind(skeleton, new THREE.Matrix4())
    m.castShadow = m.receiveShadow = true
    m.frustumCulled = false
    return m
  }
  return { upper: made.upper.map(wear), lower: made.lower.map(wear) }
}
