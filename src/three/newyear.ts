import * as THREE from 'three'
import { TITLE_FONT } from '@/config/fonts'
import { CATCH, type Kind } from '@/game/fishing'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

/** 2027년 붉은 양의 해 장식: 양 동상, 새끼 양, 청사초롱, 복주머니, 표지판 */
const put = (g: THREE.BufferGeometry, x: number, y: number, z: number, r: [number, number, number] = [0, 0, 0], s: [number, number, number] = [1, 1, 1]) =>
  (g.index ? g.toNonIndexed() : g).applyMatrix4(
    new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(...s)),
  )
const ball = (r: number, d = 14) => new THREE.SphereGeometry(r, d, Math.round(d * 0.7))
const mesh = (list: THREE.BufferGeometry[], color: string, o: THREE.MeshStandardMaterialParameters = {}) => {
  const m = new THREE.Mesh(mergeGeometries(list), new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...o }))
  m.castShadow = m.receiveShadow = true
  return m
}

/** 복슬복슬한 양. 앞은 +z, 발바닥이 y=0, 키는 약 1.75 */
export function sheep(wool: string, { horn = '#f3c04e', adult = true } = {}) {
  const g = new THREE.Group()
  const fluff: THREE.BufferGeometry[] = [put(ball(0.62), 0, 0.92, -0.1, [0, 0, 0], [1, 0.86, 1.2])]
  // 몸을 골고루 덮는 털뭉치
  for (let i = 0; i < 44; i++) {
    const y = 1 - (2 * (i + 0.5)) / 44
    const a = i * 2.39996
    const s = Math.sqrt(1 - y * y)
    fluff.push(put(ball(0.2 + (i % 3) * 0.02, 9), Math.cos(a) * s * 0.6, 0.94 + y * 0.5, Math.sin(a) * s * 0.72 - 0.1))
  }
  for (const [x, y, z] of [
    [0, 1.72, 0.6],
    [-0.17, 1.66, 0.62],
    [0.17, 1.66, 0.62],
    [0, 1.62, 0.5],
    [0, 1.63, 0.74],
  ])
    fluff.push(put(ball(0.16, 10), x, y, z))
  fluff.push(put(ball(0.17, 10), 0, 1.05, -0.95))
  g.add(mesh(fluff, wool))
  const skin = '#ffe6cd'
  g.add(
    mesh(
      [
        put(ball(0.33, 18), 0, 1.36, 0.72, [0, 0, 0], [0.92, 1.05, 0.95]),
        put(ball(0.17), 0, 1.24, 0.95, [0, 0, 0], [1.1, 0.8, 0.85]),
        put(ball(0.13), -0.42, 1.42, 0.62, [0, 0, 0.5], [1.6, 0.7, 0.6]),
        put(ball(0.13), 0.42, 1.42, 0.62, [0, 0, -0.5], [1.6, 0.7, 0.6]),
      ],
      skin,
    ),
  )
  g.add(
    mesh(
      [
        ...[-0.3, 0.3].flatMap((x) => [-0.5, 0.3].map((z) => put(new THREE.CylinderGeometry(0.1, 0.09, 0.5, 10), x, 0.25, z))),
        ...[-1, 1].map((s) => put(new THREE.TorusGeometry(0.075, 0.02, 6, 14, Math.PI), s * 0.14, 1.42, 1.0, [-0.1, s * 0.25, 0])),
        put(ball(0.045), 0, 1.3, 1.09, [0, 0, 0], [1.4, 0.8, 0.7]),
      ],
      '#43303a',
    ),
  )
  g.add(
    mesh(
      [-1, 1].map((s) => put(ball(0.06), s * 0.23, 1.28, 0.97, [0, 0, 0], [1, 0.7, 0.5])),
      '#ff9c9c',
    ),
  )
  if (adult)
    g.add(
      mesh(
        [-1, 1].flatMap((s) => {
          // 돌돌 말린 뿔: 갈수록 가늘어지는 나선
          const n = 16
          return Array.from({ length: n }, (_, i) => {
            const u = i / (n - 1)
            const a = -0.7 + u * 5.2
            const r = 0.25 - u * 0.12
            return put(ball(0.105 - u * 0.06, 9), s * (0.36 + u * 0.16), 1.5 - Math.sin(a) * -r - 0.02, 0.58 - Math.cos(a) * r)
          })
        }),
        horn,
        { roughness: 0.45, metalness: 0.25 },
      ),
    )
  return g
}

/** 청사초롱 (빨강 위, 파랑 아래) */
export function silkLantern() {
  const g = new THREE.Group()
  const body = (color: string, y: number) => {
    const m = mesh([put(new THREE.CylinderGeometry(0.2, 0.2, 0.26, 8), 0, y, 0)], color, { emissive: color, emissiveIntensity: 0.55, side: THREE.DoubleSide })
    m.castShadow = false
    return m
  }
  g.add(body('#d9373c', 0.13), body('#2f62b8', -0.13))
  g.add(mesh([put(new THREE.CylinderGeometry(0.22, 0.22, 0.04, 8), 0, 0.28, 0), put(new THREE.CylinderGeometry(0.22, 0.22, 0.04, 8), 0, -0.28, 0)], '#f3c04e'))
  g.add(mesh([put(new THREE.CylinderGeometry(0.03, 0.05, 0.22, 6), 0, -0.42, 0)], '#f3c04e'))
  return g
}

/** 복주머니 */
export function luckyPouch(color: string) {
  const g = new THREE.Group()
  const pts = [
    [0, 0],
    [0.3, 0.02],
    [0.42, 0.2],
    [0.38, 0.42],
    [0.2, 0.56],
    [0.13, 0.62],
    [0.24, 0.8],
    [0.2, 0.8],
    [0.08, 0.64],
  ].map(([x, y]) => new THREE.Vector2(x, y))
  g.add(mesh([put(new THREE.LatheGeometry(pts, 18), 0, 0, 0)], color, { side: THREE.DoubleSide }))
  g.add(mesh([put(new THREE.TorusGeometry(0.15, 0.03, 8, 18), 0, 0.61, 0, [Math.PI / 2, 0, 0]), put(ball(0.1), 0, 0.3, 0.38, [0, 0, 0], [1, 1, 0.3])], '#f3c04e'))
  return g
}

const board = (text: string, w: number, h: number, bg: string, fg: string, size: number) => {
  const c = document.createElement('canvas')
  c.width = Math.round(w * 220)
  c.height = Math.round(h * 220)
  const g = c.getContext('2d')!
  g.fillStyle = bg
  g.fillRect(0, 0, c.width, c.height)
  g.fillStyle = fg
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.font = `${size}px ${TITLE_FONT}`
  const lines = text.split('\n')
  lines.forEach((l, i) => g.fillText(l, c.width / 2, c.height / 2 + (i - (lines.length - 1) / 2) * size * 1.15 + 3))
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 }))
}

/** 받침돌 위의 커다란 붉은 양 동상 */
export function sheepStatue() {
  const g = new THREE.Group()
  g.add(mesh([put(new THREE.CylinderGeometry(1.55, 1.7, 0.3, 28), 0, 0.15, 0), put(new THREE.CylinderGeometry(1.3, 1.4, 0.55, 28), 0, 0.55, 0)], '#b9aec6', { roughness: 0.95 }))
  g.add(mesh([put(new THREE.TorusGeometry(1.36, 0.05, 8, 40), 0, 0.8, 0, [Math.PI / 2, 0, 0])], '#f3c04e', { metalness: 0.3, roughness: 0.4 }))
  const s = sheep('#cf3436')
  s.scale.setScalar(1.55)
  s.position.y = 0.82
  s.name = 'sheep'
  g.add(s)
  const plate = board('2027 붉은 양의 해', 1.7, 0.36, '#7c2230', '#ffe2a6', 44)
  plate.position.set(0, 0.56, 1.42)
  g.add(plate)
  return g
}

/** 갈림길 표지판: 화살표 판 여러 장 */
export function signpost(list: { text: string; side: -1 | 1; color: string }[]) {
  const g = new THREE.Group()
  g.add(mesh([put(new THREE.CylinderGeometry(0.1, 0.13, 3.3, 10), 0, 1.65, 0), put(ball(0.16), 0, 3.35, 0)], '#7a4e36'))
  list.forEach(({ text, side, color }, i) => {
    const y = 2.95 - i * 0.52
    const s = new THREE.Shape()
    s.moveTo(-0.95 * side, 0.21)
    s.lineTo(0.85 * side, 0.21)
    s.lineTo(1.2 * side, 0)
    s.lineTo(0.85 * side, -0.21)
    s.lineTo(-0.95 * side, -0.21)
    const wood = new THREE.Mesh(
      new THREE.ExtrudeGeometry(s, { depth: 0.08, bevelEnabled: false }),
      new THREE.MeshStandardMaterial({ color, roughness: 0.85, side: THREE.DoubleSide }),
    )
    wood.castShadow = true
    wood.position.set(side * 0.35, y, 0.1)
    const face = board(text, 1.72, 0.36, color, '#fff8e8', 62)
    face.position.set(-0.03 * side, 0, 0.09)
    wood.add(face)
    g.add(wood)
  })
  return g
}

/** 불꽃 발사대: 나무 상자에 꽂힌 폭죽 세 개 */
export function launcher() {
  const g = new THREE.Group()
  g.add(mesh([put(new RoundedBoxGeometry(1.5, 0.45, 0.8, 2, 0.06), 0, 0.23, 0)], '#8a5b40'))
  ;['#d9373c', '#f3c04e', '#2f62b8'].forEach((c, i) => {
    const x = (i - 1) * 0.45
    g.add(mesh([put(new THREE.CylinderGeometry(0.14, 0.14, 0.75, 14), x, 0.75, 0, [0, 0, -(i - 1) * 0.12])], c))
    g.add(mesh([put(new THREE.ConeGeometry(0.19, 0.28, 14), x + (i - 1) * 0.06, 1.25, 0, [0, 0, -(i - 1) * 0.12])], '#fff3dc'))
  })
  return g
}

/** 선착장의 오늘의 월척 간판. set으로 잡은 사람과 물고기를 바꿔요 */
export function trophyBoard(model: (kind: Kind, cm: number) => THREE.Object3D) {
  const root = new THREE.Group()
  root.add(
    mesh(
      [-1.25, 1.25].map((x) => put(new THREE.CylinderGeometry(0.1, 0.12, 3.5, 10), x, 1.3, -0.08)),
      '#6b4432',
    ),
  )
  root.add(mesh([put(new RoundedBoxGeometry(3, 1.75, 0.16, 3, 0.07), 0, 2.1, 0)], '#a56a3c'))
  root.add(mesh([put(new RoundedBoxGeometry(2.72, 1.48, 0.06, 2, 0.04), 0, 2.1, 0.08)], '#f6e3bd'))
  const c = document.createElement('canvas')
  c.width = 680
  c.height = 370
  const map = new THREE.CanvasTexture(c)
  map.colorSpace = THREE.SRGBColorSpace
  const face = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 1.47), new THREE.MeshBasicMaterial({ map, transparent: true, toneMapped: false }))
  face.position.set(0, 2.1, 0.12)
  root.add(face)
  const hook = new THREE.Group()
  hook.position.set(0, 3.42, 0.12)
  root.add(hook)
  let shown = ''
  const set = (top: { nickname: string; kind: Kind; cm: number } | null) => {
    const key = JSON.stringify(top)
    if (key === shown) return
    shown = key
    const g = c.getContext('2d')!
    g.clearRect(0, 0, 680, 370)
    g.textAlign = 'center'
    g.fillStyle = '#b0403a'
    g.font = `54px ${TITLE_FONT}`
    g.fillText('오늘의 월척', 340, 82)
    g.fillStyle = '#4a2f22'
    const fit = (text: string, size: number, y: number) => {
      do g.font = `${size}px ${TITLE_FONT}`
      while (g.measureText(text).width > 620 && (size -= 2) > 20)
      g.fillText(text, 340, y)
    }
    fit(top ? top.nickname : '아직 없어요', 96, 200)
    fit(top ? `${CATCH.find((k) => k.kind === top.kind)?.name ?? ''} ${top.cm}cm` : '첫 번째 주인공이 되어 보세요', top ? 56 : 40, 296)
    map.needsUpdate = true
    hook.clear()
    if (!top) return
    const f = model(top.kind, top.cm)
    f.rotation.z = Math.PI / 2 // 간판 위에 가로로 걸어요
    const box = new THREE.Box3().setFromObject(f)
    f.position.sub(box.getCenter(new THREE.Vector3()))
    f.scale.multiplyScalar(1.2)
    hook.add(f)
  }
  set(null)
  return { root, set, hook }
}
