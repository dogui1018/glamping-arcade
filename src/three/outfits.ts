import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { soften } from './face'
import { silk } from './robe'

/**
 * 직접 만든 옷과 소품: 비니, 군밤 모자, 갓, 2027 안경, 눈꽃 니트, 한복 두 벌, 목도리, 통기타, 곰 인형 가방, 털 부츠, 토끼 슬리퍼.
 * 차렷 자세 좌표로 만들어서(앞이 +z) 뼈에 매달아요. 조각은 색깔별로 하나로 합쳐서 여러 명이 입어도 가벼워요.
 */
type V3 = [number, number, number]
type Geo = THREE.BufferGeometry
/** 색깔 역할마다 조각 목록 */
type Shape = Record<string, Geo[]>

const put = (g: Geo, p: V3 = [0, 0, 0], r: V3 = [0, 0, 0], s: V3 = [1, 1, 1]) => {
  const m = new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(...s))
  return (g.index ? g.toNonIndexed() : g).applyMatrix4(m)
}
const ball = (r: number, a = 14, b = 10) => new THREE.SphereGeometry(r, a, b)
const ring = (R: number, t: number, n = 40) => new THREE.TorusGeometry(R, t, 10, n).rotateX(Math.PI / 2)
const box = (x: number, y: number, z: number, r: number) => new RoundedBoxGeometry(x, y, z, 2, r)
const pill = (r: number, l: number) => new THREE.CapsuleGeometry(r, l, 4, 10)
/** 돌려 만든 모양. 아래에서 위로 그려야 겉면이 바깥을 봐요 (거꾸로면 그림자가 얼룩져요) */
const lathe = (pts: [number, number][], n = 40) =>
  new THREE.LatheGeometry(
    (pts[0][1] > pts[pts.length - 1][1] ? [...pts].reverse() : pts).map(([x, y]) => new THREE.Vector2(x, y)),
    n,
  )
const flat = (sh: THREE.Shape, depth: number, bevel: number) =>
  new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 14 }).translate(0, 0, -depth / 2)
const poly = (pts: [number, number][]) => new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)))
const tube = (pts: V3[], r: number, n = 24) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), n, r, 8)
/** 이음매 없이 매끈하게. 한 바퀴 돌아 만나는 점들을 하나로 이어요 */
const smooth = (g: Geo) => {
  g.deleteAttribute('uv')
  g.deleteAttribute('normal')
  const out = mergeVertices(g, 1e-4)
  out.computeVertexNormals()
  return out
}
const both = <T>(fn: (s: 1 | -1) => T[]) => [...fn(1), ...fn(-1)]
const turn = (n: number, fn: (a: number, i: number) => Geo) => Array.from({ length: n }, (_, i) => fn((i / n) * Math.PI * 2, i))
/** 목 앞에서 엇갈리는 하얀 동정과 고름 */
const collar = () => [
  put(
    tube(
      [
        [0.2, 1.24, 0.18],
        [0.1, 1.13, 0.325],
        [-0.06, 0.98, 0.365],
      ],
      0.032,
    ),
  ),
  put(
    tube(
      [
        [-0.2, 1.24, 0.18],
        [-0.13, 1.13, 0.31],
        [-0.03, 1.02, 0.35],
      ],
      0.032,
    ),
  ),
]
const goreum = () => {
  const [x, y] = [-0.075, 0.955]
  const strip = (pts: [number, number][], z: number, rx: number) => put(flat(poly(pts), 0.012, 0.006), [x, y, z], [rx, 0, 0])
  return [
    put(ball(0.045), [x, y, 0.385]),
    strip(
      [
        [0, 0.02],
        [0.17, 0.06],
        [0.17, -0.03],
        [0, -0.03],
      ],
      0.38,
      0,
    ),
    strip(
      [
        [-0.035, 0],
        [0.03, 0],
        [0.055, -0.4],
        [-0.02, -0.4],
      ],
      0.4,
      -0.16,
    ),
    strip(
      [
        [-0.035, 0],
        [0.03, 0],
        [-0.03, -0.32],
        [-0.1, -0.31],
      ],
      0.39,
      -0.14,
    ),
  ]
}

/** 뒤통수까지 감싸는 모자. 앞은 이마 위, 뒤는 목 가까이까지 내려와요 */
type Cap = { front: number; back: number; top: number; x: number; zf: number; zb: number }
const CAP = {
  beanie: { front: 1.85, back: 1.53, top: 2.38, x: 0.565, zf: 0.52, zb: 0.555 },
  trapper: { front: 1.87, back: 1.5, top: 2.36, x: 0.56, zf: 0.51, zb: 0.56 },
} satisfies Record<string, Cap>
/** 모자 밑단의 한 점. a는 앞에서부터 돈 각도 */
const rim = (c: Cap, a: number): V3 => {
  const k = Math.cos(a)
  return [Math.sin(a) * c.x, (c.front + c.back) / 2 + ((c.front - c.back) / 2) * k, k * (k > 0 ? c.zf : c.zb) - 0.01]
}
function cap(c: Cap, rib = 0) {
  const g = new THREE.SphereGeometry(1, 96, 18, 0, Math.PI * 2, 0, Math.PI / 2)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const a = Math.atan2(p.getX(i), p.getZ(i))
    const out = Math.hypot(p.getX(i), p.getZ(i))
    const [x, y, z] = rim(c, a)
    // 둥글지만 옆은 머리를 따라 조금 더 곧게
    const k = Math.pow(out, 0.86) * (1 + rib * Math.cos(a * 24) * Math.min(1, out * 2))
    p.setXYZ(i, x * k, y + (c.top - y) * Math.pow(p.getY(i), 0.94), (z + 0.01) * k - 0.01)
  }
  return put(smooth(g))
}

const shapes = {
  beanie: (): Shape => ({
    main: [cap(CAP.beanie, 0.016)],
    second: turn(40, (a) => {
      const [x, y, z] = rim(CAP.beanie, a)
      return put(pill(0.043, 0.13), [x, y + 0.02, z], [-0.16 * Math.cos(a), 0, 0.02 * Math.sin(a)])
    }),
    tag: [put(box(0.17, 0.09, 0.03, 0.01), [0, 1.89, 0.572], [-0.2, 0, 0])],
  }),
  trapper(): Shape {
    const fur = (n: number, fn: (v: number) => V3, r: number) => Array.from({ length: n }, (_, i) => put(ball(r * (0.92 + ((i * 7) % 5) * 0.04), 10, 8), fn(i / (n - 1))))
    const brow = (y: number, wide: number, r: number, z: number) =>
      fur(
        11,
        (v) => {
          const a = (v * 2 - 1) * wide
          return [Math.sin(a) * 0.5, y, Math.cos(a) * z + 0.03]
        },
        r,
      )
    return {
      main: [cap(CAP.trapper), ...both((s) => [put(box(0.11, 0.66, 0.4, 0.05), [s * 0.535, 1.62, -0.04], [0, 0, s * 0.03])])],
      second: [
        ...brow(1.93, 0.72, 0.1, 0.5),
        // 뒤통수를 따라 두른 털
        ...fur(
          13,
          (v) => {
            const [x, y, z] = rim(CAP.trapper, Math.PI * 0.62 + v * Math.PI * 0.76)
            return [x, y + 0.01, z]
          },
          0.062,
        ),
        ...brow(2.05, 0.62, 0.09, 0.45),
        ...both((s) => [
          // 귀덮개 가장자리와 안쪽 털
          ...fur(15, (v) => [s * 0.56, 1.56 + Math.sin(v * 3.6 + 2.88) * 0.24 + (Math.sin(v * 3.6 + 2.88) > -0.2 ? 0.14 : 0), -0.04 + Math.cos(v * 3.6 + 2.88) * 0.185], 0.066),
          put(ball(0.045, 10, 8), [s * 0.47, 0.99, 0.2]),
        ]),
      ],
      string: both((s) => [
        put(
          tube(
            [
              [s * 0.54, 1.32, 0.02],
              [s * 0.51, 1.14, 0.12],
              [s * 0.47, 1.0, 0.2],
            ],
            0.016,
            12,
          ),
        ),
      ]),
    }
  },
  gat(): Shape {
    const beads = both((s) =>
      Array.from({ length: 15 }, (_, i) => {
        const v = i / 14
        return { i, at: [s * (0.57 - v * v * 0.36), 2.0 - v * 1.02, 0.1 + Math.sin(v * 2.2) * 0.33 + v * 0.07] as V3 }
      }),
    )
    const big = (n: number) => beads.filter((b) => b.i % 4 === 0 && (b.i / 4) % 4 === n).map((b) => put(ball(0.034, 10, 8), b.at))
    return {
      main: [
        put(
          lathe([
            [0, 0.5],
            [0.3, 0.49],
            [0.33, 0.46],
            [0.4, 0.02],
            [0.44, 0],
          ]),
          [0, 2.05, -0.04],
        ),
        put(
          lathe(
            [
              [0.38, 0.02],
              [0.8, -0.025],
              [0.82, -0.012],
              [0.8, 0],
              [0.38, 0.045],
            ],
            56,
          ),
          [0, 2.035, -0.04],
        ),
      ],
      rim: [put(ring(0.815, 0.013, 56), [0, 2.023, -0.04]), put(ring(0.408, 0.03), [0, 2.1, -0.04])],
      second: beads.filter((b) => b.i % 4).map((b) => put(ball(0.024, 8, 6), b.at)),
      red: big(0),
      gold: big(1),
      mint: big(2),
      navy: big(3),
    }
  },
  year(): Shape {
    const [y, t] = [1.6, 0.036]
    const line = (pts: V3[], n: number) => put(tube(pts, t, n))
    // 숫자 0 안으로 한쪽 눈이, 2와 7 사이로 다른 쪽 눈이 보여요
    const ends: V3[] = [
      [-0.37, y - 0.13, 0.49],
      [0.29, y - 0.13, 0.49],
      [0.34, y + 0.14, 0.49],
      [0.41, y - 0.14, 0.46],
      [0.52, y + 0.14, 0.41],
      [-0.53, y - 0.13, 0.41],
      [0.08, y - 0.13, 0.51],
      [0.08, y + 0.09, 0.51],
      [-0.52, y + 0.09, 0.41],
    ]
    return {
      main: [
        line(
          [
            [-0.52, y + 0.09, 0.41],
            [-0.46, y + 0.15, 0.45],
            [-0.39, y + 0.1, 0.48],
            [-0.42, y, 0.465],
            [-0.53, y - 0.13, 0.41],
          ],
          24,
        ),
        line(
          [
            [-0.53, y - 0.13, 0.41],
            [-0.37, y - 0.13, 0.49],
          ],
          4,
        ),
        put(new THREE.TorusGeometry(0.13, t, 10, 32), [-0.17, y, 0.515], [0, -0.1, 0], [0.95, 1.14, 1]),
        line(
          [
            [0.08, y + 0.09, 0.51],
            [0.16, y + 0.155, 0.51],
            [0.25, y + 0.1, 0.505],
            [0.2, y, 0.51],
            [0.08, y - 0.13, 0.51],
          ],
          24,
        ),
        line(
          [
            [0.08, y - 0.13, 0.51],
            [0.29, y - 0.13, 0.49],
          ],
          4,
        ),
        line(
          [
            [0.34, y + 0.14, 0.49],
            [0.52, y + 0.14, 0.41],
          ],
          4,
        ),
        line(
          [
            [0.52, y + 0.14, 0.41],
            [0.45, y - 0.02, 0.445],
            [0.41, y - 0.14, 0.46],
          ],
          10,
        ),
        ...ends.map((p) => put(ball(t, 10, 8), p)),
        ...both((s) => [
          put(
            tube(
              [
                [s * 0.5, y + 0.05, 0.42],
                [s * 0.54, y + 0.03, 0.02],
              ],
              0.016,
              6,
            ),
          ),
        ]),
      ],
    }
  },
  scarf(): Shape {
    const loop = (R: number, t: number) => new THREE.TorusGeometry(R, t, 12, 44).rotateX(Math.PI / 2)
    return {
      main: [
        put(loop(0.31, 0.105), [0, 1.2, 0.01], [0.08, 0, 0], [1, 1.05, 1.03]),
        put(loop(0.29, 0.09), [0, 1.27, 0], [-0.06, 0.4, 0.06]),
        put(ball(0.115), [0.13, 1.14, 0.35], [0, 0, 0], [1, 0.95, 0.8]),
        put(box(0.2, 0.46, 0.075, 0.03), [0.16, 0.89, 0.4], [-0.05, 0, 0.1]),
      ],
      fringe: Array.from({ length: 7 }, (_, i) => put(pill(0.013, 0.06), [0.183 + (i - 3) * 0.027, 0.64, 0.41], [0, 0, 0.1])),
    }
  },
  guitar(): Shape {
    const s = new THREE.Shape()
    s.moveTo(0, 0.3)
    s.bezierCurveTo(0.22, 0.32, 0.25, 0.13, 0.17, 0.04)
    s.bezierCurveTo(0.42, -0.08, 0.33, -0.42, 0, -0.42)
    s.bezierCurveTo(-0.33, -0.42, -0.42, -0.08, -0.17, 0.04)
    s.bezierCurveTo(-0.25, 0.13, -0.22, 0.32, 0, 0.3)
    // 등에 비스듬히 메요
    const lean = new THREE.Matrix4().makeRotationZ(-0.62).setPosition(0.02, 0.74, -0.47)
    const on = (g: Geo) => g.applyMatrix4(lean)
    return {
      side: [on(put(flat(s, 0.12, 0.02)))],
      main: [on(put(flat(s, 0.02, 0.005), [0, 0, -0.085], [0, 0, 0], [0.95, 0.95, 1]))],
      dark: [
        on(put(new THREE.CylinderGeometry(0.09, 0.09, 0.01, 24).rotateX(Math.PI / 2), [0, 0, -0.1])),
        on(put(box(0.085, 0.72, 0.05, 0.015), [0, 0.5, -0.09])),
        on(put(box(0.15, 0.2, 0.05, 0.02), [0, 0.93, -0.08])),
        on(put(box(0.2, 0.04, 0.03, 0.01), [0, -0.22, -0.1])),
        put(
          tube(
            [
              // 기타 몸통 끝에서 시작해 가슴을 지나 어깨를 넘어 기타 목에 묶여요
              [-0.215, 0.4, -0.46],
              [-0.33, 0.52, -0.39],
              [-0.385, 0.68, -0.08],
              [-0.3, 0.8, 0.265],
              [-0.04, 0.98, 0.345],
              [0.17, 1.16, 0.25],
              [0.255, 1.275, 0.02],
              [0.29, 1.27, -0.28],
              [0.255, 1.12, -0.44],
              [0.215, 1.0, -0.5],
            ],
            0.028,
            64,
          ),
        ),
      ],
      light: [
        put(ball(0.036, 10, 8), [-0.215, 0.4, -0.47]),
        put(ball(0.036, 10, 8), [0.215, 1.0, -0.51]),
        ...[-1, 0, 1].map((i) => on(put(new THREE.CylinderGeometry(0.004, 0.004, 1.1, 5), [i * 0.022, 0.32, -0.122]))),
        ...both((z) => [0, 1, 2].map((i) => on(put(ball(0.022, 8, 6), [z * 0.095, 0.87 + i * 0.06, -0.08])))),
      ],
    }
  },
  bear(): Shape {
    return {
      main: [
        put(ball(0.2, 20, 14), [0, 0.72, -0.43], [0, 0, 0], [1, 1.05, 0.85]),
        put(ball(0.21, 20, 14), [0, 1.02, -0.45]),
        ...both((s) => [
          put(ball(0.075), [s * 0.155, 1.19, -0.44]),
          put(pill(0.065, 0.13), [s * 0.23, 0.8, -0.43], [0, 0, s * 0.7]),
          put(pill(0.075, 0.1), [s * 0.13, 0.54, -0.5], [0.9, 0, s * 0.2]),
        ]),
      ],
      belly: [
        put(ball(0.13), [0, 0.71, -0.53], [0, 0, 0], [1, 1, 0.65]),
        put(ball(0.09), [0, 0.97, -0.62], [0, 0, 0], [1.15, 0.85, 0.8]),
        ...both((s) => [put(ball(0.045), [s * 0.155, 1.19, -0.485])]),
      ],
      ink: [put(ball(0.03), [0, 1.0, -0.695], [0, 0, 0], [1.3, 0.9, 0.8]), ...both((s) => [put(ball(0.024), [s * 0.08, 1.07, -0.635])])],
      red: both((s) => [
        put(
          flat(
            poly(
              s > 0
                ? [
                    [0, -0.02],
                    [0.1, -0.055],
                    [0.1, 0.055],
                    [0, 0.02],
                  ]
                : [
                    [0, 0.02],
                    [-0.1, 0.055],
                    [-0.1, -0.055],
                    [0, -0.02],
                  ],
            ),
            0.02,
            0.012,
          ),
          [0, 0.865, -0.625],
        ),
      ]),
      strap: both((s) => [
        put(
          tube(
            [
              [s * 0.2, 0.62, -0.16],
              [s * 0.35, 0.66, 0.08],
              [s * 0.28, 0.86, 0.33],
              [s * 0.24, 1.08, 0.29],
              [s * 0.23, 1.24, 0.04],
              [s * 0.19, 1.06, -0.1],
            ],
            0.034,
          ),
        ),
      ]),
    }
  },
  hanbok: (): Shape => ({ white: collar(), second: goreum() }),
  ugg: (s: 1 | -1): Shape => ({
    main: [put(ball(0.5, 20, 14), [s * 0.17, 0.1, 0.06], [0, 0, 0], [0.33, 0.26, 0.5]), put(new THREE.CylinderGeometry(0.168, 0.16, 0.24, 20), [s * 0.17, 0.19, 0])],
    fur: turn(12, (a) => put(ball(0.052, 8, 6), [s * 0.17 + Math.sin(a) * 0.145, 0.315, Math.cos(a) * 0.145])),
    sole: [put(ball(0.5, 24, 8), [s * 0.17, 0.028, 0.06], [0, 0, 0], [0.32, 0.056, 0.51])],
  }),
  slipper: (s: 1 | -1): Shape => ({
    main: [
      put(ball(0.5, 20, 14), [s * 0.17, 0.11, 0.08], [0, 0, 0], [0.35, 0.29, 0.56]),
      put(new THREE.CylinderGeometry(0.135, 0.15, 0.16, 20), [s * 0.17, 0.17, 0]),
      ...both((e) => [put(pill(0.04, 0.12), [s * 0.17 + e * 0.065, 0.29, 0.16], [-0.35, 0, -e * 0.2], [1, 1, 0.7])]),
    ],
    sole: [put(ball(0.5, 24, 8), [s * 0.17, 0.028, 0.08], [0, 0, 0], [0.34, 0.056, 0.56]), put(ball(0.018, 8, 6), [s * 0.17, 0.13, 0.36])],
    ink: both((e) => [put(ball(0.017, 8, 6), [s * 0.17 + e * 0.055, 0.165, 0.335])]),
  }),
}
export type Gear = keyof typeof shapes

/** 밝기 (0 검정 ~ 1 하양) */
const bright = (hex: string) => {
  const c = new THREE.Color(hex)
  const s = c.getHSL({ h: 0, s: 0, l: 0 }, THREE.SRGBColorSpace)
  return s.l
}
const mix = (hex: string, to: string, v: number) => `#${new THREE.Color(hex).lerp(new THREE.Color(to), v).getHexString()}`
const darker = (hex: string, v = 0.4) => mix(hex, '#000000', v)
const lighter = (hex: string, v = 0.25) => mix(hex, '#ffffff', v)

/** 역할마다 무슨 색인지. a는 고른 색, b는 고른 포인트 색 (빈 글자면 원래 색) */
const COLORS: Record<Gear, (a: string, b: string) => Record<string, string>> = {
  beanie: (a, b) => ({ main: a || '#e7793f', second: b || (a ? lighter(a) : '#f3935c'), tag: '#fff4e2' }),
  trapper: (a, b) => ({ main: a || '#7b4a30', second: b || '#f3e3c8', string: darker(a || '#7b4a30') }),
  gat: (a, b) => ({
    main: a || '#1c1a22',
    rim: a ? darker(a) : '#3a2f45',
    second: b || '#caa15a',
    red: b || '#d9403c',
    gold: b || '#f3c04e',
    mint: b || '#6accb4',
    navy: b || '#3b56a0',
  }),
  year: (a) => ({ main: a || '#f7cb3c' }),
  scarf: (a) => ({ main: a || '#d9403c', fringe: a ? lighter(a, 0.55) : '#fff4e6' }),
  guitar: (a) => ({ main: a || '#d08a45', side: a ? darker(a, 0.5) : '#7a4426', dark: '#3f2519', light: '#f6ead2' }),
  bear: (a) => ({
    main: a || '#a9744a',
    belly: a ? lighter(a, 0.6) : '#e8c79a',
    ink: '#33231c',
    red: a && bright(a) < 0.62 && new THREE.Color(a).r > 0.6 ? '#fff4e6' : '#d9403c',
    strap: '#5a3a28',
  }),
  hanbok: (_, b) => ({ white: '#ffffff', second: darker(b || '#d63f5a', 0.18) }),
  ugg: (a) => ({ main: a || '#c89560', fur: '#fff0dc', sole: darker(a || '#c89560', 0.45) }),
  slipper: (a) => ({ main: a || '#fbdfe8', sole: a ? darker(a, 0.3) : '#f59cbd', ink: bright(a || '#ffffff') < 0.35 ? '#fff4e6' : '#3a2a30' }),
}
/** 반짝이는 정도. 적지 않은 건 천이에요 */
const GLOSS: Partial<Record<Gear, number>> = { gat: 0.5, year: 0.3, guitar: 0.4 }

const mats = new Map<string, THREE.MeshStandardMaterial>()
const mat = (color: string, roughness: number, map: THREE.Texture | null = null) => {
  const key = `${color}_${roughness}_${map ? 1 : 0}`
  let m = mats.get(key)
  if (!m) mats.set(key, (m = new THREE.MeshStandardMaterial({ color, roughness, map, side: THREE.DoubleSide })))
  return m
}
const built = new Map<string, [string, Geo][]>()
export function makeGear(kind: Gear, a = '', b = '', side: 1 | -1 = 1) {
  const key = `${kind}${side}`
  let parts = built.get(key)
  if (!parts) {
    parts = Object.entries(shapes[kind](side)).map(([role, list]) => {
      for (const g of list) for (const n of Object.keys(g.attributes)) if (n !== 'position' && n !== 'normal') g.deleteAttribute(n)
      return [role, mergeGeometries(list)]
    })
    built.set(key, parts)
  }
  const colors = COLORS[kind](a, b)
  const g = new THREE.Group()
  for (const [role, geo] of parts) {
    const m = new THREE.Mesh(geo, mat(colors[role], GLOSS[kind] ?? 0.92))
    m.castShadow = m.receiveShadow = true
    g.add(m)
  }
  return g
}

/** 두루마기의 부분마다 색. 깃과 고름을 따로 고르지 않으면 옷감보다 짙은 색이에요 */
export function robePaint(a: string, b: string) {
  const main = a || DEFAULT_TOP.durumagi[0]
  const second = b || (bright(main) > 0.85 ? '#46578c' : darker(main, 0.5))
  const colors: Record<string, string> = { main, second, white: '#ffffff', line: darker(main, 0.32), under: darker(main, 0.45) }
  return (role: string) => mat(colors[role], role === 'main' ? 0.7 : 0.85, role === 'main' ? silk() : null)
}

/** 한복 치마. 허리와 두 다리뼈를 함께 따라가서 걷거나 앉아도 다리가 뚫고 나오지 않아요 */
const SKIRTS: Record<
  'hanbok',
  { line: [number, number][]; pleats: number; /** 앉을 때 속이 들여다보이지 않게 막는 속치마 [반지름, 높이] */ under: [number, number]; band?: number; hem?: [number, number] }
> = {
  hanbok: {
    line: [
      [0.31, 0.85],
      [0.365, 0.8],
      [0.4, 0.71],
      [0.44, 0.6],
      [0.49, 0.45],
      [0.53, 0.3],
      [0.555, 0.18],
      [0.56, 0.12],
    ],
    pleats: 22,
    under: [0.53, 0.2],
    band: 0.8,
    hem: [0.558, 0.15],
  },
}
const SKIRT_BONES = ['hips', 'upperlegl', 'upperlegr'] as const
const skirts = new Map<string, Geo>()
export function makeSkirt(kind: 'hanbok', color: string, find: (bone: string) => { bone: THREE.Bone; inverse: THREE.Matrix4 }) {
  const { line, pleats, under, band, hem } = SKIRTS[kind]
  const mesh = (key: string, build: () => Geo, hex: string) => {
    let geo = skirts.get(key)
    if (!geo) {
      geo = build()
      const p = geo.attributes.position
      const [index, weight] = [new Uint16Array(p.count * 4), new Float32Array(p.count * 4)]
      const top = line[0][1]
      for (let i = 0; i < p.count; i++) {
        // 아래로 갈수록 다리를 따라가고, 가운데는 두 다리의 중간으로
        const leg = 0.62 * THREE.MathUtils.smoothstep((top - p.getY(i)) / (top - 0.2), 0.2, 0.9)
        const left = THREE.MathUtils.smoothstep(p.getX(i), -0.42, 0.42)
        index.set([0, 1, 2, 0], i * 4)
        weight.set([1 - leg, leg * left, leg * (1 - left), 0], i * 4)
      }
      geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(index, 4))
      geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(weight, 4))
      skirts.set(key, geo)
    }
    const m = new THREE.SkinnedMesh(geo, mat(hex, 0.8))
    const list = SKIRT_BONES.map(find)
    m.bind(
      new THREE.Skeleton(
        list.map((b) => b.bone),
        list.map((b) => b.inverse),
      ),
      new THREE.Matrix4(),
    )
    m.castShadow = m.receiveShadow = true
    m.frustumCulled = false
    return m
  }
  const out = [
    mesh(
      kind,
      () => {
        const g = lathe(line, pleats ? 110 : 44)
        const p = g.attributes.position
        for (let i = 0; pleats && i < p.count; i++) {
          const k = 1 + 0.028 * Math.cos(Math.atan2(p.getX(i), p.getZ(i)) * pleats)
          p.setXYZ(i, p.getX(i) * k, p.getY(i), p.getZ(i) * k)
        }
        return smooth(g)
      },
      color,
    ),
  ]
  out.push(
    mesh(
      `${kind}_under`,
      () =>
        lathe(
          Array.from({ length: 7 }, (_, i) => [(under[0] * i) / 6, under[1]] as [number, number]),
          40,
        ),
      '#f6ece6',
    ),
  )
  if (band) out.push(mesh(`${kind}_band`, () => put(ring(0.366, 0.026), [0, band, 0]), '#ffffff'))
  if (hem) out.push(mesh(`${kind}_hem`, () => put(ring(hem[0], 0.018, 64), [0, hem[1], 0]), '#f3c04e'))
  return out
}

/** 앉으면 치마가 다리를 덮고 바닥에 둥글게 퍼져요. 바닥에서 허리까지의 모양이고, 앉은 자리에 놓아요 */
export function makeSpread(kind: 'hanbok' | 'durumagi', color: string) {
  const key = `${kind}_spread`
  let geo = skirts.get(key)
  const big = kind === 'hanbok' ? 1 : 0.86
  if (!geo) {
    const g = lathe(
      (
        [
          [0.27, 0.5],
          [0.36, 0.47],
          [0.43, 0.41],
          [0.53, 0.31],
          [0.64, 0.19],
          [0.73, 0.09],
          [0.78, 0.03],
          [0.79, 0.005],
        ] as [number, number][]
      ).map(([r, y]) => [r > 0.4 ? r * big : r, y]),
      110,
    )
    if (kind === 'durumagi') g.rotateY(Math.PI) // 이음매는 등 쪽으로
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
      const a = Math.atan2(p.getX(i), p.getZ(i))
      const low = 1 - p.getY(i) / 0.5
      // 앞쪽은 뻗은 다리를 덮게 조금 더 길고, 끝자락은 물결쳐요
      const k = 1 + low * (0.035 * Math.cos(a * (kind === 'hanbok' ? 18 : 7)) + 0.16 * Math.max(0, Math.cos(a)))
      // 앉으면 몸이 살짝 뒤로 기울어서 허리도 뒤로
      p.setXYZ(i, p.getX(i) * k, p.getY(i), p.getZ(i) * k - 0.13 * (1 - low))
    }
    if (kind === 'hanbok') geo = smooth(g)
    else {
      const uv = g.attributes.uv
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 16, uv.getY(i) * 4)
      g.computeVertexNormals()
      geo = g
    }
    skirts.set(key, geo)
  }
  const m = new THREE.Mesh(geo, kind === 'hanbok' ? mat(color, 0.8) : mat(color, 0.7, silk()))
  m.castShadow = m.receiveShadow = true
  m.visible = false
  return m
}

/** 천에 무늬를 그려요. 차렷 자세의 자리를 기준으로 그려서 움직여도 무늬가 옷에 붙어 있어요 */
type Weave = 'snow' | 'jeogori'
type Cloth = {
  weave: Weave
  part: 'body' | 'arm'
  a: string
  b: string
  c: string
  cells: readonly (readonly [number, number])[]
  hip?: { cell: readonly [number, number]; hex: string }
}
export const DEFAULT_TOP = { knit: ['#b8323a', '#fff6e8', '#2f6b4f'], hanbok: ['#fff3d6', '#d63f5a', ''], durumagi: ['#4a68a8', '', ''] } as const
/** 바탕과 무늬가 비슷한 밝기면 무늬가 안 보여요. 무늬 색을 따로 고르지 않았을 때만 잘 보이는 색으로 바꿔요 */
export function knitColors(a: string, b: string) {
  const [da, db, dc] = DEFAULT_TOP.knit
  const base = a || da
  const band = b || (bright(base) > 0.72 ? da : db)
  return { a: base, b: band, c: a || b ? darker(base, 0.45) : dc }
}
const woven = new Map<string, THREE.Material>()
export function weave(src: THREE.Material, o: Cloth) {
  const key = `${src.uuid}_${JSON.stringify(o)}`
  let m = woven.get(key)
  if (m) return m
  m = src.clone()
  const arm = o.part === 'arm'
  const q = arm ? 'vec2(atan(vRest.y - 1.11, vRest.z) * .13, abs(vRest.x))' : 'vec2(atan(vRest.x, vRest.z) * .34, vRest.y)'
  const y0 = arm ? '.52' : '.93'
  const draw = {
    jeogori: arm ? 'vec3 k = q.y > .63 ? B : A;' : 'vec3 k = A;',
    snow: `vec3 k = A; float d = abs(q.y - ${y0}); float w = fract(q.x / .135) - .5;
      if (d < .15) k = d > .125 ? C : B;
      if (d < .1) { float s = (q.y - ${y0}) / .135; if (abs(w) + abs(s) < .42 && (abs(abs(w) - abs(s)) < .07 || min(abs(w), abs(s)) < .05)) k = A; }
      float z = abs(fract(q.x / .07) - .5) * .05;
      if (abs(q.y - ${y0} - .2 + z) < .014 || abs(q.y - ${y0} + .2 - z) < .014) k = B;`,
  }[o.weave]
  const cells = o.cells.map(([x, y]) => `(cell.x == ${x}. && cell.y == ${y}.)`).join(' || ')
  const hip = o.hip?.hex
    ? `else if (cell.x == ${o.hip.cell[0]}. && cell.y == ${o.hip.cell[1]}.) { float g = fract(at.y); diffuseColor.rgb = mix(mix(H, vec3(1.), .1), H * .5, g); }`
    : ''
  m.onBeforeCompile = (sh) => {
    for (const [n, hex] of [
      ['A', o.a],
      ['B', o.b],
      ['C', o.c],
      ['H', o.hip?.hex ?? ''],
    ])
      sh.uniforms[n] = { value: new THREE.Color(hex || '#ffffff') }
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vRest;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRest = position;')
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vRest; uniform vec3 A, B, C, H;').replace(
      '#include <map_fragment>',
      `#include <map_fragment>
        vec2 at = vMapUv * vec2(8., 4.); vec2 cell = floor(at);
        if (${cells}) { vec2 q = ${q}; ${draw} diffuseColor.rgb = k * ${arm ? '1.' : 'mix(.78, 1., smoothstep(.45, .95, vRest.y))'}; } ${hip}`,
    )
  }
  const cloth = m.onBeforeCompile
  m.onBeforeCompile = (sh, r) => {
    cloth(sh, r)
    sh.fragmentShader = soften(sh.fragmentShader)
  }
  // 색만 다르면 셰이더는 같은 걸 써요
  m.customProgramCacheKey = () => `weave_${o.weave}_${o.part}_${cells}_${hip ? 1 : 0}`
  woven.set(key, m)
  return m
}
