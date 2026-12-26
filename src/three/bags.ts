import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

/** 직접 만든 등 가방. 캐릭터가 차렷 자세로 서 있을 때의 좌표(등은 -z)로 만들어요. */
const mats = new Map<string, THREE.MeshStandardMaterial>()
const mat = (color: string) => {
  let m = mats.get(color)
  if (!m) mats.set(color, (m = new THREE.MeshStandardMaterial({ color, roughness: 0.75 })))
  return m
}
const at = (g: THREE.BufferGeometry, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => {
  const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz))
  return (g.index ? g.toNonIndexed() : g).applyMatrix4(m)
}
const ball = (r: number) => new THREE.SphereGeometry(r, 16, 12)
/** 웃는 눈: 위로 볼록한 반원 */
const smile = (r: number, tube: number) => new THREE.TorusGeometry(r, tube, 6, 14, Math.PI)

const shapes: Record<'cat' | 'sheep', () => [string, THREE.BufferGeometry[]][]> = {
  cat: () => [
    [
      'main',
      [
        at(new RoundedBoxGeometry(0.6, 0.58, 0.28, 4, 0.12), 0, 0.86, -0.38),
        at(new THREE.ConeGeometry(0.13, 0.22, 4), -0.19, 1.2, -0.38, 0, Math.PI / 4, 0.18),
        at(new THREE.ConeGeometry(0.13, 0.22, 4), 0.19, 1.2, -0.38, 0, Math.PI / 4, -0.18),
        at(new THREE.TorusGeometry(0.13, 0.04, 8, 16, Math.PI * 1.25), 0.36, 0.7, -0.36, 0, 0, -1.9),
      ],
    ],
    [
      '#ffb3c1',
      [
        at(new THREE.ConeGeometry(0.065, 0.12, 4), -0.19, 1.18, -0.455, 0.12, Math.PI / 4, 0.18),
        at(new THREE.ConeGeometry(0.065, 0.12, 4), 0.19, 1.18, -0.455, 0.12, Math.PI / 4, -0.18),
      ],
    ],
    ['#fff4e2', [at(ball(0.115), -0.075, 0.8, -0.5, 0, 0, 0, 1, 0.8, 0.45), at(ball(0.115), 0.075, 0.8, -0.5, 0, 0, 0, 1, 0.8, 0.45)]],
    [
      '#3a2a30',
      [
        at(smile(0.055, 0.014), -0.165, 0.94, -0.525),
        at(smile(0.055, 0.014), 0.165, 0.94, -0.525),
        ...[-1, 1].flatMap((s) => [0.04, -0.04].map((d) => at(new THREE.CapsuleGeometry(0.007, 0.13, 3, 6), s * 0.24, 0.81 + d, -0.53, 0, 0, Math.PI / 2 - s * d * 4))),
      ],
    ],
    ['#f07f8f', [at(ball(0.03), 0, 0.862, -0.56, 0, 0, 0, 1.3, 0.9, 0.8)]],
  ],
  sheep: () => {
    const wool: THREE.BufferGeometry[] = [at(ball(0.29), 0, 0.87, -0.36, 0, 0, 0, 1, 1, 0.62)]
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2
      wool.push(at(ball(0.115), Math.cos(a) * 0.25, 0.87 + Math.sin(a) * 0.25, -0.38))
    }
    for (const x of [-0.12, 0, 0.12]) wool.push(at(ball(0.09), x, 1.04 - Math.abs(x) * 0.35, -0.52))
    return [
      ['main', wool],
      [
        '#ffe9d2',
        [
          at(ball(0.17), 0, 0.85, -0.5, 0, 0, 0, 1, 1.05, 0.55),
          at(ball(0.07), -0.22, 0.9, -0.5, 0, 0, 0.5, 1.4, 0.7, 0.5),
          at(ball(0.07), 0.22, 0.9, -0.5, 0, 0, -0.5, 1.4, 0.7, 0.5),
        ],
      ],
      [
        '#f3c04e',
        [
          at(new THREE.TorusGeometry(0.1, 0.038, 8, 18, Math.PI * 1.6), -0.25, 1.05, -0.48, 0, 0.3, 0.4),
          at(new THREE.TorusGeometry(0.1, 0.038, 8, 18, Math.PI * 1.6), 0.25, 1.05, -0.48, 0, Math.PI - 0.3, 0.4),
        ],
      ],
      ['#3a2a30', [at(smile(0.032, 0.011), -0.07, 0.88, -0.592), at(smile(0.032, 0.011), 0.07, 0.88, -0.592), at(ball(0.02), 0, 0.82, -0.6, 0, 0, 0, 1.4, 0.8, 0.6)]],
      ['#f59a9a', [at(ball(0.028), -0.115, 0.82, -0.575, 0, 0, 0, 1, 0.7, 0.5), at(ball(0.028), 0.115, 0.82, -0.575, 0, 0, 0, 1, 0.7, 0.5)]],
    ]
  },
}
const DEFAULT = { cat: '#f0a04b', sheep: '#d9403c' }
const built = new Map<string, [string, THREE.BufferGeometry][]>()

export function makeBag(kind: 'cat' | 'sheep', color: string) {
  let parts = built.get(kind)
  if (!parts) {
    parts = shapes[kind]().map(([c, list]) => [c, mergeGeometries(list)])
    built.set(kind, parts)
  }
  const g = new THREE.Group()
  for (const [c, geo] of parts) {
    const m = new THREE.Mesh(geo, mat(c === 'main' ? color || DEFAULT[kind] : c))
    m.castShadow = m.receiveShadow = true
    g.add(m)
  }
  return g
}
