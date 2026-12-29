import * as THREE from 'three'
import { BODY_FONT, TITLE_FONT } from '@/config/fonts'
import type { Wish } from './bell'
import { LAMP_NEW, heatAt, readFish, readLamp, readRoast, type FishNews, type Lamp, type RoastNews } from '@/game/together'
import { SkyLanterns } from './lanterns'
import { Sparkler } from './sparkler'
import { gameStore, type WindowId } from '@/game/store'
import { SPOTS, type SpotId } from '@/game/spots'
import type { Look } from '@/characters/look'
import type { Motion } from '@/room/live'
import { fishing, type Kind } from '@/game/fishing'
import { party } from '@/party/engine'
import { scene3d } from '@/game/scene3d'
import { buildCamp } from './camp'
import { Angler } from './fishing'
import { CLOSEUP, Scroll, Skewer } from './places'
import { ALL_WORDS, readBrag } from '@/game/brag'
import { bragCard, chatBubble, readyFonts } from './bubble'
import { label } from './label'
import { LookAround } from './lookAround'
import { Person, loadMoves, type ClipName, type FilmClip } from './people'
import { emoteInfo, type Emote } from '@/game/emotes'

/** 1초에 움직이는 거리: 평소에는 걷고, 달리기를 켜면 달려요 */
const [WALK, RUN] = [2.6, 5.2]
const REACH = 1.9

/** 접속하지 않은 친구들이 쉬는 자리. 게임을 켜면 여기서 일어나 직접 걸어 다녀요 */
const SEATS: { x: number; z: number; rot: number; clip: ClipName }[] = [
  { x: -2.9, z: 2.2, rot: 2.2, clip: 'Sit_Floor_Idle' },
  { x: -4.6, z: 1, rot: 1.6, clip: 'Waving' },
  { x: 5.6, z: -3.9, rot: 2.6, clip: 'Cheering' },
  { x: -2.4, z: -3.2, rot: 0.6, clip: 'Idle_B' },
  { x: -1.6, z: 10.2, rot: 0.6, clip: 'Waving' },
  { x: 15.4, z: 5.3, rot: 0.4, clip: 'Idle_A' },
  { x: 3.8, z: -5.6, rot: 0.3, clip: 'Idle_B' },
]
export type Friend = { id: string; nickname: string; look: Look }

/** 손폭죽 하나가 타는 시간 (초) */
const SPARK_TIME = 9
/** 꾸미러 갔다 와도 있던 자리에서 이어가요 */
let lastSpot: [number, number] | null = null
/** 친구에게 보낸 이름을 몸짓으로. 춤은 왼쪽과 오른쪽 스텝을 번갈아 밟아요 */
const clipOf = (e: string, t: number): ClipName | FilmClip => {
  if (e === 'Dance') return t % 0.86 < 0.43 ? 'Dodge_Left' : 'Dodge_Right'
  if (e === 'Sparkler' || e === 'Lamp') return 'Cheering'
  if (e === 'Bell' || e === 'Count') return 'Idle_A'
  return e as ClipName
}
/** 동작에 맞는 이름표 높이 */
const tagUp = (e?: string | null) => emoteInfo(e)?.tag ?? 2.95

/** 낚시와 마시멜로 자리. 먼저 온 친구를 피해 옆자리에 서요 */
type Seat = [x: number, z: number]
// 물가에 가까운 자리는 물이 얕아 보여서 나중에, 선착장 끝은 풍등 자리라서 맨 나중에
const FISH_SEATS: Seat[] = [18.2, 20.3, 16.1, 22.4, 24.2].map((x) => [x, 5.25])
// 종 뒤쪽에 비스듬히 줄지어 서서, 카메라 앞을 막지 않아요
const LAMP_SEATS: Seat[] = [
  [22.2, 6.3],
  [20.1, 6.3],
  [24.1, 6.3],
  [18, 6.3],
]
// 카운트다운은 광장에 나란히 서서 같이 봐요
const COUNT_SEATS: Seat[] = [
  [0.3, 12.6],
  [2.1, 12.8],
  [-1.5, 12.8],
  [3.8, 13.3],
  [-3.2, 13.3],
]
const BELL_SEATS: Seat[] = [
  [5.6, 13.5],
  [4.7, 14.35],
  [3.8, 15.2],
  [6.1, 12.5],
]
// 모닥불 뒤에 부채꼴로. 모두 불과 카메라를 봐요
const FIRE_SEATS: Seat[] = [
  [2, -1.85],
  [-2, -1.85],
  [3.2, -0.1],
  [-3.2, -0.1],
  [0, -2.9],
]
export type Stage = { scene: THREE.Scene; camera: THREE.PerspectiveCamera; /** 카메라가 보는 곳 */ look: THREE.Vector3; update: (dt: number) => void }
export type World = {
  dispose: () => void
  emote: (c: Emote) => void
  /** 동작을 미리 불러와서 고르자마자 하게 해요 */
  warmUp: () => void
  setFriends: (list: Friend[], myId: string) => void
  /** 지금 내 위치와 움직임 (친구들에게 보낼 것) */
  mine: () => Motion
  /** 친구가 움직였어요. 아직 모르는 친구면 false */
  friendMoved: (id: string, m: Motion) => boolean
  friendLeft: (id: string) => void
  jump: (id?: string) => void
  /** 머리 위 말풍선. id가 없으면 나 */
  say: (text: string, id?: string) => void
  /** 옆 친구의 낚시나 마시멜로 상황 */
  friendDoing: (id: string, act: 'fish' | 'roast' | 'lamp', text: string) => void
  /** 들고 있던 풍등 날리기 */
  flyLamp: (l: Lamp) => void
  /** 제야의 종 치기 */
  ring: () => void
  setWishes: (list: Wish[]) => void
  /** 축하 폭죽 */
  boom: () => void
  /** 퀘스트 진행: 내 복주머니(0~1), 모두 채운 친구들, 황금 양 */
  setQuests: (q: { pouches: number[]; stars: string[]; me?: string; golden: boolean }) => void
  /** 선착장 간판에 걸 오늘의 월척 */
  setTrophy: (top: { nickname: string; kind: Kind; cm: number } | null) => void
  /** 미니게임 무대. 있으면 캠프 대신 무대를 그려요 */
  setStage: (s: Stage | null) => void
  /** 미니맵에 그릴 위치들 */
  map: () => { me: [number, number]; friends: [number, number][] }
}

export async function createWorld(el: HTMLElement, name: string, look: Look): Promise<World> {
  const coarse = matchMedia('(pointer: coarse)').matches
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
  /** 또렷함: 화면 점 하나에 그리는 점의 수. 아이폰처럼 점이 촘촘한 폰은 더 또렷하게 */
  const sharp = Math.min(devicePixelRatio, coarse && devicePixelRatio >= 3 ? 2 : 1.75)
  renderer.setPixelRatio(sharp)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap
  // 고른 색이 탁해지지 않고 그대로 보이는 방식
  renderer.toneMapping = THREE.NeutralToneMapping
  renderer.toneMappingExposure = 1.08
  el.append(renderer.domElement)
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(42, 1, 0.5, 260)
  const fit = () => {
    renderer.setSize(el.clientWidth, el.clientHeight)
    camera.aspect = el.clientWidth / Math.max(1, el.clientHeight)
    camera.updateProjectionMatrix()
  }
  fit()
  const size = new ResizeObserver(fit)
  size.observe(el)

  await document.fonts.load(`700 44px ${BODY_FONT}`).catch(() => {})
  await document.fonts.load(`104px ${TITLE_FONT}`).catch(() => {})
  void readyFonts(ALL_WORDS)
  const [camp, me] = await Promise.all([buildCamp(scene, { phone: coarse }), Person.create(look)])

  scene.add(me.root)
  if (lastSpot && camp.canStand(...lastSpot)) me.root.position.set(lastSpot[0], camp.heightAt(...lastSpot), lastSpot[1])
  else me.root.position.set(0.6, 0, 5.4)
  let myTag = label(name, { bg: '#ffc55c', fg: '#3a2208' })
  scene.add(myTag)
  const halo = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.74, 40), new THREE.MeshBasicMaterial({ color: '#ffc55c', transparent: true, opacity: 0.9, depthWrite: false }))
  halo.rotation.x = -Math.PI / 2
  scene.add(halo)

  // 친구들: 서버 멤버 목록이 바뀌면 들어오고 나가요
  type Buddy = {
    rod?: Angler
    stick?: Skewer
    spark?: Sparkler
    fish?: FishNews
    roast?: RoastNews & { at: number }
    /** 풍등을 날려서 빈손인지 */
    flew?: boolean
    air?: number
    hop?: number
    key: string
    seat: number
    nickname: string
    person?: Person
    tag?: THREE.Sprite
    tagLive?: string
    heading: number
    gone?: boolean
  }
  const friends = new Map<string, Buddy>()
  /** 지금 접속해 있는 친구들의 마지막 소식과 받은 시각 */
  const live = new Map<string, { m: Motion; at: number }>()

  /** 통통 뛰기: 0.72초 동안 떠 있어요 */
  const AIR = 0.72
  const lift = (air: number) => (air > 0 ? 4.6 * (air / AIR) * (1 - air / AIR) : 0) * 1.15
  const hop = (p: Person) => p.play('Jump_Full_Short', { fade: 0.06, once: true, speed: 1.55 })
  const bubbles = new Map<string, { sprite: THREE.Sprite; from: number; until: number }>()
  const dropBubble = (key: string) => {
    const b = bubbles.get(key)
    if (!b) return
    scene.remove(b.sprite)
    b.sprite.material.map?.dispose()
    b.sprite.material.dispose()
    bubbles.delete(key)
  }

  const lamps = new SkyLanterns(scene, camp.glowMap)
  const PLAIN: Lamp = { color: 0, text: '2027' }
  let stars = new Set<string>()
  const tagFor = (f: Buddy, on: boolean) => {
    const id = [...friends].find(([, x]) => x === f)?.[0] ?? ''
    const gold = on && stars.has(id)
    const kind = `${on}${gold}`
    if (f.tag && f.tagLive === kind) return
    if (f.tag) {
      scene.remove(f.tag)
      f.tag.material.map?.dispose()
      f.tag.material.dispose()
    }
    const at = f.tag?.position
    f.tagLive = kind
    f.tag = label(on ? f.nickname : `${f.nickname} · 쉬는 중`, on ? { bg: '#8fe3c0', fg: '#123326', size: 0.5, gold } : { bg: 'rgba(58,37,24,0.85)', fg: '#ead9bd', size: 0.42 })
    if (at) f.tag.position.copy(at)
    scene.add(f.tag)
  }
  /** 자리에 앉혀요 (접속하지 않았을 때) */
  const putAway = (f: Buddy) => {
    f.rod?.dispose()
    f.rod = undefined
    f.stick?.dispose()
    f.stick = undefined
    f.spark?.dispose()
    f.spark = f.fish = f.roast = undefined
  }
  const sitDown = (f: Buddy) => {
    if (!f.person) return
    putAway(f)
    const s = SEATS[f.seat]
    const sit = s.clip === 'Sit_Floor_Idle'
    f.person.root.position.set(s.x, camp.heightAt(s.x, s.z) + (sit ? 0.08 : 0), s.z)
    f.heading = f.person.root.rotation.y = s.rot
    f.person.play(s.clip)
    tagFor(f, false)
    f.tag!.position.set(s.x, f.person.root.position.y + (sit ? 2.1 : 2.95), s.z)
  }
  let myId = ''
  const setFriends = (list: Friend[], me: string) => {
    myId = me
    const seats = list.slice(0, SEATS.length)
    for (const [id, f] of friends) {
      if (seats.some((m, i) => m.id === id && f.key === JSON.stringify([m, i]))) continue
      f.gone = true
      putAway(f)
      if (f.person) scene.remove(f.person.root)
      if (f.tag) scene.remove(f.tag)
      friends.delete(id)
    }
    seats.forEach((m, i) => {
      if (friends.has(m.id)) return
      const entry: Buddy = { key: JSON.stringify([m, i]), seat: i, nickname: m.nickname, heading: 0 }
      friends.set(m.id, entry)
      Person.create(m.look)
        .then((p) => {
          if (entry.gone || dead) return
          entry.person = p
          sitDown(entry)
          const now = live.get(m.id)
          if (now) standUp(entry, now.m)
          scene.add(p.root)
        })
        .catch((e) => {
          console.warn('친구 캐릭터를 못 불러왔어요', e)
          if (friends.get(m.id) === entry) friends.delete(m.id)
        })
    })
  }
  /** 접속한 친구를 보내온 자리에 바로 세워요 */
  const standUp = (f: Buddy, m: Motion) => {
    if (!f.person) return
    f.person.root.position.set(m.x, camp.heightAt(m.x, m.z), m.z)
    f.heading = m.h
    tagFor(f, true)
  }
  const friendMoved = (id: string, m: Motion) => {
    const fresh = !live.has(id)
    live.set(id, { m, at: performance.now() })
    const f = friends.get(id)
    if (f && fresh) standUp(f, m)
    return !!f
  }
  const friendLeft = (id: string) => {
    live.delete(id)
    const f = friends.get(id)
    if (f) sitDown(f)
  }
  /** 마지막 소식에서 이어 걷게 하고, 실제 자리와 어긋난 만큼 부드럽게 맞춰요 */
  const moveFriends = (dt: number) => {
    const now = performance.now()
    friends.forEach((f, id) => {
      const p = f.person
      if (!p) return
      const l = live.get(id)
      if (l) {
        const { m } = l
        const age = Math.min(2.2, (now - l.at) / 1000)
        let tx = m.x + m.vx * age
        let tz = m.z + m.vz * age
        if ((m.vx || m.vz) && !camp.canStand(tx, tz)) [tx, tz] = camp.canStand(m.x, m.z) ? lastFree(m, age) : [m.x, m.z]
        const at = p.root.position
        at.y -= f.hop ?? 0
        if (f.air && f.air <= dt) f.person?.land()
        f.air = Math.max(0, (f.air ?? 0) - dt)
        f.hop = lift(f.air)
        const dx = tx - at.x
        const dz = tz - at.z
        const gap = Math.hypot(dx, dz)
        const speed = Math.hypot(m.vx, m.vz)
        if (gap > 7) at.set(tx, at.y, tz)
        else {
          const step = Math.min(gap, Math.max(gap * (1 - Math.exp(-9 * dt)), Math.min(gap, 1.2 * dt)))
          if (gap > 0.001) at.set(at.x + (dx / gap) * step, at.y, at.z + (dz / gap) * step)
        }
        const walking = speed > 0.2 || gap > 0.25
        const want = speed > 0.2 ? Math.atan2(m.vx, m.vz) : gap > 0.4 ? Math.atan2(dx, dz) : m.h
        const d = Math.atan2(Math.sin(want - f.heading), Math.cos(want - f.heading))
        const spun = d * (1 - Math.exp(-12 * dt))
        f.heading += spun
        p.root.rotation.y = f.heading
        p.lean(dt, spun / Math.max(dt, 0.001), walking ? speed : 0)
        if (f.air > 0) hop(p)
        else if (walking) p.walk(gap > 1.2 ? RUN : Math.max(speed, 0.8))
        else if (m.e === 'Roasting') p.play(f.roast?.state === 'done' && f.roast.heat >= 0.55 && f.roast.heat < 0.8 ? 'Cheering' : 'Fishing_Idle')
        else if (m.e !== 'Fishing_Idle') p.play(m.e ? clipOf(m.e, t) : 'Idle_A') // 낚시 동작은 낚싯대가 맡아요
        at.y += (camp.heightAt(at.x, at.z) - at.y) * Math.min(1, dt * 12)
        at.y += f.hop
        // 낚시하는 친구는 낚싯대를 들고 있어요
        if (m.e === 'Fishing_Idle' && !walking) {
          f.rod ??= new Angler(scene, p)
          f.rod.aim(at.x, at.z, Math.PI)
          f.rod.set(f.fish?.step ?? 'wait', { wait: 6, kind: f.fish?.kind, cm: f.fish?.cm })
          f.rod.open(f.fish?.loot ?? null)
        } else if (m.e === 'Roasting' && !walking) f.stick ??= new Skewer(scene, p)
        else if (m.e === 'Sparkler') f.spark ??= new Sparkler(scene, p)
        else putAway(f)
        f.tag?.position.set(at.x, at.y + (walking ? 2.95 : tagUp(m.e)), at.z)
      }
      p.update(dt)
      if (f.tag) f.tag.visible = !place || (live.has(id) && p.root.visible) // 다가간 장면에서는 쉬는 친구 이름표를 숨겨요
      f.rod?.update(dt, t)
      if (f.stick) {
        const r = f.roast
        f.stick.update(dt, t, !r ? 0.35 : r.state === 'roasting' ? heatAt((now - r.at) / 1000, r.speed) : r.state === 'ready' ? 0 : r.heat, r?.state ?? 'roasting')
      }
      f.spark?.update(dt, t)
    })
  }
  /** 나무나 물에 닿기 바로 전 자리 */
  const lastFree = (m: Motion, age: number): [number, number] => {
    let [x, z] = [m.x, m.z]
    for (let a = 0.05; a < age; a += 0.05) {
      if (!camp.canStand(m.x + m.vx * a, m.z + m.vz * a)) break
      ;[x, z] = [m.x + m.vx * a, m.z + m.vz * a]
    }
    return [x, z]
  }

  // 스팟: 바닥 원이 실제 반응 범위예요
  const marks = SPOTS.map((s) => {
    const y = camp.heightAt(s.x, s.z) + 0.05
    const disc = new THREE.Mesh(new THREE.CircleGeometry(REACH, 48), new THREE.MeshBasicMaterial({ color: '#cbb8ff', transparent: true, opacity: 0.16, depthWrite: false }))
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(REACH - 0.1, REACH, 56),
      new THREE.MeshBasicMaterial({ color: '#efe6ff', transparent: true, opacity: 0.75, depthWrite: false }),
    )
    disc.rotation.x = ring.rotation.x = -Math.PI / 2
    disc.position.set(s.x, y, s.z)
    ring.position.set(s.x, y + 0.01, s.z)
    const far = label(s.title, { bg: 'rgba(58,37,24,0.9)', fg: '#fff3dc', size: 0.48 })
    const near = label(coarse ? s.prompt : `F · ${s.prompt}`, { bg: '#ffc55c', fg: '#3a2208', size: 0.52 })
    far.position.set(s.x, 3.7, s.z)
    near.position.set(s.x, 3.9, s.z)
    near.visible = false
    scene.add(disc, ring, far, near)
    return { ...s, disc, ring, far, near }
  })

  // ---------- 조작 ----------
  const keys = new Set<string>()
  const typing = (e: KeyboardEvent) => /INPUT|TEXTAREA/.test((e.target as HTMLElement)?.tagName ?? '')
  const down = (e: KeyboardEvent) => {
    if (typing(e)) return
    // 창이 떠 있을 때 버튼을 엔터로 누를 수 있게 비켜줘요
    if (gameStore.getState().openSpot && (e.target as HTMLElement)?.tagName === 'BUTTON' && (e.code === 'Space' || e.code === 'Enter')) return
    keys.add(e.code)
    if (e.repeat) return
    if (e.code === 'KeyF' || e.code === 'KeyE' || e.code === 'Enter') {
      e.preventDefault()
      gameStore.getState().pressA()
    }
    if (e.code === 'Space') {
      e.preventDefault()
      gameStore.getState().jump()
    }
    if (e.code === 'Escape' || e.code === 'KeyX') gameStore.getState().pressB()
  }
  const up = (e: KeyboardEvent) => keys.delete(e.code)
  const blur = () => keys.clear()
  window.addEventListener('keydown', down)
  window.addEventListener('keyup', up)
  window.addEventListener('blur', blur)
  const around = new LookAround(renderer.domElement, () => !!stage || gameStore.getState().stageClear)

  // 내 낚싯대. 낚시터에서만 보여요
  const rod = new Angler(scene, me)
  const skewer = new Skewer(scene, me)
  const scroll = new Scroll()
  scene.add(scroll.root)
  const holySheep = camp.statue.getObjectByName('sheep')!
  const fluff = (holySheep.children[0] as THREE.Mesh).material as THREE.MeshStandardMaterial
  const fill = [0, 0, 0]
  let golden = 0
  let wantGold = 0
  let petted = 9
  let angling = false
  let zoom = 0
  const eye2 = new THREE.Vector3()
  const aim2 = new THREE.Vector3()

  let stage: Stage | null = null
  let dead = false
  let emoting: Emote | null = null
  /** 동작을 시작하고 지난 시간 (초) */
  let emoted = 0
  let mySpark: Sparkler | null = null
  /** 손폭죽이 남은 시간 (초). 들고 걸어 다닐 수 있어요 */
  let sparkLeft = 0
  /** 내 이름표 높이 */
  let tall = 2.95
  let seat: Seat | null = null
  let pace = 1
  let vx = 0
  let vz = 0
  let view = 0
  let air = 0
  let up0 = 0
  let heading = Math.PI
  let faced = heading
  me.root.rotation.y = heading
  const look3 = new THREE.Vector3(me.root.position.x, 1.9, me.root.position.z - 1.2)
  const eye = new THREE.Vector3()
  let last = performance.now()
  let t = 0
  const pos = me.root.position

  // 느린 폰이면 스스로 낮춰요. 화면이 뿌예지는 해상도는 조금만 낮춰요
  let res = sharp
  const resolution = (k: number) => {
    let old = res
    return {
      down: () => {
        old = res
        renderer.setPixelRatio((res = Math.max(1, sharp * k)))
      },
      up: () => renderer.setPixelRatio((res = old)),
    }
  }
  const STEPS = [
    { down: () => camp.thin(true), up: () => camp.thin(false) },
    resolution(0.8),
    { down: () => (camp.sun.castShadow = false), up: () => (camp.sun.castShadow = true) },
    resolution(0.62),
  ]
  let slow = 0
  let frames = 0
  let next = 0
  let tried = -1
  let before = 0
  let settled = false
  const ease = (ms: number) => {
    slow = frames++ ? slow * 0.97 + ms * 0.03 : ms
    if (settled || t < 5 || frames < 120) return
    if (tried >= 0) {
      const helped = slow < before * 0.93
      if (!helped) STEPS[tried].up()
      tried = -1
      // 저전력 모드의 아이폰은 폰이 빨라도 1초에 30번만 그려요. 낮춰도 그대로면 폰이 느린 게 아니라서 그만둬요
      if (!helped && slow < 45) return void (settled = true)
    }
    if (slow < 30 || next === STEPS.length) return
    before = slow
    tried = next++
    STEPS[tried].down()
    frames = 0
  }

  // 그림자는 두 번에 한 번만 다시 그려요. 폰이 하는 일의 3분의 1이 그림자라서 발열이 많이 줄어요
  renderer.shadowMap.autoUpdate = false
  let beat = 0
  const frame = () => {
    const now = performance.now()
    // 1초에 120번 그리는 폰에서도 60번만 그려요. 눈에는 거의 같고 배터리와 발열은 절반이에요
    if (now - last < 10) return
    renderer.shadowMap.needsUpdate = !!stage || beat++ % 2 === 0 || now - last > 25
    const dt = Math.min(0.05, (now - last) / 1000)
    // 느린 폰에서는 실제로 더 천천히 걸어요. 친구들에게도 그 속도로 알려줘요.
    pace = dt / Math.max(0.001, (now - last) / 1000)
    if (now - last < 400) ease(now - last)
    last = now
    // 앨범이나 영화가 화면을 다 가리면 배터리를 아껴요
    if (['album', 'movie'].includes(gameStore.getState().openSpot ?? '')) return void (vx = vz = 0)
    if (stage) {
      vx = vz = 0
      stage.camera.aspect = camera.aspect
      stage.camera.updateProjectionMatrix()
      stage.update(dt)
      return renderer.render(stage.scene, stage.camera)
    }
    tick(dt)
    renderer.render(scene, camera)
  }
  /** 스팟을 열면 그 자리로 다가가요. 낚시는 선착장 끝에 서서 호수를 봐요 */
  const aim3 = new THREE.Vector3()
  const [toEye, toAim] = [new THREE.Vector3(), new THREE.Vector3()]
  /** 같은 일을 하고 있는 친구들 */
  const doing = (e: string) => [...live].filter(([id, l]) => l.m.e === e && friends.has(id))
  const pickSeat = (e: string, seats: Seat[]): Seat => {
    const taken = doing(e)
    const free = seats.filter(([x, z]) => !taken.some(([, l]) => Math.hypot(l.m.x - x, l.m.z - z) < 1.1))
    return free[0] ?? seats[Math.floor(Math.random() * seats.length)]
  }
  /** 둘이 동시에 같은 자리를 골랐으면 한 명만 옮겨요 */
  const keepSeat = (e: string, seats: Seat[]) => {
    const clash = seat && doing(e).some(([id, l]) => id < myId && Math.hypot(l.m.x - seat![0], l.m.z - seat![1]) < 0.6)
    if (!seat || clash) seat = pickSeat(e, seats)
    return seat
  }
  let cut = false
  let place: SpotId | null = null
  let since = 0
  /** 구경하는 친구가 카메라와 나 사이에 있거나 내 자리에 겹쳐 있으면 내 화면에서만 잠깐 숨겨요 */
  const mates: Partial<Record<SpotId, string>> = { fish: 'Fishing_Idle', fire: 'Roasting', bell: 'Bell', info: 'Count', gate: 'Lamp' }
  /** 혼자만의 자리. 다른 친구는 보이지 않아요 */
  const alone: SpotId[] = ['photo', 'tent']
  const hideInFront = () => {
    const { wishing } = scene3d.getState()
    const [ex, ez] = [eye2.x, eye2.z]
    const [dx, dz] = [pos.x - ex, pos.z - ez]
    const long = Math.max(0.01, dx * dx + dz * dz)
    friends.forEach((f, id) => {
      if (!f.person) return
      const at = f.person.root.position
      const e = live.get(id)?.m.e
      const same = !!e && e === mates[place!]
      const v = THREE.MathUtils.clamp(((at.x - ex) * dx + (at.z - ez) * dz) / long, 0, 1)
      const off = Math.hypot(at.x - ex - dx * v, at.z - ez - dz * v)
      const wide = 1.3 + 1.7 * (1 - v) // 카메라에 가까울수록 크게 보여서 더 넓게
      // 소원을 적을 때는 소원 줄이 보이게 모두 비켜요
      f.person.root.visible = !wishing && !alone.includes(place!) && (same || off > wide)
    })
    me.root.visible = !wishing
  }
  /** 내가 풍등을 날린 뒤 지난 시간 */
  let flown = 99
  /** 내가 종을 친 뒤 지난 시간 */
  let struck = 99
  const closeUp = (dt: number, open: WindowId | null) => {
    const next = open === 'fish' || (open && open in CLOSEUP) ? (open as SpotId) : null
    if (next !== place) {
      const from = place
      place = next
      since = 0
      seat = null
      if (next) {
        keys.clear() // 걷다가 들어왔으면 끝난 뒤에 그쪽으로 계속 걷지 않게
        emoting = null
        sparkLeft = 0
      }
      angling = next === 'fish'
      rod.show(angling)
      skewer.show(next === 'fire')
      camp.trophy.root.visible = next !== 'fish' // 호수 쪽에서는 간판 뒷면이 보여요
      camp.sign.visible = next !== 'fire' && next !== 'tent' // 표지판이 모닥불과 카라반을 가려요
      if (angling) fishing.setState({ step: 'ready' })
      if (next === 'fire') scene3d.setState({ heat: 0, roast: 'ready' })
      if (from && !emoting) me.play('Idle_A')
      // 카메라가 사람들을 뚫고 날아가지 않게, 화면을 살짝 깜빡이고 바로 옮겨요
      cut = true
      around.reset(next ? 'place' : 'walk')
      zoom = next ? 1 : 0
      renderer.domElement.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 420, easing: 'ease-out' })
      if (!next) {
        friends.forEach((f) => f.person && (f.person.root.visible = true))
        me.root.visible = true
        look3.set(pos.x, 1.9, pos.z - 1.2)
      }
    }
    since += dt
    struck += dt
    flown += dt
    zoom += ((place ? 1 : 0) - zoom) * (1 - Math.exp(-4 * dt))
    if (!place) return
    let face = Math.PI
    let [sx, sz] = [pos.x, pos.z]
    if (place === 'fish') {
      ;[sx, sz] = keepSeat('Fishing_Idle', FISH_SEATS)
      // 호수 위에서 선착장을 봐요. 나란히 선 모두의 얼굴과 물고기가 같이 보여요
      const xs = [sx, ...doing('Fishing_Idle').map(([, l]) => l.m.x)]
      const mid = (Math.min(...xs) + Math.max(...xs)) / 2
      const f = fishing.getState()
      const got = f.step === 'got'
      if (f.step === 'ready' || f.step === 'cast') rod.aim(pos.x, 5.25, Math.PI)
      rod.set(f.step, f)
      rod.open(f.loot)
      if (got) {
        toEye.set(pos.x - 0.35, 2.5, -2.4)
        toAim.set(pos.x - 0.35, 1.5, 5.2)
      } else {
        // 찌와 물고기 그림자가 화면 가운데쯤 오게 내려다봐요
        toEye.set(mid - 0.2, 4.7, -7.2)
        toAim.set(mid - 0.1, 0.65, 1.2)
      }
    } else {
      const c = CLOSEUP[place]!
      ;[sx, sz, face] = [c.x, c.z, c.face]
      toAim.set(...c.look)
      toEye
        .set(...c.eye)
        .sub(toAim)
        .multiplyScalar(1.16)
        .add(toAim)
      const { roast, heat, sealing, wishing } = scene3d.getState()
      if (place === 'fire') {
        ;[sx, sz] = keepSeat('Roasting', FIRE_SEATS)
        face = Math.atan2(-sx, -sz)
        const done = roast === 'done'
        me.play(done && heat >= 0.55 && heat < 0.8 ? 'Cheering' : 'Fishing_Idle')
        // 혼자면 내 쪽을, 같이 있으면 가운데를 봐요
        const solo = !doing('Roasting').length
        if (solo || done) {
          const k = solo ? 0.5 : 0.3
          toEye.set(sx * k, 2.6, done ? 5.2 : 6.2)
          toAim.set(sx * k, 1.35, -1.8)
        }
        if (done) face = Math.atan2(toEye.x - sx, toEye.z - sz)
      } else if (place === 'bell') {
        ;[sx, sz] = keepSeat('Bell', BELL_SEATS)
        // 종을 보면서 얼굴도 조금 보이게
        face = Math.atan2(8.7 - sx, 13 - sz + (struck < 0.75 ? 0 : 1.6))
        // 소원을 적을 때는 소원 줄로 다가가요 (오른쪽은 글 쓰는 창이 가려요)
        if (wishing) {
          toEye.set(5.2, 2.05, 15.6)
          toAim.set(6.55, 1.72, 10.7)
        }
        me.play(struck < 0.75 ? 'Interact' : struck < 3.4 ? 'Cheering' : 'Idle_A')
      } else if (place === 'photo') me.play(sealing ? 'Cheering' : since < 3 ? 'Waving' : 'Idle_A')
      else if (place === 'info') {
        ;[sx, sz] = keepSeat('Count', COUNT_SEATS)
        me.play(since < 3 ? 'Waving' : 'Idle_A')
      } else if (place === 'gate') {
        ;[sx, sz] = keepSeat('Lamp', LAMP_SEATS)
        const xs = [sx, ...doing('Lamp').map(([, l]) => l.m.x)]
        const mid = (Math.min(...xs) + Math.max(...xs)) / 2
        // 날리면 풍등을 따라 하늘을 올려다봤다가 돌아와요
        const up = flown < 6 ? Math.sin((flown / 6) * Math.PI) * 5 : 0
        // 왼쪽 아래는 글 적는 창이라 사람들이 오른쪽에 오게 해요
        toEye.set(mid + 1.1, 2.3, -5)
        toAim.set(mid + 1.1, 2.6 + up, 6)
        me.play(scene3d.getState().holding || flown < 2.4 ? 'Cheering' : flown < 7 ? 'Waving' : 'Idle_A', { speed: flown < 2.4 ? 1 : 0.6 })
      } else me.play('Idle_A')
    }
    if (cut) {
      // 새 자리와 카메라로 한 번에
      pos.set(sx, pos.y, sz)
      heading = face
      eye2.copy(toEye)
      aim3.copy(toAim)
      cut = false
    }
    hideInFront()
    pos.x += (sx - pos.x) * Math.min(1, dt * 8)
    pos.z += (sz - pos.z) * Math.min(1, dt * 8)
    const d = Math.atan2(Math.sin(face - heading), Math.cos(face - heading))
    heading += d * (1 - Math.exp(-7 * dt))
    const k = zoom < 0.15 ? 1 : 1 - Math.exp(-3.5 * dt)
    eye2.lerp(toEye, k)
    aim3.lerp(toAim, k)
  }
  const tick = (dt: number) => {
    t += dt
    const st = gameStore.getState()
    let { x, y } = st.stick
    const k = (...c: string[]) => (c.some((v) => keys.has(v)) ? 1 : 0)
    const kx = k('ArrowRight', 'KeyD') - k('ArrowLeft', 'KeyA')
    const ky = k('ArrowDown', 'KeyS') - k('ArrowUp', 'KeyW')
    if (kx || ky) [x, y] = [kx, ky]
    if (st.openSpot || st.stageClear) x = y = 0
    // 대각선 없이 상하좌우로만 (더 많이 기운 쪽)
    if (Math.abs(x) >= Math.abs(y)) y = 0
    else x = 0
    const power = Math.min(1, Math.hypot(x, y))
    // 카메라를 돌렸으면 보이는 화면 기준으로: 위로 밀면 늘 화면 안쪽으로 걸어요
    const [cy, sy] = [Math.cos(around.yaw), Math.sin(around.yaw)]
    ;[x, y] = [x * cy + y * sy, y * cy - x * sy]
    vx = vz = 0
    if (power > 0.15) {
      emoting = null
      const speed = st.running || k('ShiftLeft', 'ShiftRight') ? RUN : WALK
      const nx = pos.x + x * speed * dt
      const nz = pos.z + y * speed * dt
      const go = (gx: number, gz: number) => {
        ;[vx, vz] = [((gx - pos.x) / Math.max(dt, 0.001)) * pace, ((gz - pos.z) / Math.max(dt, 0.001)) * pace]
        pos.set(gx, pos.y, gz)
      }
      if (camp.canStand(nx, nz)) go(nx, nz)
      else {
        // 물건에 걸리면 멈추지 않고 옆으로 미끄러져 돌아가요
        for (const side of [1, -1]) {
          const [sx, sz] = [-y * side, x * side]
          const step = speed * power * 0.75 * dt
          if (!camp.canStand(nx + sx * 1.1, nz + sz * 1.1) || !camp.canStand(pos.x + sx * step, pos.z + sz * step)) continue
          go(pos.x + sx * step, pos.z + sz * step)
          break
        }
      }
      const want = Math.atan2(x, y)
      let d = want - heading
      d = Math.atan2(Math.sin(d), Math.cos(d))
      heading += d * (1 - Math.exp(-14 * dt))
      if (air <= 0) me.walk(power * speed)
    } else if (air <= 0 && !place) {
      if (emoting) me.play(clipOf(emoting, t))
      else me.play('Idle_A')
      // 얼굴이나 옆모습이 보이게, 시작할 때 화면 쪽으로 몸을 돌려요
      const turn = emoteInfo(emoting)?.turn
      emoted += dt
      if (turn !== undefined && emoted < 0.7) heading += Math.atan2(Math.sin(around.yaw + turn - heading), Math.cos(around.yaw + turn - heading)) * (1 - Math.exp(-10 * dt))
    }
    closeUp(dt, st.openSpot)
    me.root.rotation.y = heading
    me.lean(dt, Math.atan2(Math.sin(heading - faced), Math.cos(heading - faced)) / Math.max(dt, 0.001), place ? 0 : Math.hypot(vx, vz))
    faced = heading
    pos.y -= up0
    pos.y += (camp.heightAt(pos.x, pos.z) - pos.y) * Math.min(1, dt * 12)
    const ground = pos.y
    if (air > 0 && air <= dt) me.land()
    air = Math.max(0, air - dt)
    up0 = lift(air)
    pos.y += up0

    me.update(dt)
    if (angling) rod.update(dt, t)
    if (place === 'fire') skewer.update(dt, t)
    sparkLeft = Math.max(0, sparkLeft - dt)
    if (sparkLeft > 0) {
      // 서 있을 때는 얼굴이 보이게 화면 쪽으로 돌아서요
      if (emoting === 'Sparkler') heading += Math.atan2(Math.sin(around.yaw - heading), Math.cos(around.yaw - heading)) * (1 - Math.exp(-6 * dt))
      else if (!emoting && !vx && !vz && air <= 0) {
        emoting = 'Sparkler'
      }
    } else if (emoting === 'Sparkler') emoting = null
    if (sparkLeft > 0) (mySpark ??= new Sparkler(scene, me)).update(dt, t)
    else if (mySpark) {
      mySpark.dispose()
      mySpark = null
    }
    camp.chest.update(dt, t, Math.hypot(pos.x + 7.5, pos.z + 2) < 3.4)
    // 쓰다듬으면 붉은 양이 기분 좋게 통통 튀어요
    petted = scene3d.getState().fortune ? petted + dt : 0
    const joy = petted > 0 && petted < 1.6 ? Math.abs(Math.sin(petted * 6)) * (1 - petted / 1.6) : 0
    camp.pouches.forEach((p, i) => {
      p.userData.v = (p.userData.v ?? 0) + (fill[i] - (p.userData.v ?? 0)) * Math.min(1, dt * 2.5)
      const v = p.userData.v as number
      const full = fill[i] >= 1
      const puff = full ? 1 + Math.sin(t * 3 + i * 2) * 0.03 : 1
      p.scale.set((0.55 + v * 0.8) * puff, (0.42 + v * 0.95) * (2 - puff), (0.55 + v * 0.8) * puff)
      p.position.y = full ? Math.abs(Math.sin(t * 2.2 + i)) ** 4 * 0.12 : 0
    })
    if (golden !== wantGold) {
      golden = wantGold
      fluff.color.set(golden ? '#ffc22e' : '#cf3436')
      fluff.metalness = golden ? 0.55 : 0
      fluff.roughness = golden ? 0.32 : 0.8
      fluff.emissive.set(golden ? '#a85f00' : '#000000')
    }
    holySheep.position.y = 0.82 + joy * 0.42
    holySheep.scale.set(1.55 + joy * 0.08, 1.55 - joy * 0.12, 1.55 + joy * 0.08)
    moveFriends(dt)
    // 풍등: 선착장에 선 사람은 머리 위에 들고 있어요
    const { lamp: mine, holding } = scene3d.getState()
    lamps.hold('me', place === 'gate' && holding ? pos : null, { ...mine, text: mine.text.trim() || '2027' }, t)
    friends.forEach((f, id) => {
      const there = live.get(id)?.m.e === 'Lamp'
      if (!there) f.flew = false
      const on = there && !f.flew && f.person?.root.visible
      lamps.hold(id, on ? f.person!.root.position : null, PLAIN, t)
    })
    lamps.update(dt, t, camp.night())
    camp.ticks.forEach((f) => f(t, dt))
    myTag.visible = halo.visible = !place
    tall += (tagUp(emoting) - tall) * Math.min(1, dt * 10)
    myTag.position.set(pos.x, pos.y + tall, pos.z)
    halo.position.set(pos.x, ground + 0.06, pos.z)
    bubbles.forEach((b, key) => {
      const who = key === 'me' ? me : friends.get(key)?.person
      if (t > b.until || !who) return dropBubble(key)
      b.sprite.position.copy(who.root.position).setY(who.root.position.y + (key === 'me' ? tall : tagUp(live.get(key)?.m.e)) + 0.29)
      // 톡 튀어나오듯 커져요
      const v = Math.min(1, (t - b.from) * 4)
      const { w, h } = b.sprite.userData as { w: number; h: number }
      b.sprite.scale.set(w, h, 1).multiplyScalar(Math.min(1, camera.position.distanceTo(b.sprite.position) / 13) * Math.max(0.01, 1 + 2.7 * (v - 1) ** 3 + 1.7 * (v - 1) ** 2))
    })

    let near: (typeof marks)[number] | null = null
    for (const m of marks) if (Math.hypot(pos.x - m.x, pos.z - m.z) < REACH) near = m
    if (st.nearSpot !== (near?.id ?? null)) st.setNearSpot(near?.id ?? null)
    for (const m of marks) {
      const on = m === near
      m.near.visible = on && !place
      m.disc.visible = m.ring.visible = !place
      m.far.visible = !place && !on && m.z < pos.z + 3.5 && !(pos.z > 9 && m.z < 9) // 카메라 바로 앞의 것과, 광장에서 2027 깃발을 가리는 것은 숨겨요
      m.disc.material.color.set(on ? '#ffc55c' : '#cbb8ff')
      m.disc.material.opacity = on ? 0.42 : 0.14 + Math.sin(t * 2.4) * 0.05
      m.ring.material.color.set(on ? '#ffe09a' : '#efe6ff')
    }

    // 카메라: 뒤에서 살짝 내려다보며 따라가요
    look3.lerp(new THREE.Vector3(pos.x, 1.9, pos.z - 1.2), 1 - Math.exp(-5 * dt))
    // 선착장과 광장에서는 카메라가 낮아져서 밤하늘과 폭죽이 보여요
    const low = pos.x > 14 ? 1 : pos.z > 9.5 ? 0.6 : 0
    view += (low - view) * (1 - Math.exp(-2 * dt))
    eye.set(look3.x, look3.y + 6.6 - view * 5, look3.z + 16.4 - view * 2.6)
    camera.position.copy(eye)
    aim2.set(look3.x, look3.y + view * 1.9, look3.z)
    if (zoom > 0.001) {
      camera.position.lerp(eye2, zoom)
      aim2.lerp(aim3, zoom)
    }
    around.apply(dt, camera.position, aim2, pos, power > 0.15)
    camera.lookAt(aim2)
    camera.updateMatrixWorld()
    // 카메라가 다가가도 친구 이름표가 커지지 않게 해요
    friends.forEach(({ tag }) => tag?.scale.set(tag.userData.w, tag.userData.h, 1).multiplyScalar(Math.min(1, camera.position.distanceTo(tag.position) / 13)))
    // 둘러보다가 카메라 바로 앞에 온 글씨판과 표지판은 숨겨요
    for (const m of marks)
      for (const l of [m.near, m.far]) {
        const d = camera.position.distanceTo(l.position)
        l.scale.set(l.userData.w, l.userData.h, 1).multiplyScalar(Math.min(1, d / 11))
        if (d < 5) l.visible = false
      }
    if (!place) myTag.scale.set(myTag.userData.w, myTag.userData.h, 1).multiplyScalar(Math.min(1, camera.position.distanceTo(myTag.position) / 11))
    camp.sign.visible = place !== 'fire' && place !== 'tent' && (!!place || camera.position.distanceTo(camp.sign.position) > 7)
    scroll.update(dt, t, camera)
    for (const f of camp.fades) {
      const hide = !place && around.turned < 0.6 && pos.z < f.z && pos.z > f.z - 9 && Math.abs(pos.x - f.x) < f.half
      f.mats.forEach((m) => {
        m.opacity += ((hide ? 0.12 : 1) - m.opacity) * Math.min(1, dt * 8)
        m.depthWrite = m.opacity > 0.9 // 흐려졌을 때 뒤의 불꽃과 모닥불까지 지우지 않게
      })
    }
    camp.sun.position.set(look3.x + 17, 22, look3.z + 7)
    camp.sun.target.position.set(look3.x, 0, look3.z)
    camp.face(place ? camera.position : null, look3)
  }
  // 렉의 원인은 처음 보는 물건이 나타날 때마다 그때서야 준비하는 것이었어요.
  // 시작하기 전에 캠프 전체를 한 번 그려서 모두 준비해 둬요.
  tick(0.016)
  const culled: THREE.Object3D[] = []
  scene.traverse((o) => {
    if (o.frustumCulled) culled.push(o)
    o.frustumCulled = false
  })
  const hidden = marks.map((m) => m.near)
  hidden.forEach((n) => (n.visible = true))
  await renderer.compileAsync(scene, camera).catch(() => {})
  renderer.render(scene, camera)
  culled.forEach((o) => (o.frustumCulled = true))
  rod.show(false)
  skewer.show(false)
  last = performance.now()
  const jump = (id?: string) => {
    const f = id ? friends.get(id) : undefined
    if (id) {
      if (f && !(f.air && f.air > 0)) f.air = AIR
      return
    }
    if (air > 0) return
    emoting = null
    air = AIR
    hop(me)
  }

  const say = async (text: string, id?: string) => {
    const key = id ?? 'me'
    const brag = readBrag(text)
    if (!brag) await readyFonts(text)
    if (dead) return
    dropBubble(key)
    if (!text) return
    const sprite = brag ? bragCard(renderer, brag) : chatBubble(text)
    scene.add(sprite)
    bubbles.set(key, { sprite, from: t, until: t + (brag ? 9 : 6) })
  }

  renderer.setAnimationLoop(frame)
  if (new URLSearchParams(location.search).has('debug'))
    Object.assign(window, {
      __fish: fishing,
      __s3: scene3d,
      __party: party,
      __say: say,
      __w: {
        get stage() {
          return stage
        },
        me,
        scene,
        camera,
        renderer,
        frame,
        tick,
        pos,
        friends,
        live,
        rod,
      },
      __store: gameStore,
    })

  return {
    setFriends,
    friendMoved,
    friendLeft,
    mine: () => ({
      x: pos.x,
      z: pos.z,
      vx,
      vz,
      h: Math.atan2(Math.sin(heading), Math.cos(heading)),
      e: angling
        ? 'Fishing_Idle'
        : place === 'fire'
          ? 'Roasting'
          : place === 'bell'
            ? 'Bell'
            : place === 'info'
              ? 'Count'
              : place === 'gate'
                ? 'Lamp'
                : sparkLeft > 0
                  ? 'Sparkler'
                  : (emoting ?? undefined),
    }),
    emote: (c) => {
      emoting = c
      sparkLeft = c === 'Sparkler' ? SPARK_TIME : 0
      emoted = 0
      me.play(clipOf(c, t))
    },
    warmUp: () => void loadMoves(),
    friendDoing: (id, act, text) => {
      const f = friends.get(id)
      if (!f) return
      if (act === 'fish') f.fish = readFish(text) ?? f.fish
      const lamp = act === 'lamp' ? readLamp(text) : null
      if (lamp && f.person) {
        lamps.launch(id, f.person.root.position, lamp)
        f.flew = true
      }
      if (act === 'lamp' && text === LAMP_NEW) f.flew = false
      const r = act === 'roast' ? readRoast(text) : null
      if (r) f.roast = { ...r, at: performance.now() }
    },
    flyLamp: (l) => {
      lamps.launch('me', pos, l)
      flown = 0
    },
    ring: () => {
      camp.bell.ring()
      if (place === 'bell') struck = 0
    },
    setWishes: (list) => camp.wishes.set(list),
    jump,
    say,
    setQuests: (q) => {
      q.pouches.forEach((v, i) => (fill[i] = Math.min(1, v)))
      wantGold = q.golden ? 1 : 0
      const before = !!stars.has('me')
      stars = new Set(q.stars)
      if (q.me && stars.has(q.me)) stars.add('me')
      friends.forEach((f, id) => f.tag && tagFor(f, live.has(id)))
      if (before === stars.has('me')) return
      const at = myTag.position
      scene.remove(myTag)
      myTag = label(name, { bg: '#ffc55c', fg: '#3a2208', gold: stars.has('me') })
      myTag.position.copy(at)
      scene.add(myTag)
    },
    setTrophy: camp.trophy.set,
    setStage: (s) => {
      if (!!stage !== !!s) around.reset(s || place ? 'place' : 'walk')
      stage = s
    },
    boom: () => camp.launch(5.2, 15.4),
    map: () => ({
      me: [pos.x, pos.z],
      friends: [...friends].filter(([id, f]) => live.has(id) && f.person).map(([, f]) => [f.person!.root.position.x, f.person!.root.position.z]),
    }),
    dispose: () => {
      dead = true
      lastSpot = [pos.x, pos.z]
      renderer.setAnimationLoop(null)
      size.disconnect()
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', blur)
      around.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
      renderer.domElement.remove()
    },
  }
}
