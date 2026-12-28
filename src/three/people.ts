import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { PALETTE, type BottomId, type ColorId, type Look, type PersonId, type TopId } from '@/characters/look'
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js'
import { makeBag } from './bags'
import { makeEarrings } from './earrings'
import { Face, soften, softHead, type Mood } from './face'
import { makeKnit } from './knit'
import { DEFAULT_TOP, jeogori, knitColors, makeGear, makeSkirt, makeSpread, robePaint } from './outfits'
import { makeRobe } from './robe'
import { makeCamera, makeCrown, makeFishHat, makeRamHat } from './prizes'

/** KayKit(CC0) 캐릭터. 뼈대가 모두 같아서 머리·모자·옷·바지를 서로 바꿔 입힐 수 있어요. */
export const PEOPLE = {
  mina: 'Protagonist_A',
  jun: 'Protagonist_B',
  hiker: 'Hiker',
  driver: 'Driver',
  elfa: 'Helper_A',
  elfb: 'Helper_B',
  witch: 'Witch',
} as const satisfies Record<PersonId, string>
/** 색상표 텍스처의 칸 (가로 8 × 세로 4). [왼쪽 위 칸, 너비] */
type Cell = readonly [x: number, y: number, w?: number]
/** 캐릭터마다 어느 칸이 무슨 색인지. 여기 적힌 칸만 바뀌고 나머지(피부, 흰 티, 단추, 스티커)는 그대로예요 */
export const CELLS: Record<
  PersonId,
  { hair: Cell; hat?: Cell; hat2?: Cell; top?: Cell; top2?: Cell; hip?: Cell; bottom: Cell; bottom2?: Cell; shoes: Cell; pants: string; bag?: Cell }
> = {
  mina: { hair: [1, 0], hat: [0, 1], hat2: [1, 1], top: [1, 1], top2: [4, 0], hip: [0, 1], bottom: [0, 1], shoes: [1, 1], pants: '#68a6d6' },
  jun: { hair: [1, 0], hat: [5, 1], hat2: [7, 0], top: [5, 1], top2: [7, 0], hip: [4, 1], bottom: [4, 1], shoes: [7, 0], pants: '#4b6b80' },
  hiker: { hair: [1, 0], hat: [3, 1], hat2: [0, 1], top: [2, 1], top2: [0, 1], hip: [4, 0], bottom: [4, 0], shoes: [6, 0], pants: '#434d52', bag: [3, 1] },
  driver: { hair: [1, 0], top: [1, 1], hip: [7, 1], bottom: [7, 1], shoes: [3, 2], pants: '#52728a' },
  elfa: { hair: [1, 0], hat: [0, 1], hat2: [0, 2], top: [0, 1], top2: [0, 2], hip: [6, 2], bottom: [6, 2], shoes: [0, 1], pants: '#0a8a5a' },
  elfb: { hair: [1, 2], bottom: [6, 2], shoes: [0, 1], pants: '#0a8a5a' },
  witch: { hair: [1, 0], hat: [1, 1], hat2: [0, 1], top: [1, 2], top2: [0, 1], hip: [7, 0], bottom: [7, 0], bottom2: [2, 0], shoes: [6, 0], pants: '#6b5d53' },
}
/** 안경 모델의 테와 (색칠된) 렌즈 칸. 투명한 유리는 따로 물들여요 */
const GLASS_CELLS: Partial<Record<PersonId, { frame: Cell[]; lens?: Cell }>> = {
  mina: {
    frame: [
      [5, 0],
      [3, 0],
    ],
  },
  witch: {
    frame: [
      [3, 0],
      [3, 2],
    ],
  },
  driver: { frame: [[6, 2]], lens: [2, 0] },
}
/** 짧은 패딩의 원래 색, 소매 띠, 손의 살색 (원본 색상표에서) */
const [PUFFER, CUFF, SKIN] = ['#f2a043', '#8f62a1', '#f8c19e']
/** 직접 만든 옷이 어느 캐릭터의 옷본을 쓰는지 */
const topBase = (id: TopId): PersonId => (id === 'hanbok' ? 'witch' : id === 'knit' || id === 'durumagi' ? 'driver' : id)
/** 코트 옷본에서 코트인 칸들. 빼면 손과 바지 허리만 남아요 */
const COAT: Cell[] = [
  [1, 1],
  [5, 3],
  [6, 3],
  [7, 3],
]
const bottomBase = (id: BottomId): PersonId => (id === 'ugg' || id === 'slipper' ? 'driver' : id)
/** 옷본에서 어떤 칸의 조각을 빼요 (원래 신발이나 치마). 원본은 그대로 둬요 */
const cut = new Map<string, THREE.BufferGeometry>()
function without(src: THREE.BufferGeometry, cells: Cell[]) {
  const key = `${src.uuid}_${cells}`
  let geo = cut.get(key)
  if (geo) return geo
  geo = src.clone()
  const uv = geo.attributes.uv
  keepOnly(geo, (i) => !cells.some(([x, y]) => Math.floor(uv.getX(i) * 8) === x && Math.floor(uv.getY(i) * 4) === y))
  cut.set(key, geo)
  return geo
}
/** 직접 만든 모자 */
const isMadeHat = (h: Look['hat']) => h === 'beanie' || h === 'trapper' || h === 'gat'

/** 모자를 쓸 때는 머리카락을 안으로 눌러서 모자를 뚫고 나오지 않게 해요 */
const pressed = new Map<string, THREE.BufferGeometry>()
function underHat(id: PersonId, src: THREE.BufferGeometry, hat: Look['hat']) {
  // 갓과 왕관은 머리 위에 얹혀요. 머리는 그대로 두고, 가려지는 정수리만 납작하게 해요
  const flat = hat === 'gat' || hat === 'crown'
  const bangs = id === 'mina' || (id === 'elfb' && (hat === 'elfa' || hat === 'witch'))
  const key = `${src.uuid}_${flat && hat}_${bangs}`
  let geo = pressed.get(key)
  if (geo) return geo
  geo = src.clone()
  const pos = geo.attributes.position
  if (flat) {
    const top = hat === 'crown' ? 2.1 : 2.03
    for (let i = 0; i < pos.count; i++) if (pos.getY(i) > top) pos.setY(i, top)
    pressed.set(key, geo)
    return geo
  }
  const uv = geo.attributes.uv
  const [cx, cy] = CELLS[id].hair
  const find = islands(src)
  const sizes = new Map<number, number>()
  for (let i = 0; i < pos.count; i++) sizes.set(find(i), (sizes.get(find(i)) ?? 0) + 1)
  const head = [...sizes].sort((a, b) => b[1] - a[1])[0][0]
  for (let i = 0; i < pos.count; i++) {
    const hair = Math.floor(uv.getX(i) * 8) === cx && Math.floor(uv.getY(i) * 4) === cy
    const skin = uv.getX(i) < 1 / 8 && uv.getY(i) < 1 / 4
    if (!hair && !(skin && (bangs || id === 'elfb'))) continue
    const [x, y, z] = [pos.getX(i), pos.getY(i), pos.getZ(i)]
    if (y < 1.72 || find(i) !== head) continue // 눈썹은 따로 떨어진 조각이라 건드리지 않아요
    if (bangs || !hair) {
      // 앞머리가 이마를 덮는 머리는 앞머리를 그대로 두고, 모자에 가려지는 위쪽만 이마와 함께 눌러요.
      // 이마는 조금 더 눌러서 머리카락을 뚫고 나오지 않게 해요
      const t = THREE.MathUtils.smoothstep(y, 1.8, 1.98)
      const k = 1 - (hair ? 0.17 : 0.2) * t
      pos.setXYZ(i, x * k, Math.min(y - 0.35 * Math.max(0, y - 1.84), hair ? 2.06 : 2.0), z * k)
      continue
    }
    const k = 1 - 0.17 * Math.min(1, (y - 1.72) / 0.12)
    pos.setXYZ(i, x * k, Math.min(1.72 + (y - 1.72) * 0.72, 2.06), z * k)
  }
  pos.needsUpdate = true
  pressed.set(key, geo)
  return geo
}

type Paint = { cell: Cell; hex: string; logo?: boolean }
const painted = new Map<string, THREE.Material>()
/** 고른 칸만 새 색으로 칠한 재질. 원래처럼 위는 밝고 아래는 어둡게 명암을 넣어요 */
const MAX = 6
function paint(src: THREE.Material, list: Paint[]) {
  const key = `${src.uuid}_${JSON.stringify(list)}`
  let m = painted.get(key)
  if (m) return m
  m = src.clone()
  const pad = <T>(fill: () => T, given: T[]) => [...given, ...Array.from({ length: MAX - given.length }, fill)]
  m.onBeforeCompile = (sh) => {
    sh.uniforms.cells = {
      value: pad(
        () => new THREE.Vector4(-9, -9, 0, 0),
        list.map(({ cell: [x, y, w = 1], logo }) => new THREE.Vector4(x, y, w, logo ? 1 : 0)),
      ),
    }
    sh.uniforms.inks = {
      value: pad(
        () => new THREE.Color(),
        list.map((p) => new THREE.Color(p.hex)),
      ),
    }
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nuniform vec4 cells[${MAX}]; uniform vec3 inks[${MAX}];`).replace(
      '#include <map_fragment>',
      `#include <map_fragment>
        vec2 at = vMapUv * vec2(8., 4.);
        for (int i = 0; i < ${MAX}; i++) {
          vec4 c = cells[i];
          if (at.x < c.x || at.x >= c.x + c.z || at.y < c.y || at.y >= c.y + 1.) continue;
          // 옷에 찍힌 로고 글자는 남겨요
          if (c.w > .5 && diffuseColor.b > diffuseColor.g * .8 + .02) continue;
          float g = fract(at.y);
          diffuseColor.rgb = mix(mix(inks[i], vec3(1.), .1), inks[i] * .5, g);
          break;
        }`,
    )
  }
  const cells = m.onBeforeCompile
  m.onBeforeCompile = (sh, r) => {
    cells(sh, r)
    soften(sh)
  }
  // 색이 달라도 셰이더는 하나라서, 친구가 들어올 때 새로 준비하느라 멈추지 않아요
  m.customProgramCacheKey = () => 'paint'
  painted.set(key, m)
  return m
}
const tinted = new Map<string, THREE.Material>()
/** 투명한 안경알에 색을 넣어요 */
function tint(src: THREE.Material, hex: string) {
  if (!hex) return src
  let m = tinted.get(hex)
  if (!m) {
    m = src.clone()
    ;(m as THREE.MeshStandardMaterial).color.set(hex)
    m.opacity = 0.5
    tinted.set(hex, m)
  }
  return m
}
const ink = (id: ColorId) => (id ? PALETTE[id].hex : '')

/** 서로 이어진 조각끼리 묶어요. 돌려주는 함수에 점 번호를 넣으면 그 점이 속한 조각 번호가 나와요 */
function islands(geo: THREE.BufferGeometry) {
  const pos = geo.attributes.position
  const ix = geo.index!
  const root = Array.from({ length: pos.count }, (_, i) => i)
  const find = (a: number): number => {
    while (root[a] !== a) a = root[a] = root[root[a]]
    return a
  }
  const same = new Map<string, number>()
  for (let i = 0; i < pos.count; i++) {
    const k = [pos.getX(i), pos.getY(i), pos.getZ(i)].map((v) => v.toFixed(4)).join()
    const j = same.get(k)
    if (j === undefined) same.set(k, i)
    else root[find(i)] = find(j)
  }
  for (let i = 0; i < ix.count; i += 3) {
    root[find(ix.getX(i))] = find(ix.getX(i + 1))
    root[find(ix.getX(i + 1))] = find(ix.getX(i + 2))
  }
  return find
}

/** 요정 귀를 가진 머리. 귀를 떼고 다른 캐릭터의 사람 귀를 달아요 */
const ELF: PersonId[] = ['elfa', 'elfb']
let earGeo: THREE.BufferGeometry | null = null
/** 떨어진 조각 가운데 양옆 귀만 골라요 */
const earOf = (geo: THREE.BufferGeometry) => {
  const pos = geo.attributes.position
  const find = islands(geo)
  const near = new Map<number, number>()
  for (let i = 0; i < pos.count; i++) {
    const r = find(i)
    const y = pos.getY(i)
    near.set(r, y < 1.34 || y > 1.7 || Math.abs(pos.getZ(i)) > 0.1 ? 0 : Math.min(near.get(r) ?? 9, Math.abs(pos.getX(i))))
  }
  return (i: number) => near.get(find(i))! > 0.3
}
const keepOnly = (geo: THREE.BufferGeometry, want: (i: number) => boolean) => {
  const ix = geo.index!
  const keep: number[] = []
  for (let i = 0; i < ix.count; i += 3) if (want(ix.getX(i))) keep.push(ix.getX(i), ix.getX(i + 1), ix.getX(i + 2))
  geo.setIndex(keep)
}
const humanEars = (head: THREE.BufferGeometry) => {
  if (!earGeo) {
    const ear = earOf(head)
    earGeo = head.clone()
    keepOnly(earGeo, ear)
  }
  return earGeo
}

/** 코트 등에 찍힌 번호를 지워요. 등판이 옷감과 같은 색을 쓰게 색상표 자리를 옮겨요 */
function plainCoat(geo: THREE.BufferGeometry) {
  if (geo.userData.tidy) return
  geo.userData.tidy = true
  const { position: pos, uv } = geo.attributes
  for (let i = 0; i < uv.count; i++) {
    if (Math.floor(uv.getX(i) * 8) < 6 || Math.floor(uv.getY(i) * 4) !== 3) continue
    uv.setXY(i, 1.5 / 8, (1 + THREE.MathUtils.clamp(1.379 - 0.942 * pos.getY(i), 0.05, 0.95)) / 4)
  }
  uv.needsUpdate = true
}

/**
 * 옷감과 같은 색상표 칸을 쓰는 벨트와 버클은 옷 색을 따라 바뀌면 안 돼요.
 * 색상표를 한 바퀴 돈 자리로 옮기면 원래 색은 그대로면서 색칠에서만 빠져요
 */
function keepBelt(id: PersonId, geo: THREE.BufferGeometry) {
  if (geo.userData.belt || (id !== 'mina' && id !== 'hiker')) return
  geo.userData.belt = true
  const { position: pos, uv } = geo.attributes
  for (let i = 0; i < uv.count; i++) {
    if (Math.floor(uv.getX(i) * 8) !== 4 || Math.floor(uv.getY(i) * 4) !== 0) continue
    const y = pos.getY(i)
    if (id === 'mina' ? y < 0.68 : y > 0.56) uv.setX(i, uv.getX(i) + 1)
  }
  uv.needsUpdate = true
}

/** 원본 모델에서 어색한 곳을 다듬어요 (한 번만) */
function tidy(id: PersonId, geo: THREE.BufferGeometry) {
  if (geo.userData.tidy) return
  geo.userData.tidy = true
  const pos = geo.attributes.position
  const uv = geo.attributes.uv
  // 모두 같은 사람 귀로. 한쪽에만 달려 있던 링도 떼요 (귀걸이는 따로 골라요)
  if (ELF.includes(id) || id === 'mina') {
    const ear = earOf(geo)
    keepOnly(geo, (i) => !ear(i) || (id === 'mina' && Math.floor(uv.getX(i) * 8) === 0))
  }
  if (id === 'driver') {
    // 턱과 옆머리의 어두운 피부색(수염 자국)을 보통 피부색으로
    for (let i = 0; i < uv.count; i++) if (uv.getX(i) < 0.125 && uv.getY(i) < 0.25) uv.setXY(i, 0.035, 0.05 + (2.2 - pos.getY(i)) * 0.11)
    uv.needsUpdate = true
  }
  if (id === 'witch' && geo.index) {
    // 긴 단발 뒤에 따로 붙어 있는 묶음머리 덩어리를 떼요
    const ix = geo.index
    const find = islands(geo)
    const drop = new Set<number>()
    for (let i = 0; i < pos.count; i++) if (pos.getZ(i) < -0.6) drop.add(find(i))
    const keep: number[] = []
    for (let i = 0; i < ix.count; i += 3) if (!drop.has(find(ix.getX(i)))) keep.push(ix.getX(i), ix.getX(i + 1), ix.getX(i + 2))
    geo.setIndex(keep)
  }
}

/**
 * 파란 머리와 청록 단발 모델에는 캡이 같이 들어 있어요. 떨어진 조각이라 색상표 칸을 보고 머리와 캡으로 나눠요.
 * bare: 앞머리 뭉치까지 뺀 머리 (다른 모자를 쓸 때 뚫고 나오지 않게)
 */
type Part = 'hair' | 'bare' | 'cap'
const parts = new Map<string, THREE.BufferGeometry>()
function split(src: THREE.BufferGeometry, part: Part) {
  const key = `${src.uuid}_${part}`
  let geo = parts.get(key)
  if (geo) return geo
  const [pos, uv, ix] = [src.attributes.position, src.attributes.uv, src.index!]
  const find = islands(src)
  const cap = new Set<number>()
  const low = new Map<number, number>()
  const front = new Map<number, number>()
  for (let i = 0; i < pos.count; i++) {
    const r = find(i)
    if (Math.floor(uv.getY(i) * 4) !== 0 || Math.floor(uv.getX(i) * 8) > 3) cap.add(r)
    low.set(r, Math.min(low.get(r) ?? 9, pos.getY(i)))
    front.set(r, Math.min(front.get(r) ?? 9, pos.getZ(i)))
  }
  const keep: number[] = []
  for (let i = 0; i < ix.count; i += 3) {
    const r = find(ix.getX(i))
    if (cap.has(r) !== (part === 'cap')) continue
    if (part === 'bare' && low.get(r)! > 1.76 && front.get(r)! > 0.34) continue
    keep.push(ix.getX(i), ix.getX(i + 1), ix.getX(i + 2))
  }
  geo = src.clone()
  geo.setIndex(keep)
  if (part === 'bare') {
    // 뒤로 묶은 머리는 모자 아래로 내려 묶어요
    const back = new Set<number>()
    for (let i = 0; i < pos.count; i++) if (!cap.has(find(i)) && pos.getZ(i) < -0.75) back.add(find(i))
    for (let i = 0; i < pos.count; i++) if (back.has(find(i))) geo.attributes.position.setXYZ(i, pos.getX(i), pos.getY(i) - 0.3, pos.getZ(i) + 0.04)
  }
  parts.set(key, geo)
  return geo
}
/** 캡이 같이 들어 있는 모델 */
const HAS_CAP: PersonId[] = ['jun', 'mina']

const loader = new GLTFLoader()
const cache = new Map<string, Promise<{ scene: THREE.Group; animations: THREE.AnimationClip[] }>>()
export function loadGlb(path: string) {
  let p = cache.get(path)
  if (!p) {
    p = loader.loadAsync(`/game3d/${path}.glb`)
    cache.set(path, p)
    p.catch(() => cache.delete(path))
  }
  return p
}

export type ClipName =
  | 'Idle_A'
  | 'Idle_B'
  | 'Walking_A'
  | 'Running_A'
  | 'Waving'
  | 'Cheering'
  | 'Sit_Floor_Down'
  | 'Sit_Floor_Idle'
  | 'Sit_Floor_StandUp'
  | 'Jump_Full_Short'
  | 'Fishing_Cast'
  | 'Fishing_Idle'
  | 'Fishing_Bite'
  | 'Fishing_Struggling'
  | 'Fishing_Catch'
  | 'Hit_A'
  | 'Interact'
  | 'Throw'
  | 'Death_A'
/** 엔딩 영화에서만 쓰는 동작 (scripts/prepare_film_clips.mjs) */
export type FilmClip = 'Dodge_Left' | 'Dodge_Right' | 'Lie_Idle' | 'Push_Ups' | 'Melee_2H_Attack_Spin' | 'Skeletons_Taunt'
const FILM = ['movementadvanced', 'simulation', 'combatmelee', 'special'].map((n) => `film_${n}`)
async function loadClips(film: boolean) {
  const packs = await Promise.all(
    ['anim_general', 'anim_movementbasic', 'anim_simulation', 'film_movementbasic', 'film_tools', 'film_general', ...(film ? FILM : [])].map((n) => loadGlb(`chars/${n}`)),
  )
  return Object.fromEntries(packs.flatMap((p) => p.animations).map((a) => [a.name, a])) as Record<ClipName | FilmClip, THREE.AnimationClip>
}

/** 영화 동작을 캠핑장에서도. 처음 쓸 때 한 번만 불러오고, 그 뒤로는 모두가 함께 써요 */
const moves: Partial<Record<string, THREE.AnimationClip>> = {}
let moving: Promise<void> | null = null
export function loadMoves() {
  moving ??= Promise.all(FILM.map((n) => loadGlb(`chars/${n}`)))
    .then((packs) => void packs.flatMap((p) => p.animations).forEach((a) => (moves[a.name] = a)))
    .catch(() => void (moving = null)) // 신호가 약하면 다음에 다시 불러와요
  return moving
}

/** 얼굴을 부드럽게 다듬은 머리. 머리 모양마다 한 번만 만들어요 */
const softs = new Map<string, ReturnType<typeof softHead>>()
function softened(id: PersonId, src: THREE.BufferGeometry) {
  let s = softs.get(src.uuid)
  if (!s) softs.set(src.uuid, (s = softHead(src, islands(src), { beard: id === 'hiker' })))
  return s
}
/** 속눈썹이 있는 머리 */
const LASH: PersonId[] = ['mina', 'elfa', 'witch']
/** 볼이 통통해진 만큼 안경을 앞으로 */
const forward = new Map<string, THREE.BufferGeometry>()
function pushed(src: THREE.BufferGeometry) {
  let geo = forward.get(src.uuid)
  if (!geo) forward.set(src.uuid, (geo = src.clone().translate(0, 0, 0.018)))
  return geo
}
/** 동작에 어울리는 표정 */
const MOODS: Partial<Record<ClipName | FilmClip, Mood>> = {
  Cheering: 'happy',
  Waving: 'happy',
  Fishing_Catch: 'happy',
  Skeletons_Taunt: 'happy',
  Fishing_Bite: 'wow',
  Hit_A: 'wow',
  Death_A: 'asleep',
  Lie_Idle: 'asleep',
}

/** 저고리 옷본에서 천인 칸 */
const JEOGORI = [
  [1, 2],
  [0, 2],
] as const

export class Person {
  readonly root = new THREE.Group()
  private mixer: THREE.AnimationMixer
  private current?: THREE.AnimationAction
  private name?: ClipName | FilmClip
  private turn = 0
  private face?: Face
  /** 뼈에 매달아 둔 직접 만든 물건: 가방, 보상 모자, 목걸이 */
  private extras: THREE.Object3D[] = []
  private roll = 0
  private pitch = 0
  private bounce = 9
  /** 한복 치마: 서 있을 때 모양과 앉았을 때 퍼진 모양 */
  private skirt?: { stand: THREE.Object3D[]; sit: THREE.Object3D; hips: THREE.Bone; chest: THREE.Bone }

  private constructor(
    private rig: THREE.Object3D,
    private clips: Record<ClipName | FilmClip, THREE.AnimationClip>,
  ) {
    this.root.add(rig)
    this.root.rotation.order = 'YXZ' // 어느 쪽을 보든 몸 기준으로 기울어요
    this.mixer = new THREE.AnimationMixer(rig)
  }

  static async create(look: Look, film = false) {
    const [base, clips] = await Promise.all([loadGlb('chars/driver'), loadClips(film)])
    const rig = clone(base.scene)
    const p = new Person(rig, clips)
    await p.dress(look)
    p.play('Idle_A')
    return p
  }

  /** 옷 갈아입기: 같은 이름의 뼈에 다른 캐릭터의 조각을 붙여요 */
  async dress(look: Look) {
    const c = look.colors
    const at = (id: PersonId) => CELLS[id]
    const dye = (cell: Cell | undefined, color: string, logo = false): Paint[] => (cell && color ? [{ cell, hex: color, logo }] : [])
    // 상의 모델에는 바지 허리 부분이 붙어 있어요. 지금 입은 바지와 같은 색으로 맞춰요
    const [top, bottom] = [topBase(look.top), bottomBase(look.bottom)]
    const madeTop = look.top === 'knit' || look.top === 'hanbok' || look.top === 'durumagi' ? look.top : null
    const hip = top === bottom && !c.bottom ? '' : ink(c.bottom) || at(bottom).pants
    const want: [PersonId, string[], Paint[]][] = [
      [look.head, ['Head'], dye(at(look.head).hair, ink(c.hair))],
      [top, top === 'jun' ? ['Body'] : ['Body', 'ArmLeft', 'ArmRight'], [...dye(at(top).top, ink(c.top)), ...dye(at(top).top2, ink(c.top2)), ...dye(at(top).hip, hip)]],
      [bottom, ['LegLeft', 'LegRight'], [...dye(at(bottom).bottom, ink(c.bottom)), ...dye(at(bottom).bottom2, ink(c.bottom)), ...dye(at(bottom).shoes, ink(c.shoes))]],
    ]
    // 짧은 패딩은 팔도 누빔이에요. 등산 패딩의 소매를 빌려서 같은 색으로 물들여요
    if (look.top === 'jun') want.push(['hiker', ['ArmLeft', 'ArmRight'], [...dye([2, 1], ink(c.top) || PUFFER), ...dye([0, 1], ink(c.top2) || CUFF), ...dye([7, 0], SKIN)]])
    const hatAt = want.length
    const prizeHat = look.hat === 'crown' || look.hat === 'ram' || look.hat === 'fish' ? look.hat : null
    if (look.hat !== 'none' && look.hat !== 'crown' && look.hat !== 'ram' && look.hat !== 'fish' && !isMadeHat(look.hat))
      want.push([look.hat, HAS_CAP.includes(look.hat) ? ['Head'] : ['Hat'], [...dye(at(look.hat).hat, ink(c.hat)), ...dye(at(look.hat).hat2, ink(c.hat2))]])
    if (look.glasses !== 'none' && look.glasses !== 'year')
      want.push([
        look.glasses,
        ['Glasses', 'Glasses_1', 'Glasses_2', 'Sunglasses'],
        [...(GLASS_CELLS[look.glasses]?.frame ?? []).flatMap((f) => dye(f, ink(c.frame))), ...dye(GLASS_CELLS[look.glasses]?.lens, ink(c.lens))],
      ])
    const earAt = ELF.includes(look.head) ? want.push(['driver', ['Head'], []]) - 1 : -1
    if (look.bag === 'hiker') want.push(['hiker', ['Backpack'], dye(at('hiker').bag, ink(c.bag))])
    const turn = ++this.turn
    const sources = await Promise.all(want.map(([id]) => loadGlb(`chars/${id}`)))
    if (turn !== this.turn) return // 그사이 또 갈아입었으면 마지막 것만 입혀요

    const old: THREE.Object3D[] = []
    const bones = new Map<string, THREE.Bone>()
    this.rig.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) old.push(o)
      if ((o as THREE.Bone).isBone) bones.set(o.name, o as THREE.Bone)
    })
    old.forEach((o) => o.removeFromParent())
    this.skirt = undefined
    this.extras.splice(0).forEach((o) => o.removeFromParent())
    want.forEach(([id, parts, paints], i) => {
      sources[i].scene.traverse((o) => {
        const src = o as THREE.SkinnedMesh
        if (!src.isMesh) return
        const part = (src.name.startsWith(PEOPLE[id]) ? src.name : (src.parent?.name ?? '')).slice(PEOPLE[id].length + 1)
        if (!parts.includes(part)) return
        if (!src.isSkinnedMesh) {
          // 선글라스처럼 뼈에 그냥 매달린 물건
          let bone: THREE.Object3D | null = src.parent
          while (bone && !(bone as THREE.Bone).isBone) bone = bone.parent
          const m = src.clone()
          if (part === 'Sunglasses') m.material = paint(src.material as THREE.Material, paints)
          m.position.z += 0.018
          m.castShadow = true
          bones.get(bone?.name ?? 'head')?.add(m)
          return
        }
        if (part === 'Head') tidy(id, src.geometry)
        if (part === 'Body' && id === 'driver') plainCoat(src.geometry)
        if (part === 'Body') keepBelt(id, src.geometry)
        let geo = src.geometry
        const soft = part === 'Head' && i === 0 ? softened(id, geo) : null
        if (soft) geo = soft.geo
        if (part.startsWith('Glasses')) geo = pushed(geo)
        if (i === earAt) geo = humanEars(geo)
        else if (part === 'Head') {
          const two = HAS_CAP.includes(id)
          const isCap = i === hatAt && look.hat === id
          // 원래 짝인 캡이면 머리를 누르지 않아도 딱 맞아요
          const fits = look.hat === 'none' || (look.hat === 'crown' && look.head !== 'elfb') || look.hat === look.head
          if (two) geo = split(geo, isCap ? 'cap' : fits ? 'hair' : 'bare')
          if (!isCap && !fits) geo = underHat(id, geo, look.hat)
        }
        // 두 번째는 상의, 세 번째는 하의예요
        if (i === 2 && look.bottom !== bottom) geo = without(geo, [at('driver').shoes, [4, 2]])
        if (i === 1 && part === 'Body' && madeTop === 'hanbok') geo = without(geo, [at('witch').top2!, at('witch').bottom])
        // 두루마기와 니트는 몸통과 소매를 새로 만들어서, 옷본에서는 손과 바지 허리만 써요
        if (i === 1 && (madeTop === 'durumagi' || madeTop === 'knit')) geo = without(geo, COAT)
        const m = new THREE.SkinnedMesh(
          geo,
          i === 1 && madeTop === 'hanbok'
            ? jeogori(src.material as THREE.Material, {
                part: part === 'Body' ? 'body' : 'arm',
                a: ink(c.top) || DEFAULT_TOP.hanbok[0],
                b: ink(c.top2) || DEFAULT_TOP.hanbok[1],
                cells: JEOGORI,
              })
            : (src.material as THREE.MeshStandardMaterial).map
              ? paint(src.material as THREE.Material, paints)
              : tint(src.material as THREE.Material, ink(c.lens)),
        )
        m.name = src.name
        m.castShadow = true
        m.receiveShadow = true
        m.frustumCulled = false
        m.bind(
          new THREE.Skeleton(
            src.skeleton.bones.map((b) => bones.get(b.name)!),
            src.skeleton.boneInverses,
          ),
          src.bindMatrix,
        )
        m.visible = !(part === 'Body' && madeTop === 'durumagi')
        this.rig.add(m)
        // 직접 만든 물건은 뼈에 매달아요 (차렷 자세 좌표를 그 뼈 기준으로 바꿔서)
        const hang = (name: string, o: THREE.Object3D) => {
          const k = src.skeleton.bones.findIndex((b) => b.name === name)
          o.applyMatrix4(src.skeleton.boneInverses[k])
          bones.get(name)!.add(o)
          this.extras.push(o)
        }
        if (soft) {
          this.face = new Face(id, soft.face, { lash: LASH.includes(id), nose: soft.nose, dark: look.glasses === 'driver' })
          this.face.feel(MOODS[this.name ?? 'Idle_A'] ?? 'calm')
          hang('head', this.face.root)
        }
        if (part === 'Body' && (look.bag === 'cat' || look.bag === 'sheep')) hang('chest', makeBag(look.bag, ink(c.bag)))
        if (part === 'Body' && (look.bag === 'guitar' || look.bag === 'bear')) hang('chest', makeGear(look.bag, ink(c.bag)))
        if (part === 'Body' && look.neck === 'scarf') hang('chest', makeGear('scarf', ink(c.neck)))
        const find = (name: string) => ({ bone: bones.get(name)!, inverse: src.skeleton.boneInverses[src.skeleton.bones.findIndex((b) => b.name === name)] })
        if (part === 'Body' && madeTop === 'knit') this.rig.add(...makeKnit(knitColors(ink(c.top), ink(c.top2)), find))
        if (part === 'Body' && (madeTop === 'hanbok' || madeTop === 'durumagi')) {
          const color = madeTop === 'hanbok' ? ink(c.top2) || DEFAULT_TOP.hanbok[1] : ink(c.top) || DEFAULT_TOP.durumagi[0]
          let stand: THREE.Object3D[]
          if (madeTop === 'hanbok') {
            hang('chest', makeGear('hanbok', ink(c.top), ink(c.top2)))
            stand = makeSkirt('hanbok', color, find)
          } else {
            const robe = makeRobe(robePaint(ink(c.top), ink(c.top2)), find)
            this.rig.add(...robe.upper)
            stand = robe.lower
          }
          const sit = makeSpread(madeTop, color)
          this.rig.add(...stand, sit)
          this.skirt = { stand, sit, hips: bones.get('hips')!, chest: bones.get('chest')! }
        }
        if (i === 2 && (look.bottom === 'ugg' || look.bottom === 'slipper')) {
          const left = part === 'LegLeft'
          const shoe = makeGear(look.bottom, ink(c.shoes), '', left ? 1 : -1)
          shoe.userData.foot = true
          hang(left ? 'footl' : 'footr', shoe)
        }
        if (part === 'Head' && i === 0 && isMadeHat(look.hat)) hang('head', makeGear(look.hat as 'gat', ink(c.hat), ink(c.hat2)))
        if (part === 'Head' && i === 0 && look.glasses === 'year') hang('head', makeGear('year', ink(c.frame)))
        if (part === 'Body' && look.neck === 'camera') hang('chest', makeCamera())
        if (part === 'Head' && i === 0 && look.ear !== 'none') hang('head', makeEarrings(look.ear, ink(c.ear), look.head === 'witch'))
        if (part === 'Head' && i === 0 && prizeHat && id === look.head) hang('head', { crown: makeCrown, ram: makeRamHat, fish: makeFishHat }[prizeHat](ink(c.hat)))
      })
    })
    this.drape()
  }

  /** 동작 하나의 길이(초) */
  lengthOf(name: ClipName | FilmClip) {
    return this.clips[name].duration
  }

  /** 동작의 어느 한 순간에 멈춘 자세 (0~1). 이어지는 그림을 고르게 찍을 때 써요 */
  pose(name: ClipName | FilmClip, at: number) {
    this.mixer.stopAllAction()
    const a = this.mixer.clipAction(this.clips[name]).reset().play()
    a.time = this.clips[name].duration * at
    this.mixer.update(0)
    this.face?.feel(MOODS[name] ?? 'calm')
    this.drape()
    this.current = undefined
    this.name = undefined
  }

  play(name: ClipName | FilmClip, { fade = 0.18, once = false, speed = 1 } = {}) {
    if (this.name === name) {
      if (this.current) this.current.timeScale = speed
      return
    }
    const clip = this.clips[name] ?? moves[name]
    if (!clip) return void loadMoves() // 아직 안 온 동작은 도착하면 시작해요 (매 순간 다시 물어봐요)
    if (this.current) this.current.timeScale = speed
    this.face?.feel(MOODS[name] ?? 'calm')
    const next = this.mixer.clipAction(clip)
    next.reset()
    next.timeScale = speed
    next.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, Infinity)
    next.clampWhenFinished = once
    next.fadeIn(fade).play()
    this.current?.fadeOut(fade)
    this.current = next
    this.name = name
  }

  /** 이동 속도(초당 거리)에 맞는 걸음. 발이 땅에서 미끄러지지 않게 동작 빠르기를 맞춰요 */
  walk(speed: number) {
    const c = THREE.MathUtils.clamp
    if (speed < 3.2) this.play('Walking_A', { speed: c(speed / 1.25, 0.7, 2.1) })
    else this.play('Running_A', { speed: c(speed / 3.6, 0.62, 1.42) })
  }
  /** 방향을 틀면 안쪽으로, 달리면 앞으로 살짝 기울어요. turn은 초당 도는 각도 */
  lean(dt: number, turn: number, speed: number) {
    const k = 1 - Math.exp(-9 * dt)
    const going = Math.min(1, speed / 5)
    this.roll += (THREE.MathUtils.clamp(-turn * 0.045, -0.2, 0.2) * going - this.roll) * k
    this.pitch += (going * 0.07 - this.pitch) * k
    this.root.rotation.z = this.roll
    this.root.rotation.x = this.pitch
  }
  /** 뛰었다가 땅에 닿을 때 */
  land() {
    this.bounce = 0
  }

  update(dt: number) {
    this.mixer.update(dt)
    if (this.bounce < 0.45) {
      this.bounce += dt
      const v = Math.max(0, 1 - this.bounce / 0.45)
      const squash = Math.sin(this.bounce * 22) * 0.13 * v
      this.rig.scale.set(1 + squash * 0.6, 1 - squash, 1 + squash * 0.6)
    } else if (this.rig.scale.y !== 1) this.rig.scale.setScalar(1)
    this.face?.tick(dt)
    this.drape()
  }

  /** 양을 타고 앉을 때는 치마를 바닥에 펴지 않아요 */
  riding = false
  /** 엉덩이가 바닥 가까이 내려오면 치마를 퍼진 모양으로 바꾸고, 치마에 덮인 다리는 숨겨요 */
  private a = new THREE.Vector3()
  private b = new THREE.Vector3()
  private drape() {
    if (!this.skirt) return
    const { stand, sit, hips, chest } = this.skirt
    const up = chest.getWorldPosition(this.a).y - hips.getWorldPosition(this.b).y
    const down = !this.riding && hips.position.y < 0.26 && up > 0.35 // 누워 있을 때는 빼요
    if (down !== sit.visible) {
      sit.visible = down
      for (const s of stand) s.visible = !down
      for (const o of this.rig.children) if (/Leg(Left|Right)$/.test(o.name)) o.visible = !down
      for (const o of this.extras) if (o.userData.foot) o.visible = !down
    }
    if (down) sit.position.set(hips.position.x, 0, hips.position.z)
  }

  /** 손에 물건을 쥐여 줄 때 써요 */
  bone(name: string) {
    return this.rig.getObjectByName(name)
  }
}
