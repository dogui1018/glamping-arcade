import { SPOTS, type SpotId } from '@/game/spots'
import * as THREE from 'three'
import { TITLE_FONT } from '@/config/fonts'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { loadGlb } from './people'
import { hourNow, lightAt, type Light } from './daylight'
import { MemoryChest } from './places'
import { catchModel } from './fishing'
import { BellHouse, WishRack } from './bell'
import { LAKE_GLSL, Nature, paintDetails, warmLight } from './nature'
import { luckyPouch, sheep, sheepStatue, signpost, silkLantern, trophyBoard } from './newyear'

/** 캠프 장면: 땅, 호수, 숲, 텐트, 카라반, 모닥불, 새해 광장. 1 = 약 0.75m, 사람 키 2.3 */

export type Blocker = { x: number; z: number; r: number }
const PIER = { x0: 14.2, x1: 25, z0: 4.8, z1: 7.2 }
const LAKE = { x: 25, z: 5, rx: 11, rz: 14 }
const inLake = (x: number, z: number, pad = 0) => ((x - LAKE.x) / (LAKE.rx + pad)) ** 2 + ((z - LAKE.z) / (LAKE.rz + pad)) ** 2 < 1

/** 등불 자리. 앞의 두 개(광장, 선착장)만 진짜 조명이에요 */
const LAMPS: [number, number][] = [
  [6.6, 9.4],
  [13.4, 8.3],
  [-6.4, 9.2],
  [13.4, 3.7],
  [-6.6, 0.6],
  [3.4, -7.2],
]
/** 길과 광장처럼 풀을 심지 않는 곳 */
const ROADS: [number, number, number, number, number][] = [
  [0, 0, -8.6, -1.7, 2.1],
  [0, 0, 1.2, -6.6, 2.1],
  [0, 0, 8.4, -2.5, 2.1],
  [0.4, 0, 0.4, 12, 2.2],
  [0.4, 6, 14.8, 6, 2],
]
function onPath(x: number, z: number) {
  if (Math.hypot(x, z) < 5.4 || Math.hypot(x, z - 13) < 6.6 || Math.hypot(x - 8, z + 4) < 4 || Math.hypot(x + 8.2, z + 1.8) < 2.6) return true
  return ROADS.some(([ax, az, bx, bz, w]) => {
    const [dx, dz] = [bx - ax, bz - az]
    const u = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)))
    return Math.hypot(x - ax - dx * u, z - az - dz * u) < w
  })
}

/** 심는 것마다 발밑 그늘의 크기 (키 1일 때 반지름) */
const SHADE: Record<string, number> = { tree_1: 1.7, tree_4: 1.9, tree_7: 1.7, bush_1_a: 0.42, bush_1_c: 0.8, bush_1_f: 2 }

export function rng(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
}

function canvasTexture(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d')!)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  return t
}

const GROUND = 72
function groundTexture() {
  const S = 2048
  const k = S / GROUND
  const p = (v: number) => (v + GROUND / 2) * k
  return canvasTexture(S, S, (g) => {
    const r = rng(7)
    g.fillStyle = '#5d8f5a'
    g.fillRect(0, 0, S, S)
    for (let i = 0; i < 900; i++) {
      g.fillStyle = ['rgba(120,170,100,0.16)', 'rgba(50,95,75,0.16)', 'rgba(150,180,110,0.10)'][i % 3]
      g.beginPath()
      g.ellipse(r() * S, r() * S, 30 + r() * 80, 20 + r() * 50, r() * 3, 0, Math.PI * 2)
      g.fill()
    }
    // 모닥불에서 다섯 곳으로 뻗는 넓은 길. 테두리를 모두 먼저 그려야 갈림길이 끊겨 보이지 않아요
    const roads: [number, number[][]][] = [
      [
        3,
        [
          [0, 0],
          [-4, -1.2],
          [-8.6, -1.7],
        ],
      ],
      [
        3,
        [
          [0, 0],
          [1.1, -3],
          [1.2, -6.6],
        ],
      ],
      [
        3,
        [
          [0, 0],
          [4, -1.4],
          [8.4, -2.5],
        ],
      ],
      [
        3.2,
        [
          [0, 0],
          [0.4, 5],
          [0.4, 12],
        ],
      ],
      [
        2.8,
        [
          [0.4, 6],
          [6, 6.2],
          [14.8, 6],
        ],
      ],
    ]
    for (const [c, d] of [
      ['rgba(80,85,60,0.55)', 0.7],
      ['#b08d66', 0],
      ['#c4a077', -0.7],
    ] as const) {
      g.strokeStyle = c
      g.lineCap = g.lineJoin = 'round'
      for (const [w, pts] of roads) {
        g.lineWidth = (w + d) * k
        g.beginPath()
        pts.forEach(([x, z], i) => {
          if (!i) return g.moveTo(p(x), p(z))
          const [a, b] = pts[i - 1]
          g.quadraticCurveTo(p(a), p(b), p((a + x) / 2), p((b + z) / 2))
        })
        const [x, z] = pts[pts.length - 1]
        g.lineTo(p(x), p(z))
        g.stroke()
      }
    }
    // 모닥불 둘레 흙바닥
    const glow = g.createRadialGradient(p(0), p(0), k, p(0), p(0), 5.4 * k)
    glow.addColorStop(0, '#c9a57c')
    glow.addColorStop(0.75, '#bb9870')
    glow.addColorStop(1, 'rgba(187,152,112,0)')
    g.fillStyle = glow
    g.fillRect(0, 0, S, S)
    // 새해 광장 돌바닥
    for (let ring = 5; ring >= 0; ring--) {
      const n = ring === 0 ? 1 : ring * 7
      for (let i = 0; i < n; i++) {
        const a0 = ((i + 0.04) / n) * Math.PI * 2 + ring * 0.3
        const a1 = ((i + 0.96) / n) * Math.PI * 2 + ring * 0.3
        g.fillStyle = ['#a79ab8', '#b8abc4', '#9c8fb0', '#c4b6cb'][Math.floor(r() * 4)]
        g.beginPath()
        g.arc(p(0), p(13), (ring * 0.95 + 0.88) * k, a0, a1)
        if (ring) g.arc(p(0), p(13), (ring * 0.95 + 0.05) * k, a1, a0, true)
        g.fill()
      }
    }
    paintDetails(g, rng(19), p, onPath)
    // 호숫가 모래
    g.fillStyle = '#d3bb8f'
    g.beginPath()
    g.ellipse(p(LAKE.x), p(LAKE.z), (LAKE.rx + 1.5) * k, (LAKE.rz + 1.5) * k, 0, 0, Math.PI * 2)
    g.fill()
  })
}

const glowTexture = () =>
  canvasTexture(128, 128, (g) => {
    const a = g.createRadialGradient(64, 64, 0, 64, 64, 64)
    a.addColorStop(0, 'rgba(255,255,255,1)')
    a.addColorStop(0.25, 'rgba(255,255,255,0.45)')
    a.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = a
    g.fillRect(0, 0, 128, 128)
  })

export async function buildCamp(scene: THREE.Scene, { phone = false } = {}) {
  const blockers: Blocker[] = []
  const ticks: ((t: number, dt: number) => void)[] = []
  const glowMap = glowTexture()
  /** 밤에만 켜지는 불빛들 */
  const glows: { mat: THREE.SpriteMaterial; base: number }[] = []
  const nightLights: { l: THREE.PointLight; base: number }[] = []
  const nightLight = (l: THREE.PointLight) => {
    scene.add(l)
    nightLights.push({ l, base: l.intensity })
  }
  const glow = (color: string, size: number, opacity: number, at: THREE.Vector3Like) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowMap, color, blending: THREE.AdditiveBlending, transparent: true, opacity, depthWrite: false, fog: false }))
    s.scale.setScalar(size)
    s.position.set(at.x, at.y, at.z)
    scene.add(s)
    glows.push({ mat: s.material, base: opacity })
    return s
  }

  let now = lightAt(hourNow())

  // ---------- 하늘과 빛 ----------
  const fog = (scene.fog = new THREE.Fog('#3a3a78', 30, 75))
  const skyColors = { top: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, low: { value: new THREE.Color() } }
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(120, 24, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: skyColors,
      vertexShader: 'varying vec3 p; void main(){ p = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
      fragmentShader:
        'uniform vec3 top; uniform vec3 mid; uniform vec3 low; varying vec3 p; void main(){ float h = clamp(p.y*1.7+.03,0.,1.); vec3 c = mix(low, mid, smoothstep(0.,.28,h)); c = mix(c, top, smoothstep(.2,.85,h)); gl_FragColor = linearToOutputTexel(vec4(c,1.)); }',
    }),
  )
  scene.add(sky)
  const r = rng(42)
  const stars = new THREE.BufferGeometry()
  stars.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(
      Array.from({ length: 500 }, () => {
        const a = r() * Math.PI * 2
        const h = 0.06 + r() * 0.9
        const c = Math.sqrt(1 - h * h)
        return [Math.cos(a) * c * 110, h * 110, Math.sin(a) * c * 110]
      }).flat(),
      3,
    ),
  )
  const starMat = new THREE.PointsMaterial({ color: '#fff6e0', size: 2, sizeAttenuation: false, transparent: true, opacity: 0.85, fog: false })
  scene.add(new THREE.Points(stars, starMat))
  const moon = new THREE.Mesh(new THREE.SphereGeometry(3.6, 24, 16), new THREE.MeshBasicMaterial({ color: '#fff0c4', fog: false, transparent: true }))
  moon.position.set(24, 19, -84)
  scene.add(moon)
  glow('#ffe6a8', 26, 0.4, moon.position)

  const fill = new THREE.HemisphereLight('#8f9bff', '#4c4a3a', 1.25)
  scene.add(fill)
  const sun = new THREE.DirectionalLight('#a9b8ff', 1.5)
  sun.castShadow = true
  sun.shadow.mapSize.setScalar(phone ? 1024 : 2048)
  Object.assign(sun.shadow.camera, { left: -15, right: 15, top: 15, bottom: -15, near: 1, far: 70 })
  sun.shadow.bias = -0.0006
  sun.shadow.normalBias = 0.04
  scene.add(sun, sun.target)

  const time = { value: 0 }
  const nature = new Nature(scene, rng(77), time)

  // ---------- 땅과 호수 ----------
  const ground = new THREE.Mesh(new THREE.CircleGeometry(GROUND * 0.7, 48), new THREE.MeshStandardMaterial({ map: groundTexture(), roughness: 1 }))
  ground.rotation.x = -Math.PI / 2
  // 원판 UV를 정사각형 그림에 맞춰요
  const pos = ground.geometry.attributes.position
  const uv = ground.geometry.attributes.uv
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / GROUND + 0.5, pos.getY(i) / GROUND + 0.5)
  ground.receiveShadow = true
  scene.add(ground)

  const dayMix = { value: 0 }
  const lake = new THREE.Mesh(
    new THREE.CircleGeometry(1, 56),
    new THREE.ShaderMaterial({
      uniforms: { t: time, day: dayMix },
      transparent: true,
      vertexShader: 'varying vec2 w; void main(){ vec4 q = modelMatrix*vec4(position,1.); w = q.xz; gl_Position = projectionMatrix*viewMatrix*q; }',
      fragmentShader: `uniform float t; uniform float day; varying vec2 w;
        float n(vec2 p){ return sin(p.x*1.3+t*.7)*sin(p.y*1.9-t*.5)+sin(p.x*2.7-t*.9+p.y*1.1)*.5; }
        void main(){
          vec2 d = (w-vec2(${LAKE.x}.,${LAKE.z}.))/vec2(${LAKE.rx}.,${LAKE.rz}.); float e = length(d);
          float v = n(w)+n(w*2.3+4.)*.5;
          vec3 c;
          float moon = (1.-day)*smoothstep(2.6,0.,abs(w.x-24.-w.y*.02))*smoothstep(.95,1.3,v);
          ${LAKE_GLSL}
          c += vec3(1.,.86,.55)*moon*.9 + vec3(.9,.9,1.)*smoothstep(1.86,1.95,v)*.3;
          gl_FragColor = vec4(c,1.);
        }`,
    }),
  )
  lake.rotation.x = -Math.PI / 2
  lake.scale.set(LAKE.rx, LAKE.rz, 1)
  lake.position.set(LAKE.x, 0.03, LAKE.z)
  scene.add(lake)

  const wood = new THREE.MeshStandardMaterial({ color: '#9b6a48', roughness: 0.9 })
  const woodDark = new THREE.MeshStandardMaterial({ color: '#6e4634', roughness: 0.9 })
  const mesh = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D = scene) => {
    const m = new THREE.Mesh(geo, mat)
    m.position.set(x, y, z)
    m.castShadow = m.receiveShadow = true
    parent.add(m)
    return m
  }
  const plank = new RoundedBoxGeometry(0.62, 0.12, PIER.z1 - PIER.z0 + 0.3, 2, 0.04)
  for (let x = PIER.x0; x < PIER.x1; x += 0.68) mesh(plank, r() > 0.5 ? wood : new THREE.MeshStandardMaterial({ color: '#a97753', roughness: 0.9 }), x, 0.2, 6)
  for (let x = PIER.x0 + 0.4; x <= PIER.x1; x += 3.3) for (const z of [PIER.z0 - 0.1, PIER.z1 + 0.1]) mesh(new THREE.CylinderGeometry(0.13, 0.15, 1.5, 8), woodDark, x, 0.4, z)

  // ---------- 모델 놓기 ----------
  const put = async (name: string, x: number, z: number, { rot = 0, scale = 1, y = 0, block = 0, tint = '' } = {}) => {
    const o = (await loadGlb(`props/${name}`)).scene.clone()
    o.position.set(x, y, z)
    o.rotation.y = rot
    o.scale.setScalar(scale)
    o.traverse((m) => {
      const q = m as THREE.Mesh
      if (!q.isMesh) return
      q.castShadow = q.receiveShadow = true
      if (tint) {
        q.material = (q.material as THREE.MeshStandardMaterial).clone()
        ;(q.material as THREE.MeshStandardMaterial).color.set(tint)
      }
    })
    scene.add(o)
    if (block) {
      blockers.push({ x, z, r: block })
      nature.ground([[x, z, block * 1.75]])
    }
    return o
  }
  /** 같은 모델을 많이 심을 때: 한 번에 그려서 가벼워요 */
  const plant = async (name: string, spots: { x: number; z: number; s: number; rot: number }[], shadow = true) => {
    if (!spots.length) return
    const src: THREE.Mesh[] = []
    const g = (await loadGlb(`props/${name}`)).scene
    g.updateMatrixWorld(true)
    g.traverse((o) => (o as THREE.Mesh).isMesh && src.push(o as THREE.Mesh))
    // 나무와 덤불은 그림자 대신 발밑에 부드러운 그늘을 깔아요 (가볍고, 떠 보이지 않아요)
    const under = SHADE[name] ?? SHADE[name.slice(0, 6)]
    if (under) nature.ground(spots.map((s) => [s.x, s.z, s.s * under]))
    const m4 = new THREE.Matrix4()
    for (const m of src) {
      const inst = new THREE.InstancedMesh(m.geometry, m.material, spots.length)
      spots.forEach((s, i) => {
        m4.compose(new THREE.Vector3(s.x, 0, s.z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), s.rot), new THREE.Vector3(s.s, s.s, s.s))
        inst.setMatrixAt(i, m4.multiply(m.matrixWorld))
      })
      inst.castShadow = shadow
      inst.receiveShadow = true
      inst.computeBoundingSphere()
      scene.add(inst)
    }
  }

  await Promise.all([
    // 모닥불 둘레 (걸어 다니는 길에는 막는 물건을 두지 않아요)
    put('fire_base', 0, 0, { scale: 1.35, block: 1.35 }),
    put('fire_logs', 0, 0, { scale: 1.35, y: 0.08 }),
    put('rug_oval_a', -2.9, 2.3, { rot: 0.7, scale: 0.95 }),
    put('pillow_a', -3.6, 2.7, { rot: 0.4, y: 0.08, scale: 1.2 }),
    put('pillow_b', -2.3, 1.8, { rot: 1.4, y: 0.08, scale: 1.2 }),
    // 텐트 두 동
    put('tent', -9.8, -5, { rot: 0.62, scale: 1.65, block: 2.4 }),
    put('tent', -14, 1.4, { rot: 1.35, scale: 1.45, block: 2.1, tint: '#8fd0ff' }),
    put('crate_buns', -6.6, -6.4, { rot: 0.4, scale: 0.6, block: 0.6 }),
    // 게임 자리
    put('rug_rectangle_stripes_a', 8, -3.4, { scale: 1.25 }),
    put('table_low', 8, -5.6, { block: 1.1 }),
    put('monitor', 8, -5.7, { y: 0.5, scale: 1.35 }),
    put('gameconsole_handheld', 7.2, -5.1, { y: 0.5, scale: 0.6, rot: 0.3 }),
    put('couch_pillows', 11.8, -3.4, { rot: -Math.PI / 2, block: 1.4 }),
    put('table_low', 12, -0.6, { rot: 1.4, block: 0.9 }),
    put('pizzabox_open', 11.9, -0.8, { rot: 0.9, y: 0.5, scale: 0.62 }),
    put('hot_chocolate_decorated', 12.1, 0.1, { rot: 0.6, y: 0.5, scale: 0.6 }),
    ...LAMPS.map(([x, z]) => put('lantern', x, z, { block: 0.3 })),
  ])
  // 새해 광장: 붉은 양 동상과 새끼 양들
  const place = (o: THREE.Object3D, x: number, z: number, { rot = 0, scale = 1, block = 0, y = 0 } = {}) => {
    o.position.set(x, y, z)
    o.rotation.y = rot
    o.scale.setScalar(scale)
    scene.add(o)
    if (block) blockers.push({ x, z, r: block })
    return o
  }
  const statue = place(sheepStatue(), -5.6, 12.6, { rot: 0.42, scale: 1.12, block: 1.7 })
  const lambs = [
    place(sheep('#f2806e', { adult: false }), -8.2, 15, { rot: 0.9, scale: 0.5, block: 0.4 }),
    place(sheep('#fff1df', { adult: false }), -8.6, 13.4, { rot: 0.75, scale: 0.55, block: 0.45 }),
    place(sheep('#cf3436'), -8.5, 11.4, { rot: 0.9, scale: 0.72, block: 0.6 }),
  ]
  ticks.push((t) => lambs.forEach((l, i) => (l.position.y = Math.max(0, Math.sin(t * 3.4 + i * 2.1)) ** 6 * 0.28)))
  // 제야의 종과 소원 줄. 당목이 광장 쪽을 봐요
  const bell = new BellHouse()
  place(bell.root, 8.7, 13, { rot: -1.05, block: 1.95 })
  const wishes = new WishRack()
  place(wishes.root, 4.9, 10.7, { rot: 0.12, block: 0.3 })
  blockers.push({ x: 3.6, z: 10.85, r: 0.3 }, { x: 6.2, z: 10.55, r: 0.3 })
  ticks.push(
    (_, dt) => bell.update(dt),
    (t) => wishes.update(t),
  )
  const trophy = trophyBoard(catchModel)
  place(trophy.root, 12.75, 3.2, { rot: 0.12, y: -0.15 })
  ticks.push((t) => (trophy.hook.rotation.y = Math.sin(t * 0.9) * 0.25))
  // 복순이의 복주머니 세 개. 퀘스트를 채울수록 커져요
  const pouches = (
    [
      ['#d9373c', 7.2, 10.1],
      ['#2f62b8', 8.5, 9.8],
      ['#f0a92e', 9.8, 9.9],
    ] as const
  ).map(([c, x, z]) => place(luckyPouch(c), x, z, { rot: 0.35 }))
  for (const x of [-3.7, 3.7]) {
    const l = place(silkLantern(), x * 1.06, 9.32, { y: 3.35, scale: 1.25 })
    ticks.push((t) => (l.rotation.z = Math.sin(t * 1.3 + x) * 0.07))
  }
  // 갈래마다 실제 장소가 있는 쪽을 가리켜요
  const SIGN: [number, number] = [3.2, 3.3]
  const where = (id: SpotId): [number, number] => {
    const { x, z } = SPOTS.find((s) => s.id === id)!
    return [x, z]
  }
  const sign = place(
    signpost(SIGN, [
      { text: '텐트 포토존', to: where('photo'), color: '#c9782a' },
      { text: '레트로 TV', to: where('arcade'), color: '#3f7fc4' },
      { text: '호숫가 선착장', to: where('gate'), color: '#2f9a8c' },
      { text: '새해 광장', to: where('info'), color: '#c94148' },
    ]),
    ...SIGN,
    { block: 0.25 },
  )
  LAMPS.forEach(([x, z], i) => {
    glow('#ffc46b', 2.8, 0.75, { x, y: 3.45, z })
    // 진짜 조명은 무거워서 광장과 선착장 두 곳만 켜고, 나머지는 빛무리로 보여줘요
    if (i > 1) return
    const l = new THREE.PointLight('#ffbe6e', 34, 14, 1.7)
    l.position.set(x, 3.3, z)
    nightLight(l)
  })
  const chest = new MemoryChest(-6.3, -2.6, 0.35)
  scene.add(chest.root)
  blockers.push({ x: -6.3, z: -2.6, r: 0.8 })
  const tentLight = new THREE.PointLight('#ffb35c', 14, 7, 1.6)
  tentLight.position.set(-9.2, 1.3, -4)
  nightLight(tentLight)

  caravan(mesh, blockers, glow, nightLight, scene)
  screen(scene, ticks)
  const fades = [banner(scene, mesh), { mats: bell.mats, z: 13, x: 8.7, half: 3 }]
  stringLights(scene, mesh, glow, blockers)
  const fire = campfire(scene, glow, glowMap)
  ticks.push((t) => fire(t, 0.35 + 0.65 * now.night))

  // ---------- 숲 ----------
  const trees: Record<string, { x: number; z: number; s: number; rot: number }[]> = {}
  const add = (n: string, x: number, z: number, s: number) => (trees[n] ??= []).push({ x, z, s, rot: r() * 6.28 })
  const kinds = ['tree_4_a', 'tree_4_b', 'tree_4_c', 'tree_4_a', 'tree_1_a', 'tree_1_b', 'tree_7_a']
  for (let i = 0; i < 700; i++) {
    const a = r() * Math.PI * 2
    const d = 18.5 + r() * 17
    const [x, z] = [Math.cos(a) * d * 1.08, Math.sin(a) * d + 1]
    // 카메라가 지나는 앞쪽과 호수, 달이 보이는 물길은 비워요
    // 뒤쪽은 하늘이 보이게 듬성듬성 낮게 심어요
    if (z > 15 || (z < -20 && r() > 0.5) || inLake(x, z, 2.4) || (x > 15 && z < -4 && x < 34 && r() > 0.35)) continue
    if (Object.values(trees).some((l) => l.some((t) => Math.hypot(t.x - x, t.z - z) < 2.5))) continue
    add(kinds[Math.floor(r() * kinds.length)], x, z, (z < -14 ? 0.8 : 1.05) + r() * 0.5)
  }
  const small: typeof trees = {}
  // 걸을 수 있는 곳의 가장자리를 낮은 덤불로 둘러서, 어디까지 갈 수 있는지 보이게 해요
  for (let i = 0; i < 74; i++) {
    const a = (i / 74) * Math.PI * 2
    const [x, z] = [Math.cos(a) * 18.1, Math.sin(a) * 17.9 + 1]
    if (z > 15.5 || inLake(x, z, 2)) continue
    const n = ['bush_1_a', 'bush_1_c', 'bush_1_f'][i % 3]
    ;(small[n] ??= []).push({
      x: x + (r() - 0.5) * 0.5,
      z: z + (r() - 0.5) * 0.5,
      s: n === 'bush_1_a' ? 3 + r() : n === 'bush_1_c' ? 1.5 + r() * 0.5 : 0.55 + r() * 0.15,
      rot: r() * 6.28,
    })
  }
  // 안쪽에는 밟고 지나가도 되는 낮은 풀만 길 밖에 심어요
  for (let i = 0; i < 190; i++) {
    const [x, z] = [(r() - 0.5) * 34, (r() - 0.5) * 34 + 1]
    if ((x / 17) ** 2 + ((z - 1) / 16.6) ** 2 > 1 || onPath(x, z) || inLake(x, z, 1.8)) continue
    ;(small[r() < 0.5 ? 'grass_1_a' : 'grass_2_a'] ??= []).push({ x, z, s: 0.42 + r() * 0.26, rot: r() * 6.28 })
  }
  await Promise.all([...Object.entries(trees).map(([n, l]) => plant(n, l, false)), ...Object.entries(small).map(([n, l]) => plant(n, l, false))])

  const open = (x: number, z: number) => !onPath(x, z) && !inLake(x, z, 1.7)
  nature.meadow(phone ? 1500 : 2300, open)
  nature.lampPools(LAMPS)
  const dark = rng(5)
  nature.fireflies(
    glowMap,
    Array.from({ length: 60 }, () => [(dark() - 0.5) * 34, (dark() - 0.5) * 30 + 1] as [number, number])
      .filter(([x, z]) => open(x, z))
      .slice(0, 26),
  )

  const show = fireworks(scene, glowMap)
  ticks.push(
    (t) => (time.value = t),
    (t) => show.tick(t, now.night > 0.6),
    (t) => nature.tick(t, now.night),
  )

  // ---------- 낮과 밤 ----------
  const paintSky = (l: Light) => {
    now = l
    skyColors.top.value.copy(l.top)
    skyColors.mid.value.copy(l.mid)
    skyColors.low.value.copy(l.low)
    fog.color.copy(l.mid).lerp(l.low, 0.25)
    fill.color.copy(l.fill)
    fill.groundColor.copy(l.ground)
    sun.color.copy(l.sun)
    warmLight(l, fill, sun)
    nature.light(l)
    starMat.opacity = 0.85 * l.night
    moon.material.opacity = l.night
    dayMix.value = 1 - l.night
    glows.forEach((g) => (g.mat.opacity = g.base * l.night))
    nightLights.forEach((n) => (n.l.intensity = n.base * l.night))
  }
  paintSky(lightAt(hourNow()))
  let checked = 0
  ticks.push((t) => {
    if (t - checked < 20) return
    checked = t
    paintSky(lightAt(hourNow()))
  })

  /** 발이 설 수 있는 곳인지 */
  const canStand = (x: number, z: number) => {
    const pier = x > PIER.x0 - 0.6 && x < PIER.x1 - 0.2 && z > PIER.z0 && z < PIER.z1
    if (pier) return true
    if (inLake(x, z, 0.3)) return false
    if ((x / 17.2) ** 2 + ((z - 1) / 17) ** 2 > 1 || z > 17.2) return false
    return !blockers.some((b) => (x - b.x) ** 2 + (z - b.z) ** 2 < (b.r + 0.35) ** 2)
  }
  const heightAt = (x: number, z: number) => (x > PIER.x0 - 0.35 && z > PIER.z0 - 0.2 && z < PIER.z1 + 0.2 ? 0.26 : 0)
  return {
    sun,
    ticks,
    canStand,
    heightAt,
    fades,
    launch: show.launch,
    statue,
    chest,
    sign,
    pouches,
    trophy,
    bell,
    wishes,
    glowMap,
    thin: () => nature.thin(),
    face: (eye: THREE.Vector3 | null, aim: THREE.Vector3) => nature.face(eye, aim),
    night: () => now.night,
  }
}

type MeshFn = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number, parent?: THREE.Object3D) => THREE.Mesh
type GlowFn = (color: string, size: number, opacity: number, at: THREE.Vector3Like) => THREE.Sprite

/** 분홍·크림색 레트로 카라반 */
function caravan(mesh: MeshFn, blockers: Blocker[], glow: GlowFn, nightLight: (l: THREE.PointLight) => void, scene: THREE.Scene) {
  const g = new THREE.Group()
  g.position.set(0.2, 0, -9)
  scene.add(g)
  const mat = (color: string, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, ...o })
  const cream = mat('#fff1e2')
  const pink = mat('#ef7f8f')
  const dark = mat('#3b3550')
  const chrome = mat('#cfd3e6', { metalness: 0.5, roughness: 0.3 })
  const lit = new THREE.MeshStandardMaterial({ color: '#ffd98a', emissive: '#ffb84d', emissiveIntensity: 1.5 })
  // 앞에서 본 둥근 옆모습을 밀어내요
  const outline = (w: number, h0: number, h1: number, r0: number, r1: number) => {
    const s = new THREE.Shape()
    s.moveTo(-w + r0, h0)
    s.lineTo(w - r0, h0)
    s.quadraticCurveTo(w, h0, w, h0 + r0)
    s.lineTo(w, h1 - r1)
    s.quadraticCurveTo(w, h1, w - r1, h1)
    s.lineTo(-w + r1, h1)
    s.quadraticCurveTo(-w, h1, -w, h1 - r1)
    s.lineTo(-w, h0 + r0)
    s.quadraticCurveTo(-w, h0, -w + r0, h0)
    return s
  }
  const ex = (s: THREE.Shape, d: number, b: number) => {
    const e = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 5, curveSegments: 14 })
    e.translate(0, 0, -d / 2)
    return e
  }
  mesh(ex(outline(3.5, 0.75, 3.75, 0.5, 1.25), 2.1, 0.3), cream, 0, 0, 0, g)
  mesh(ex(outline(3.53, 0.72, 1.8, 0.5, 0.08), 2.16, 0.3), pink, 0, 0, 0, g)
  mesh(new RoundedBoxGeometry(7.66, 0.1, 2.86, 2, 0.04), chrome, 0, 1.92, 0, g)
  mesh(new RoundedBoxGeometry(1.5, 0.25, 1.1, 3, 0.1), chrome, -0.9, 4.15, 0, g)
  // 문과 창문
  const front = 1.38
  mesh(new RoundedBoxGeometry(1.25, 2.35, 0.14, 3, 0.06), mat('#ffd3a8'), 1, 2, front, g)
  mesh(new RoundedBoxGeometry(0.75, 0.75, 0.1, 3, 0.08), lit, 1, 2.62, front + 0.06, g)
  mesh(new THREE.SphereGeometry(0.07, 10, 8), chrome, 1.48, 1.85, front + 0.12, g)
  for (const [x, w] of [
    [-1.9, 1.6],
    [2.75, 0.95],
  ]) {
    mesh(new RoundedBoxGeometry(w + 0.22, 1.12, 0.12, 3, 0.1), chrome, x, 2.72, front, g)
    mesh(new RoundedBoxGeometry(w, 0.9, 0.12, 3, 0.1), lit, x, 2.72, front + 0.04, g)
    mesh(new THREE.BoxGeometry(0.06, 0.9, 0.05), chrome, x, 2.72, front + 0.12, g)
  }
  mesh(new RoundedBoxGeometry(1.4, 0.18, 0.55, 2, 0.05), mat('#9b6a48'), 1, 0.42, front + 0.55, g)
  mesh(new RoundedBoxGeometry(1.4, 0.18, 0.9, 2, 0.05), mat('#9b6a48'), 1, 0.16, front + 0.75, g)
  // 줄무늬 차양
  for (let i = 0; i < 9; i++) {
    const m = mesh(new THREE.BoxGeometry(0.4, 0.07, 1.75), i % 2 ? cream : pink, -0.62 + i * 0.4, 3.32, front + 0.75, g)
    m.rotation.x = 0.36
    const f = mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.07, 14, 1, false, 0, Math.PI), i % 2 ? cream : pink, -0.62 + i * 0.4, 2.99, front + 1.58, g)
    f.rotation.set(Math.PI / 2, Math.PI / 2, 0)
  }
  for (const x of [-0.75, 2.7]) mesh(new THREE.CylinderGeometry(0.045, 0.045, 3, 8), chrome, x, 1.5, front + 1.55, g)
  // 바퀴와 연결 고리
  for (const z of [-1.05, 1.15]) {
    const w = mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.36, 24), dark, -1.2, 0.62, z, g)
    w.rotation.x = Math.PI / 2
    const h = mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.4, 20), chrome, -1.2, 0.62, z, g)
    h.rotation.x = Math.PI / 2
  }
  mesh(new RoundedBoxGeometry(1.6, 0.16, 0.16, 2, 0.05), dark, -4.4, 0.72, 0, g)
  const l = new THREE.PointLight('#ffc27a', 22, 9, 1.6)
  l.position.set(1.4, 2.7, -6.2)
  nightLight(l)
  glow('#ffc46b', 2.4, 0.35, { x: -1.7, y: 2.7, z: -7.4 })
  for (let x = -3.4; x <= 4; x += 0.9) blockers.push({ x, z: -9, r: 1.35 })
}

/** TV 화면: 픽셀 외계인 */
function screen(scene: THREE.Scene, ticks: ((t: number, dt: number) => void)[]) {
  const c = document.createElement('canvas')
  c.width = 160
  c.height = 104
  const g = c.getContext('2d')!
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.magFilter = THREE.NearestFilter
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.86, 1.13), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }))
  m.position.set(8, 1.38, -5.4)
  scene.add(m)
  const alien = ['..#.....#..', '...#...#...', '..#######..', '.##.###.##.', '###########', '#.#######.#', '#.#.....#.#', '...##.##...']
  let last = -1
  ticks.push((t) => {
    const f = Math.floor(t * 3)
    if (f === last) return
    last = f
    g.fillStyle = '#131a4a'
    g.fillRect(0, 0, 160, 104)
    g.fillStyle = '#ffffff'
    for (let i = 0; i < 24; i++) g.fillRect((i * 53) % 160, (i * 37 + f) % 104, 2, 2)
    alien.forEach((row, y) => [...row].forEach((ch, x) => ch === '#' && ((g.fillStyle = '#7ff0ff'), g.fillRect(36 + x * 8 + (f % 4) * 3 - 5, 22 + y * 8, 8, 8))))
    tex.needsUpdate = true
  })
}

/** 2027 가랜드 */
function banner(scene: THREE.Scene, mesh: MeshFn) {
  const wood = new THREE.MeshStandardMaterial({ color: '#8a5b40', roughness: 0.9 })
  const mats: THREE.Material[] = []
  for (const x of [-3.7, 3.7]) mesh(new THREE.CylinderGeometry(0.11, 0.14, 4.6, 10), wood, x, 2.3, 9)
  const flags = ['#7d63c9', '#ef6f8c', '#f6b64d', '#4fb286', '#4e9be0', '#7d63c9']
  '✦2027✦'.split('').forEach((ch, i) => {
    const x = -2.9 + i * 1.16
    const y = 4.05 - Math.cos((x / 3.7) * 1.35) * 0.62
    const shape = new THREE.Shape()
    shape.moveTo(-0.5, 0.55)
    shape.lineTo(0.5, 0.55)
    shape.lineTo(0.5, -0.6)
    shape.lineTo(0, -0.28)
    shape.lineTo(-0.5, -0.6)
    const m = mesh(
      new THREE.ExtrudeGeometry(shape, { depth: 0.04, bevelEnabled: false }),
      new THREE.MeshStandardMaterial({ color: flags[i], roughness: 0.8, side: THREE.DoubleSide, emissive: flags[i], emissiveIntensity: 0.18 }),
      x,
      y,
      9,
    )
    m.rotation.z = Math.sin(x * 0.4) * 0.14
    const tex = canvasTexture(128, 128, (g) => {
      g.fillStyle = '#fff6e0'
      g.font = `bold 104px ${TITLE_FONT}`
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      g.fillText(ch, 64, 70)
    })
    const p = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.86), new THREE.MeshBasicMaterial({ map: tex, transparent: true }))
    p.position.set(0, 0.1, 0.06)
    m.add(p)
    mats.push(m.material as THREE.Material, p.material)
  })
  mats.forEach((m) => (m.transparent = true))
  return { x: 0, z: 9, half: 4.6, mats }
}

/** 모닥불 위를 가로지르는 전구 줄 */
function stringLights(scene: THREE.Scene, mesh: MeshFn, glow: GlowFn, blockers: Blocker[]) {
  const wood = new THREE.MeshStandardMaterial({ color: '#8a5b40', roughness: 0.9 })
  const poles: [number, number][] = [
    [-5.6, -4.6],
    [-2.4, -6.6],
    [4.6, -6.4],
    [6.4, 2.6],
    [-6, 3.6],
  ]
  poles.forEach(([x, z]) => {
    mesh(new THREE.CylinderGeometry(0.1, 0.13, 4.8, 10), wood, x, 2.4, z)
    blockers.push({ x, z, r: 0.25 })
  })
  const bulbs: THREE.BufferGeometry[] = []
  const lineMat = new THREE.LineBasicMaterial({ color: '#2b2440' })
  for (const [a, b] of [
    [4, 0],
    [0, 1],
    [1, 2],
    [2, 3],
  ]) {
    const [p, q] = [poles[a], poles[b]]
    const n = Math.round(Math.hypot(p[0] - q[0], p[1] - q[1]) / 0.95)
    const pts: THREE.Vector3[] = []
    for (let i = 0; i <= n; i++) {
      const u = i / n
      const v = new THREE.Vector3(p[0] + (q[0] - p[0]) * u, 4.65 - Math.sin(u * Math.PI) * 0.75, p[1] + (q[1] - p[1]) * u)
      pts.push(v)
      if (i && i < n) {
        const s = new THREE.SphereGeometry(0.12, 10, 8)
        s.translate(v.x, v.y - 0.16, v.z)
        bulbs.push(s)
        glow('#ffbf5e', 1.15, 0.6, { x: v.x, y: v.y - 0.16, z: v.z })
      }
    }
    scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), lineMat))
  }
  scene.add(new THREE.Mesh(mergeGeometries(bulbs), new THREE.MeshBasicMaterial({ color: '#ffe3a1' })))
}

/** 일렁이는 불꽃, 불빛, 불티 */
function campfire(scene: THREE.Scene, glow: GlowFn, dot: THREE.Texture) {
  const flames = [
    ['#ff6a2a', 0.62, 1.7],
    ['#ffa63a', 0.44, 1.35],
    ['#ffe08a', 0.26, 0.9],
  ].map(([c, r, h], i) => {
    const pts = Array.from({ length: 12 }, (_, k) => {
      const u = k / 11
      return new THREE.Vector2(Number(r) * Math.sin(Math.PI * Math.min(1, u * 0.86 + 0.14)) ** 0.8 * (1 - u * 0.45), u * Number(h))
    })
    pts[11].x = 0
    const uniforms = { t: { value: 0 }, c: { value: new THREE.Color(String(c)) } }
    const m = new THREE.Mesh(
      new THREE.LatheGeometry(pts, 14),
      new THREE.ShaderMaterial({
        uniforms,
        transparent: true,
        depthWrite: false,
        vertexShader: `uniform float t; varying float h; void main(){ vec3 p = position; h = p.y/${Number(h).toFixed(2)};
          p.x += (sin(t*7.+p.y*4.+${i}.)*.16 + sin(t*11.+p.y*7.)*.06)*h*h*1.5; p.z += cos(t*6.+p.y*5.+${i}.)*.13*h; p.y *= 1.+sin(t*9.+${i * 2}.)*.1;
          gl_Position = projectionMatrix*modelViewMatrix*vec4(p,1.); }`,
        fragmentShader: 'uniform vec3 c; varying float h; void main(){ gl_FragColor = vec4(c*1.25, smoothstep(1.02,.7,h)*.92); }',
      }),
    )
    m.position.y = 0.28
    m.renderOrder = i
    scene.add(m)
    return uniforms
  })
  const light = new THREE.PointLight('#ff9a4a', 90, 17, 1.7)
  light.position.set(0, 1.7, 0)
  scene.add(light)
  const halo = glow('#ff9440', 6.5, 0.5, { x: 0, y: 1.1, z: 0 })

  const N = 34
  const seeds = Array.from({ length: N }, (_, i) => ({ a: i * 2.4, s: 0.5 + ((i * 7) % 10) / 14, r: ((i * 13) % 10) / 24 }))
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3))
  const embers = new THREE.Points(
    geo,
    new THREE.PointsMaterial({ map: dot, color: '#ffb85a', size: 0.17, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending }),
  )
  embers.frustumCulled = false
  scene.add(embers)
  return (t: number, power: number) => {
    flames.forEach((u) => (u.t.value = t))
    const k = 1 + Math.sin(t * 11) * 0.06 + Math.sin(t * 17.3) * 0.05 + Math.sin(t * 5.1) * 0.05
    light.intensity = 90 * k * power
    ;(halo.material as THREE.SpriteMaterial).opacity = 0.48 * k * power
    const p = geo.attributes.position as THREE.BufferAttribute
    seeds.forEach((e, i) => {
      const u = (t * 0.35 * e.s + e.a) % 1
      p.setXYZ(i, Math.sin(e.a + u * 5) * (e.r + u * 0.7), 0.6 + u * 4.2, Math.cos(e.a * 1.7 + u * 4) * (e.r + u * 0.7))
    })
    p.needsUpdate = true
  }
}

/** 호수 너머 새해 폭죽 */
function fireworks(scene: THREE.Scene, map: THREE.Texture) {
  const N = 90
  const colors = ['#ff7fb8', '#8ad8ff', '#ffd76a', '#b79bff', '#9affc8']
  const shows = [0, 1, 2, 3, 4, 5].map((i) => {
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3))
    const mat = new THREE.PointsMaterial({ map, size: 2.8, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, color: colors[i % 5] })
    const pts = new THREE.Points(geo, mat)
    pts.frustumCulled = false
    scene.add(pts)
    const dirs = Array.from({ length: N }, (_, k) => {
      const y = 1 - (2 * (k + 0.5)) / N
      const a = k * 2.39996
      const s = Math.sqrt(1 - y * y)
      return new THREE.Vector3(Math.cos(a) * s, y, Math.sin(a) * s)
    })
    return { geo, mat, dirs, start: -9, at: new THREE.Vector3(), turn: i, big: 8.5, mine: i > 2 }
  })
  let clock = 0
  let next = 0
  return {
    /** 친구가 쏜 폭죽: 광장 너머 하늘에서 바로 터져요 */
    launch: (x: number, z: number) => {
      for (let i = 0; i < 2; i++) {
        const s = shows[3 + (next++ % 3)]
        s.start = clock + 0.55 + i * 0.35
        s.at.set(x + (i ? 5 : -4) + ((next * 7) % 5), 9 + ((next * 5) % 4), z - 19)
        s.mat.color.set(colors[(next * 3) % colors.length])
        s.big = 6
        s.mat.opacity = 0
      }
    },
    tick: (t: number, dark: boolean) => {
      clock = t
      for (const s of shows) {
        const u = (t - s.start) / 2.2
        if (u < 0) continue
        if (u > 1) {
          s.mat.opacity = 0
          if (s.mine || !dark) continue
          s.start = t + 1.2 + ((s.turn * 7) % 5) * 0.9
          s.turn++
          const k = s.turn * 37
          s.at.set(-34 + (k % 80), 11 + (k % 12), -62)
          s.mat.color.set(colors[k % colors.length])
          continue
        }
        const p = s.geo.attributes.position as THREE.BufferAttribute
        const r = s.big * (1 - (1 - u) ** 3)
        s.dirs.forEach((d, i) => p.setXYZ(i, s.at.x + d.x * r, s.at.y + d.y * r - u * u * 2.6, s.at.z + d.z * r))
        p.needsUpdate = true
        s.mat.opacity = Math.min(1, (1 - u) * 1.6)
      }
    },
  }
}
