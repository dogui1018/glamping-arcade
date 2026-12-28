import * as THREE from 'three'
import { bindTo, type FindBone } from './robe'

/**
 * 눈꽃 니트. 다른 옷을 빌리지 않고 처음부터 떠요: 머리로 뒤집어쓰는 도톰한 몸통, 통통한 소매,
 * 골이 진 고무단(밑단·소매 끝), 접어 내린 목. 겉면은 V자 코를 한 코씩 그려서, 무늬도 코 단위로 짜여 있어요.
 */
const step = THREE.MathUtils.smoothstep
/** 높이마다 몸통의 반지름 [높이, 옆, 앞뒤]. 고무단 위로 살짝 부풀어요 */
const BODY: [number, number, number][] = [
  [1.262, 0.17, 0.165],
  [1.235, 0.235, 0.205],
  [1.195, 0.29, 0.24],
  [1.13, 0.326, 0.272],
  [1.04, 0.346, 0.3],
  [0.94, 0.36, 0.318],
  [0.84, 0.372, 0.332],
  [0.74, 0.382, 0.345],
  [0.65, 0.386, 0.352],
  [0.59, 0.378, 0.346],
  [0.55, 0.356, 0.326],
]
/** 소매 [어깨에서 간 거리, 반지름]. 소매 끝 단 앞에서 볼록해요 */
const ARM: [number, number][] = [
  [0.13, 0.1],
  [0.2, 0.124],
  [0.3, 0.136],
  [0.42, 0.14],
  [0.54, 0.146],
  [0.63, 0.148],
  [0.685, 0.136],
  [0.71, 0.116],
]
const ARM_Y = 1.11
/** 코의 수: 몸통 한 바퀴와 단, 소매 한 바퀴와 단 */
const [COLS, ROWS] = [60, 24]
const [ARM_COLS, ARM_ROWS] = [24, 20]

const pick = (t: [number, ...number[]][], v: number, k: number) => {
  const down = t[0][0] > t[t.length - 1][0]
  const i = Math.max(
    1,
    t.findIndex((r) => (down ? r[0] <= v : r[0] >= v)),
  )
  const [a, b] = [t[i - 1], t[i]]
  const u = step(THREE.MathUtils.clamp((v - a[0]) / (b[0] - a[0]), 0, 1), -0.35, 1.35)
  const [u0, u1] = [step(0, -0.35, 1.35), step(1, -0.35, 1.35)]
  return a[k] + (b[k] - a[k]) * ((u - u0) / (u1 - u0))
}

/** 줄마다 한 바퀴씩 이은 면. at(각도, 줄)이 자리예요 */
function wrap(rows: number, cols: number, at: (a: number, v: number) => THREE.Vector3, flip = false) {
  const [pos, uv, normal, ix]: number[][] = [[], [], [], []]
  for (let i = 0; i <= rows; i++) {
    const v = i / rows
    for (let j = 0; j <= cols; j++) {
      const a = (j / cols) * Math.PI * 2 - Math.PI
      const p = at(a, v)
      pos.push(p.x, p.y, p.z)
      uv.push(j / cols, v)
      const du = at(a + 0.01, v).sub(at(a - 0.01, v))
      const dv = at(a, Math.min(1, v + 0.01)).sub(at(a, Math.max(0, v - 0.01)))
      const n = du.cross(dv).normalize()
      if (flip) n.negate()
      normal.push(n.x, n.y, n.z)
      if (i < rows && j < cols) {
        const q = i * (cols + 1) + j
        const [b, c, d] = [q + 1, q + cols + 1, q + cols + 2]
        ix.push(...(flip ? [q, c, b, b, c, d] : [q, b, c, b, d, c]))
      }
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3))
  g.setIndex(ix)
  return g
}
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)
const loop = (list: [number, number][]) => new THREE.CatmullRomCurve3(list.map(([r, y]) => V(r, y, 0)))

/** 골이 진 고무단. path는 단면 [바깥으로, 위로] */
function rib(path: [number, number][], ribs: number, depth: number, place: (a: number, out: number, up: number) => THREE.Vector3, flip = false) {
  const c = loop(path)
  return wrap(
    16,
    ribs * 6,
    (a, v) => {
      const p = c.getPoint(v)
      const edge = Math.sin(Math.PI * THREE.MathUtils.clamp(v, 0.02, 0.98)) ** 0.4
      return place(a, p.x + depth * Math.cos(a * ribs) * edge, p.y)
    },
    flip,
  )
}

function build() {
  const [top, low] = [BODY[0][0], BODY[BODY.length - 1][0]]
  const body = wrap(30, 72, (a, v) => {
    const y = low + (top - low) * v
    return V(Math.sin(a) * pick(BODY, y, 1), y, Math.cos(a) * pick(BODY, y, 2))
  })
  const hem = rib(
    [
      [-0.03, 0.455],
      [0.006, 0.452],
      [0.012, 0.475],
      [0.014, 0.515],
      [0.01, 0.555],
      [-0.012, 0.575],
    ],
    40,
    0.0065,
    (a, out, y) => V(Math.sin(a) * (0.35 + out), y, Math.cos(a) * (0.322 + out)),
  )
  // 두 겹으로 접어 내린 목
  const collar = rib(
    [
      [-0.03, 1.21],
      [0.045, 1.196],
      [0.066, 1.222],
      [0.058, 1.27],
      [0.026, 1.296],
      [-0.012, 1.285],
      [-0.03, 1.24],
    ],
    30,
    0.0065,
    (a, out, y) => V(Math.sin(a) * (0.205 + out), y - 0.012 * Math.cos(a), Math.cos(a) * (0.198 + out)),
  )
  const sleeve = (s: 1 | -1) =>
    wrap(
      22,
      30,
      (a, v) => {
        const x = ARM[0][0] + (0.71 - ARM[0][0]) * v
        const r = pick(ARM, x, 1)
        return V(s * x, ARM_Y + Math.cos(a) * r, Math.sin(a) * r * 1.02)
      },
      s < 0,
    )
  const cuff = (s: 1 | -1) =>
    rib(
      [
        [-0.012, 0.69],
        [0.008, 0.702],
        [0.012, 0.735],
        [0.01, 0.785],
        [-0.002, 0.8],
        [-0.035, 0.796],
      ],
      18,
      0.0055,
      (a, out, x) => V(s * x, ARM_Y + Math.cos(a) * (0.111 + out), Math.sin(a) * (0.111 + out)),
      s < 0,
    )
  const trunk = (x: number, y: number) => 0.3 * step(y, 0.98, 1.16) * step(Math.abs(x), 0.2, 0.32)
  const limb = (x: number) => step(Math.abs(x), 0.13, 0.33)
  return {
    body: bindTo([body], trunk),
    arm: bindTo([sleeve(1), sleeve(-1)], limb),
    rib: bindTo([hem, collar], trunk),
    cuff: bindTo([cuff(1), cuff(-1)], limb),
  }
}

/** 9코 × 9단 눈꽃 */
const FLAKE = ['....#....', '.#..#..#.', '..#.#.#..', '...###...', '#########', '...###...', '..#.#.#..', '.#..#..#.', '....#....']
type Yarn = 'a' | 'b' | 'c'
/** 몇 번째 단, 몇 번째 코가 무슨 실인지. mid는 눈꽃 가운데 단 */
function yarn(row: number, col: number, mid: number): Yarn {
  const d = row - mid
  const far = Math.abs(d)
  const at = ((col % 12) + 12) % 12
  if (far <= 4) return at < 9 ? (FLAKE[d + 4][at] === '#' ? 'a' : 'b') : at === 10 && d === 0 ? 'c' : 'b'
  if (far === 5) return 'b'
  if (far === 6) return 'c'
  if (far === 8) return at % 4 < 2 ? 'b' : 'a'
  if (far === 9) return at % 4 < 2 ? 'a' : 'b'
  if (far === 12 && at % 4 === 0) return 'b'
  return 'a'
}
/** V자 코를 하나씩 그린 겉면 */
const drawn = new Map<string, THREE.Texture>()
function stitched(cols: number, rows: number, mid: number, from: number, ink: Record<Yarn, string>) {
  const key = JSON.stringify([cols, rows, mid, ink])
  let t = drawn.get(key)
  if (t) return t
  const [w, h] = [16, 16]
  const c = document.createElement('canvas')
  c.width = cols * w
  c.height = rows * h
  const g = c.getContext('2d')!
  const tone = (hex: string, k: number) => `#${new THREE.Color(hex).multiplyScalar(k).getHexString()}`
  const dark = { a: tone(ink.a, 0.6), b: tone(ink.b, 0.72), c: tone(ink.c, 0.6) }
  for (let r = 0; r < rows; r++)
    for (let k = 0; k < cols; k++) {
      const y = yarn(r, k + from, mid)
      const [x, top] = [k * w, (rows - 1 - r) * h]
      g.fillStyle = dark[y]
      g.fillRect(x, top, w, h)
      g.fillStyle = ink[y]
      for (const s of [-1, 1]) {
        g.save()
        g.translate(x + w / 2 + s * w * 0.245, top + h / 2)
        g.rotate(s * 0.42)
        g.beginPath()
        g.ellipse(0, 0, w * 0.215, h * 0.6, 0, 0, 7)
        g.fill()
        g.restore()
      }
    }
  t = new THREE.CanvasTexture(c)
  t.wrapS = THREE.RepeatWrapping
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  drawn.set(key, t)
  return t
}
const mats = new Map<string, THREE.Material>()
const cloth = (key: string, make: () => THREE.MeshStandardMaterialParameters) => {
  let m = mats.get(key)
  if (!m) mats.set(key, (m = new THREE.MeshStandardMaterial({ roughness: 0.95, side: THREE.DoubleSide, ...make() })))
  return m
}

let made: ReturnType<typeof build> | null = null
export function makeKnit({ a, b, c }: Record<Yarn, string>, find: FindBone) {
  made ??= build()
  const key = [a, b, c].join()
  const plain = cloth(`rib_${a}`, () => ({ color: a }))
  return [
    // 눈꽃 하나가 가슴 한가운데 오게 맞춰요
    made.body(
      find,
      cloth(`body_${key}`, () => ({ map: stitched(COLS, ROWS, 13, 10, { a, b, c }) })),
    ),
    made.arm(
      find,
      cloth(`arm_${key}`, () => ({ map: stitched(ARM_COLS, ARM_ROWS, 11, 4, { a, b, c }) })),
    ),
    made.rib(find, plain),
    made.cuff(find, plain),
  ]
}
