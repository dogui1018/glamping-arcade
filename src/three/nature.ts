import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { Light } from './daylight'

/** 캠프를 풍성하게 하는 자연: 풀포기, 들꽃, 땅에 닿은 그늘, 먼 산, 구름, 등불 웅덩이, 반딧불이, 물결 */
type Rand = () => number
const up = new THREE.Vector3(0, 1, 0)
const spin = (x: number, y: number, z: number, s: number, rot: number) =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(up, rot), new THREE.Vector3(s, s, s))

/** 땅 그림 위에 풀결과 길가의 잔돌을 그려요 */
export function paintDetails(g: CanvasRenderingContext2D, r: Rand, p: (v: number) => number, onPath: (x: number, z: number) => boolean) {
  g.lineCap = 'round'
  for (let i = 0; i < 5200; i++) {
    const [x, z] = [(r() - 0.5) * 62, (r() - 0.5) * 62]
    if (onPath(x, z)) {
      if (Math.hypot(x, z - 13) < 6.6 || r() > 0.35) continue
      g.fillStyle = ['rgba(255,236,200,0.32)', 'rgba(140,100,66,0.24)', 'rgba(240,205,160,0.36)'][i % 3]
      g.beginPath()
      g.ellipse(p(x), p(z), 2 + r() * 6, 2 + r() * 4, r() * 3, 0, 7)
      g.fill()
      continue
    }
    g.strokeStyle = ['rgba(168,205,96,0.5)', 'rgba(66,128,72,0.45)', 'rgba(202,224,120,0.36)'][i % 3]
    g.lineWidth = 2.4
    for (let b = -1; b <= 1; b++) {
      g.beginPath()
      g.moveTo(p(x) + b * 4, p(z))
      g.lineTo(p(x) + b * 8, p(z) - 9 - r() * 6)
      g.stroke()
    }
  }
}

function radial(stops: [number, string][]) {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')!
  const a = g.createRadialGradient(64, 64, 4, 64, 64, 64)
  stops.forEach(([at, color]) => a.addColorStop(at, color))
  g.fillStyle = a
  g.fillRect(0, 0, 128, 128)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

/** 땅에 납작하게 깔리는 둥근 그림들 [x, z, 반지름] */
function discs(scene: THREE.Scene, mat: THREE.Material, list: number[][], y: number) {
  const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), mat, list.length)
  list.forEach(([x, z, s], i) => m.setMatrixAt(i, new THREE.Matrix4().makeScale(s, 1, s).setPosition(x, y, z)))
  m.computeBoundingSphere()
  scene.add(m)
  return m
}

export class Nature {
  private shade = new THREE.MeshBasicMaterial({
    map: radial([
      [0, 'rgba(24,26,58,0.6)'],
      [0.55, 'rgba(24,26,58,0.28)'],
      [1, 'rgba(24,26,58,0)'],
    ]),
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  })
  private pool = new THREE.MeshBasicMaterial({
    map: radial([
      [0, 'rgba(255,196,110,0.75)'],
      [0.4, 'rgba(255,176,90,0.3)'],
      [1, 'rgba(255,160,80,0)'],
    ]),
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    polygonOffset: true,
    polygonOffsetFactor: -3,
  })
  private hills: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>[] = []
  private cloud = new THREE.MeshBasicMaterial({ color: '#ffffff', fog: false, transparent: true, opacity: 0.9 })
  private clouds: THREE.Mesh
  private rim = new THREE.DirectionalLight('#d6ecff', 0.5)
  private grass?: THREE.InstancedMesh
  private bugs?: THREE.Points<THREE.BufferGeometry, THREE.PointsMaterial>
  private tint = new THREE.Color()
  private power = 0.5

  constructor(
    private scene: THREE.Scene,
    private r: Rand,
    private time: { value: number },
  ) {
    // 뒤에서 비추는 옅은 빛. 캐릭터와 물건의 테두리가 배경에서 떨어져 보여요
    this.rim.position.set(-14, 10, -18)
    scene.add(this.rim)
    for (const [d, h, seed] of [
      [92, 13, 3],
      [78, 8.5, 8],
    ])
      this.hill(d, h, seed)
    const puffs: THREE.BufferGeometry[] = []
    for (const [x, y, z, s] of [
      [-46, 30, -80, 1.2],
      [6, 37, -86, 1],
      [48, 28, -74, 1.35],
      [-16, 24, -92, 0.8],
      [70, 32, 20, 1.2],
      [-66, 30, 30, 1.3],
    ])
      for (const [a, b, q] of [
        [0, 0, 5],
        [5, -0.6, 3.8],
        [-5, -0.8, 3.6],
        [9, -1.4, 2.4],
        [-8.6, -1.5, 2.3],
        [2, 2, 3.6],
      ])
        puffs.push(new THREE.SphereGeometry(q * s, 16, 10).scale(1, 0.62, 0.6).translate(x + a * s, y + b * s, z))
    this.clouds = new THREE.Mesh(mergeGeometries(puffs), this.cloud)
    scene.add(this.clouds)
  }

  /** 하늘과 땅 사이를 채우는 산등성이 */
  private hill(d: number, h: number, seed: number) {
    const pos: number[] = []
    const ix: number[] = []
    const n = 160
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI * 2
      const y = h * (0.52 + 0.3 * Math.sin(a * 5 + seed) * Math.cos(a * 3 + seed * 2) + 0.16 * Math.sin(a * 13 + seed) + 0.06 * Math.sin(a * 29))
      pos.push(Math.cos(a) * d, -18, Math.sin(a) * d, Math.cos(a) * d, y, Math.sin(a) * d)
      if (i < n) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3)
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    geo.setIndex(ix)
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, fog: false }))
    this.scene.add(m)
    this.hills.push(m)
  }

  /** 물건이 땅에 닿은 자리의 부드러운 그늘 [x, z, 반지름] */
  ground(list: number[][]) {
    if (list.length) discs(this.scene, this.shade, list, 0.02).renderOrder = -2
  }
  /** 밤에 등불 아래 고이는 빛 */
  lampPools(list: readonly (readonly [number, number])[]) {
    discs(
      this.scene,
      this.pool,
      list.map(([x, z]) => [x, z, 3.1]),
      0.045,
    ).renderOrder = -1
  }

  /** 바람에 흔들리는 풀포기와 들꽃 */
  meadow(count: number, free: (x: number, z: number) => boolean) {
    const { r, scene, time } = this
    const spots: [number, number][] = []
    for (let i = 0; i < count * 4 && spots.length < count; i++) {
      const [x, z] = [(r() - 0.5) * 40, (r() - 0.5) * 36 + 1]
      // 고르게 깔지 않고 무리 지어 자라게 해요
      if (!free(x, z) || Math.sin(x * 0.9 + 1) * Math.cos(z * 0.8) + r() * 0.9 < 0.3) continue
      spots.push([x, z])
    }
    const blade = mergeGeometries(
      [-1, 0, 1, 2].map((i) =>
        new THREE.ConeGeometry(0.045, 0.32 + (i & 1) * 0.1, 3)
          .translate(0, 0.16, 0)
          .rotateZ(i * 0.28)
          .rotateY(i * 1.9)
          .translate(i * 0.05, 0, (i & 1) * 0.06),
      ),
    )
    const mat = new THREE.MeshStandardMaterial({ roughness: 1 })
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.t = time
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float t;')
        .replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nvec3 rootAt = instanceMatrix[3].xyz; transformed.x += sin(t*1.6 + rootAt.x*.7 + rootAt.z*.5) * position.y * position.y * .5;',
        )
    }
    const grass = new THREE.InstancedMesh(blade, mat, spots.length)
    const c = this.tint
    spots.forEach(([x, z], i) => {
      grass.setMatrixAt(i, spin(x, 0, z, 0.75 + r() * 0.65, r() * 6))
      grass.setColorAt(i, c.set(['#7fb84e', '#9fc85a', '#5d9f55', '#b7d167'][i % 4]))
    })
    grass.receiveShadow = true
    grass.computeBoundingSphere()
    scene.add(grass)
    this.grass = grass

    const petals = mergeGeometries(
      Array.from({ length: 5 }, (_, i) => {
        const a = (i / 5) * Math.PI * 2
        return new THREE.SphereGeometry(0.06, 6, 4).scale(1, 0.4, 1).translate(Math.cos(a) * 0.07, 0.3, Math.sin(a) * 0.07)
      }),
    )
    const at = spots.filter((_, i) => i % 12 === 0)
    const flowers = new THREE.InstancedMesh(petals, new THREE.MeshStandardMaterial({ roughness: 0.8 }), at.length)
    const hearts = new THREE.InstancedMesh(new THREE.SphereGeometry(0.045, 6, 4).translate(0, 0.32, 0), new THREE.MeshStandardMaterial({ color: '#ffcf4a' }), at.length)
    at.forEach(([x, z], i) => {
      const m = spin(x + 0.2, 0, z + 0.1, 1.1 + (i % 3) * 0.12, i)
      flowers.setMatrixAt(i, m)
      hearts.setMatrixAt(i, m)
      flowers.setColorAt(i, c.set(['#ffffff', '#ffb3cf', '#ffe37a', '#c9b6ff'][i % 4]))
    })
    flowers.computeBoundingSphere()
    hearts.computeBoundingSphere()
    scene.add(flowers, hearts)
  }

  /** 밤에 풀숲을 떠다니는 반딧불이 */
  fireflies(map: THREE.Texture, spots: [number, number][]) {
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(spots.length * 3), 3))
    this.bugs = new THREE.Points(
      geo,
      new THREE.PointsMaterial({ map, color: '#e6ff9a', size: 0.26, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }),
    )
    this.bugs.frustumCulled = false
    this.bugs.userData.spots = spots
    this.scene.add(this.bugs)
  }

  /** 가까이 다가간 장면에서는 테두리 빛을 카메라 쪽으로 옮겨서 얼굴을 밝혀요 */
  face(eye: THREE.Vector3 | null, aim: THREE.Vector3) {
    if (eye) this.rim.position.subVectors(eye, aim).setY(Math.max(3, eye.y - aim.y + 2.5))
    else this.rim.position.set(-14, 10, -18)
    this.rim.intensity = this.power * (eye ? 2.1 : 1)
  }

  /** 느린 휴대폰에서는 풀을 줄여요 */
  thin() {
    if (this.grass) this.grass.count = Math.floor(this.grass.count * 0.45)
  }

  tick(t: number, night: number) {
    this.clouds.position.x = Math.sin(t * 0.008) * 9
    if (!this.bugs) return
    const on = Math.max(0, night - 0.5) * 2
    this.bugs.visible = on > 0
    if (!on) return
    this.bugs.material.opacity = on * (0.6 + 0.25 * Math.sin(t * 1.7))
    const p = this.bugs.geometry.attributes.position as THREE.BufferAttribute
    ;(this.bugs.userData.spots as [number, number][]).forEach(([x, z], i) =>
      p.setXYZ(i, x + Math.sin(t * 0.4 + i * 2.1) * 1.3, 0.8 + Math.sin(t * 0.7 + i * 1.3) * 0.5, z + Math.cos(t * 0.33 + i * 1.7) * 1.3),
    )
    p.needsUpdate = true
  }

  /** 시각에 맞춰 산, 구름, 등불 웅덩이, 테두리 빛의 색을 바꿔요 */
  light(l: Light) {
    const day = 1 - l.night
    this.power = 0.5 + 0.65 * l.night
    this.rim.color.set('#d6ecff').lerp(this.tint.set('#8fa4ff'), l.night)
    const [far, near] = this.hills
    far.material.color.copy(l.mid).lerp(l.low, 0.3)
    near.material.color.copy(l.mid).lerp(this.tint.set('#3d7a63').multiplyScalar(0.22 + 0.78 * day), 0.45)
    this.cloud.color.set('#ffffff').lerp(l.low, 0.2 + 0.45 * l.night)
    this.cloud.opacity = 0.9 - 0.62 * l.night
    this.shade.opacity = 0.7 + 0.3 * day
    this.pool.opacity = l.night
  }
}

/** 하늘빛과 햇빛을 더 따뜻하고 또렷하게 */
export function warmLight(l: Light, fill: THREE.HemisphereLight, sun: THREE.DirectionalLight) {
  const day = 1 - l.night
  const c = new THREE.Color()
  fill.intensity = l.fillPower * (0.74 + 0.22 * l.night)
  fill.color.lerp(c.set('#9fc4ff'), 0.32 * day)
  fill.groundColor.lerp(c.set('#a8b56a'), 0.6 * day)
  sun.color.lerp(c.set('#ffdf9e'), 0.5 * day)
  sun.intensity = l.sunPower * (1.08 + 0.24 * day)
}

/** 호수 물결. e는 호수 가운데 0 ~ 물가 1, day는 0 밤 ~ 1 낮 */
export const LAKE_GLSL = `
  vec2 q = w*.95 + .25*vec2(sin(w.y*1.3+t*.4), cos(w.x*1.1-t*.3)); vec2 iq = floor(q), fq = fract(q);
  float m1 = 9., m2 = 9.;
  for (int y=-1; y<=1; y++) for (int x=-1; x<=1; x++) {
    vec2 g = vec2(float(x), float(y));
    vec2 h = fract(sin(vec2(dot(iq+g,vec2(127.1,311.7)), dot(iq+g,vec2(269.5,183.3))))*43758.5);
    float dd = length(g + .5+.42*sin(t*.55+6.28*h) - fq);
    if (dd < m1) { m2 = m1; m1 = dd; } else if (dd < m2) m2 = dd;
  }
  float net = smoothstep(.1, 0., m2-m1) * (.55+.45*n(w*.5));
  float shore = smoothstep(.6, 1.02, e + .015*sin(w.y*2.+t));
  c = mix(mix(vec3(.07,.12,.34), vec3(.08,.5,.7), day), mix(vec3(.2,.34,.6), vec3(.38,.86,.82), day), shore*.9 + .1*n(w*.35));
  c += max(net, 0.) * mix(vec3(.07,.09,.18), vec3(.18,.27,.24), day) * (.25+.75*shore);
  c = mix(c, vec3(1.), smoothstep(.02, 0., abs(e-.985+.008*sin(w.x*3.+w.y*4.+t*1.3)))*.8 + smoothstep(.012, 0., abs(e-(.945+.012*sin(t*.8))+.01*sin(w.x*4.-w.y*3.)))*.35);
`
