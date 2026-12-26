import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

/** 퀘스트와 도감 보상: 물고기 모자, 왕관, 붉은 양 모자, 카메라 목걸이. 차렷 자세로 서 있을 때의 좌표로 만들어요 (앞이 +z) */
const std = (color: string, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, ...o })
type V3 = [number, number, number]
const add = (g: THREE.Object3D, geo: THREE.BufferGeometry, m: THREE.Material, p: V3 = [0, 0, 0], r: V3 = [0, 0, 0], s: V3 = [1, 1, 1]) => {
  const o = new THREE.Mesh(geo, m)
  o.position.set(...p)
  o.rotation.set(...r)
  o.scale.set(...s)
  o.castShadow = true
  g.add(o)
  return o
}
const ball = (r: number) => new THREE.SphereGeometry(r, 16, 12)

export function makeCrown(color: string) {
  const g = new THREE.Group()
  const gold = std(color || '#ffcf45', { metalness: 0.45, roughness: 0.3, side: THREE.DoubleSide, emissive: color || '#a86a00', emissiveIntensity: 0.18 })
  const n = 7
  // 위가 뾰족한 띠
  const seg = n * 16
  const pos: number[] = []
  const ix: number[] = []
  for (let i = 0; i <= seg; i++) {
    const a = (i / seg) * Math.PI * 2
    const v = Math.abs(((((i / 16) % 1) + 1) % 1) - 0.5) * 2 // 0 골짜기, 1 꼭대기
    const top = 0.17 + v * 0.2
    pos.push(Math.sin(a) * 0.36, 0, Math.cos(a) * 0.36, Math.sin(a) * (0.37 + v * 0.05), top, Math.cos(a) * (0.37 + v * 0.05))
    if (i < seg) ix.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3)
  }
  const band = new THREE.BufferGeometry()
  band.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  band.setIndex(ix)
  band.computeVertexNormals()
  const c = new THREE.Group()
  add(c, band, gold)
  add(c, new THREE.TorusGeometry(0.365, 0.035, 10, 40), gold, [0, 0.02, 0], [Math.PI / 2, 0, 0])
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2
    add(c, ball(0.045), gold, [Math.sin(a) * 0.42, 0.39, Math.cos(a) * 0.42])
    add(c, ball(0.045), std(['#e8483f', '#4d96ff', '#42b883'][i % 3], { roughness: 0.2 }), [Math.sin(a) * 0.378, 0.12, Math.cos(a) * 0.378], [0, a, 0], [1, 1.15, 0.6])
  }
  c.position.set(0, 2.07, -0.02)
  c.rotation.set(-0.06, 0, -0.1)
  g.add(c)
  return g
}

export function makeRamHat(color: string) {
  const g = new THREE.Group()
  const wool = std(color || '#cf3436', { roughness: 0.95 })
  add(g, new THREE.SphereGeometry(0.53, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.5), wool, [0, 1.78, -0.03], [-0.12, 0, 0], [1, 1, 1.02])
  // 털뭉치
  for (const [n, y, r, s] of [
    [13, 1.8, 0.5, 0.135],
    [11, 1.97, 0.45, 0.13],
    [8, 2.13, 0.33, 0.13],
    [5, 2.25, 0.17, 0.125],
  ])
    for (let i = 0; i < n; i++) {
      const a = ((i + (n % 2) / 2) / n) * Math.PI * 2
      add(g, ball(s), wool, [Math.sin(a) * r, y - Math.cos(a) * 0.05, Math.cos(a) * r - 0.03])
    }
  const horn = std('#f3c04e', { roughness: 0.5 })
  for (const s of [-1, 1]) {
    // 돌돌 말린 뿔
    const pts = Array.from({ length: 20 }, (_, i) => {
      const v = i / 19
      const a = v * 5
      const r = 0.2 * (1 - v * 0.55)
      return new THREE.Vector3(s * (0.55 + v * 0.13), 1.98 + Math.cos(a) * r, -0.05 - Math.sin(a) * r)
    })
    const curve = new THREE.CatmullRomCurve3(pts)
    for (let i = 0; i < 22; i++) {
      const v = i / 21
      const p = curve.getPoint(v)
      add(g, ball(0.085 * (1 - v * 0.55)), horn, [p.x, p.y, p.z])
    }
    add(g, ball(0.1), std('#ffe6cd'), [s * 0.6, 1.76, 0.08], [0, 0, -s * 0.5], [1.5, 0.65, 0.6])
    // 웃는 눈
    add(g, new THREE.TorusGeometry(0.05, 0.014, 6, 14, Math.PI), std('#43303a'), [s * 0.12, 2.0, 0.555], [-0.35, 0, 0])
  }
  add(g, ball(0.2), std('#ffe6cd'), [0, 1.97, 0.4], [-0.3, 0, 0], [1.25, 0.8, 0.72])
  add(g, ball(0.03), std('#43303a'), [0, 1.93, 0.56], [0, 0, 0], [1.4, 0.8, 0.8])
  g.position.set(0, 0.1, -0.03) // 눈을 가리지 않게
  return g
}

export function makeCamera() {
  const g = new THREE.Group()
  const [body, trim, strap] = [std('#3a3550', { roughness: 0.5 }), std('#e9e3f2', { roughness: 0.4 }), std('#a5522f')]
  const c = new THREE.Group()
  add(c, new RoundedBoxGeometry(0.42, 0.27, 0.16, 3, 0.04), body)
  add(c, new RoundedBoxGeometry(0.425, 0.07, 0.165, 2, 0.02), trim, [0, 0.105, 0])
  add(c, new RoundedBoxGeometry(0.15, 0.08, 0.12, 2, 0.02), trim, [0, 0.165, 0])
  add(c, new THREE.CylinderGeometry(0.1, 0.105, 0.11, 24), trim, [0, -0.015, 0.11], [Math.PI / 2, 0, 0])
  add(c, new THREE.CylinderGeometry(0.075, 0.075, 0.02, 24), std('#5aa7e8', { roughness: 0.1, metalness: 0.3 }), [0, -0.015, 0.166], [Math.PI / 2, 0, 0])
  add(c, ball(0.022), std('#e8483f'), [0.14, 0.15, 0.02])
  c.position.set(0, 0.8, 0.43)
  c.rotation.x = -0.08
  g.add(c)
  for (const s of [-1, 1]) {
    const line = new THREE.CatmullRomCurve3([
      new THREE.Vector3(s * 0.2, 0.86, 0.42),
      new THREE.Vector3(s * 0.27, 1.02, 0.35),
      new THREE.Vector3(s * 0.27, 1.17, 0.16),
      new THREE.Vector3(s * 0.2, 1.24, -0.08),
      new THREE.Vector3(0, 1.24, -0.2),
    ])
    add(g, new THREE.TubeGeometry(line, 20, 0.022, 8), strap)
  }
  return g
}

/** 도감을 다 모으면: 머리를 앙 물고 있는 물고기 모자 */
export function makeFishHat(color: string) {
  const g = new THREE.Group()
  const [back, belly, fin] = [std(color || '#f4643c', { roughness: 0.5 }), std('#fff4e6', { roughness: 0.55, side: THREE.DoubleSide }), std('#ffb08a', { roughness: 0.6 })]
  back.side = THREE.DoubleSide
  add(g, new THREE.SphereGeometry(0.56, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.52), back, [0, 1.83, -0.06], [-0.1, 0, 0], [0.98, 1, 1.12])
  // 하얀 입술과 이빨
  add(g, new THREE.TorusGeometry(0.55, 0.06, 12, 44), belly, [0, 1.84, -0.05], [Math.PI / 2 - 0.1, 0, 0], [0.98, 1.12, 1])
  for (let i = -3; i <= 3; i++) {
    const a = i * 0.24
    add(g, new THREE.ConeGeometry(0.05, 0.12, 8), std('#ffffff'), [Math.sin(a) * 0.54, 1.83, Math.cos(a) * 0.6 - 0.05], [Math.PI, 0, 0])
  }
  for (const s of [-1, 1]) {
    add(g, ball(0.15), std('#ffffff', { roughness: 0.25 }), [s * 0.42, 2.12, 0.24])
    add(g, ball(0.085), std('#1d1a2b', { roughness: 0.15 }), [s * 0.47, 2.14, 0.34])
    add(g, ball(1), fin, [s * 0.66, 1.92, -0.12], [0, s * 0.5, s * 0.7], [0.2, 0.035, 0.13])
    // 비늘 점
    for (const [x, y, z] of [
      [0.3, 2.3, 0],
      [0.42, 2.14, -0.18],
      [0.22, 2.34, -0.26],
    ])
      add(g, ball(0.055), belly, [s * x, y, z], [0, 0, 0], [1, 0.8, 1])
  }
  const flat = (pts: [number, number][]) => {
    const sh = new THREE.Shape()
    pts.forEach(([x, y], i) => (i ? sh.lineTo(x, y) : sh.moveTo(x, y)))
    return new THREE.ExtrudeGeometry(sh, { depth: 0.05, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 2 }).translate(0, 0, -0.025)
  }
  // 등지느러미와 꼬리
  add(
    g,
    flat([
      [0.3, 0],
      [0.14, 0.24],
      [-0.06, 0.18],
      [-0.22, 0.24],
      [-0.34, 0],
    ]),
    fin,
    [0, 2.32, -0.08],
    [0, -Math.PI / 2, 0],
  )
  add(
    g,
    flat([
      [0, 0.08],
      [0.4, 0.34],
      [0.32, 0],
      [0.4, -0.3],
      [0, -0.08],
    ]),
    fin,
    [0, 1.98, -0.62],
    [0, Math.PI / 2, 0.25],
  )
  return g
}
