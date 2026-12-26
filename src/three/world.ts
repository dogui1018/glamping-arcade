import * as THREE from 'three'
import { gameStore } from '@/game/store'
import { SPOTS } from '@/game/spots'
import type { Look } from '@/characters/look'
import type { Motion } from '@/room/live'
import { fishing } from '@/game/fishing'
import { buildCamp } from './camp'
import { Angler } from './fishing'
import { Person, type ClipName } from './people'

const SPEED = 5.2
const REACH = 1.9

/** 이름표와 말풍선 (항상 카메라를 봐요). 긴 글은 두세 줄로 나눠요 */
function label(text: string, opts: { bg: string; fg: string; size?: number; wrap?: number }) {
  const c = document.createElement('canvas')
  const g = c.getContext('2d')!
  const font = "700 44px 'Noto Sans KR', sans-serif"
  g.font = font
  const lines: string[] = []
  for (let rest = text; rest;) {
    const cut = opts.wrap && rest.length > opts.wrap ? (rest.lastIndexOf(' ', opts.wrap) > 4 ? rest.lastIndexOf(' ', opts.wrap) : opts.wrap) : rest.length
    lines.push(rest.slice(0, cut))
    rest = rest.slice(cut).trimStart()
  }
  const w = Math.ceil(Math.max(...lines.map((l) => g.measureText(l).width))) + 48
  const h = 76 + (lines.length - 1) * 54
  c.width = w
  c.height = h
  g.font = font
  g.fillStyle = opts.bg
  g.beginPath()
  g.roundRect(2, 2, w - 4, h - 4, 26)
  g.fill()
  g.fillStyle = opts.fg
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  lines.forEach((l, i) => g.fillText(l, w / 2, 40 + i * 54))
  const map = new THREE.CanvasTexture(c)
  map.colorSpace = THREE.SRGBColorSpace
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, depthTest: false, transparent: true, fog: false, toneMapped: false }))
  const k = (opts.size ?? 0.52) / 76
  s.scale.set(w * k, h * k, 1)
  s.center.set(0.5, 38 / h)
  s.renderOrder = 50
  return s
}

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

export type Emote = 'Waving' | 'Cheering' | 'Sit_Floor_Idle'
export type World = {
  dispose: () => void
  emote: (c: Emote) => void
  setFriends: (list: Friend[]) => void
  /** 지금 내 위치와 움직임 (친구들에게 보낼 것) */
  mine: () => Motion
  /** 친구가 움직였어요. 아직 모르는 친구면 false */
  friendMoved: (id: string, m: Motion) => boolean
  friendLeft: (id: string) => void
  jump: (id?: string) => void
  /** 머리 위 말풍선. id가 없으면 나 */
  say: (text: string, id?: string) => void
  /** 폭죽 쏘기 */
  boom: () => void
  /** 미니맵에 그릴 위치들 */
  map: () => { me: [number, number]; friends: [number, number][] }
}

export async function createWorld(el: HTMLElement, name: string, look: Look): Promise<World> {
  const coarse = matchMedia('(pointer: coarse)').matches
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.15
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

  await document.fonts.load("700 44px 'Noto Sans KR'").catch(() => {})
  await document.fonts.load("104px 'Jua'").catch(() => {})
  const [camp, me] = await Promise.all([buildCamp(scene), Person.create(look)])

  scene.add(me.root)
  me.root.position.set(0.6, 0, 5.4)
  const myTag = label(name, { bg: '#ffc55c', fg: '#3a2208' })
  scene.add(myTag)
  const halo = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.74, 40), new THREE.MeshBasicMaterial({ color: '#ffc55c', transparent: true, opacity: 0.9, depthWrite: false }))
  halo.rotation.x = -Math.PI / 2
  scene.add(halo)

  // 친구들: 서버 멤버 목록이 바뀌면 들어오고 나가요
  type Buddy = {
    rod?: Angler
    air?: number
    hop?: number
    key: string
    seat: number
    nickname: string
    person?: Person
    tag?: THREE.Sprite
    tagLive?: boolean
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
  const bubbles = new Map<string, { sprite: THREE.Sprite; until: number }>()
  const dropBubble = (key: string) => {
    const b = bubbles.get(key)
    if (!b) return
    scene.remove(b.sprite)
    b.sprite.material.map?.dispose()
    b.sprite.material.dispose()
    bubbles.delete(key)
  }

  const tagFor = (f: Buddy, on: boolean) => {
    if (f.tag && f.tagLive === on) return
    if (f.tag) {
      scene.remove(f.tag)
      f.tag.material.map?.dispose()
      f.tag.material.dispose()
    }
    f.tagLive = on
    f.tag = label(on ? f.nickname : `${f.nickname} · 쉬는 중`, on ? { bg: '#8fe3c0', fg: '#123326', size: 0.5 } : { bg: 'rgba(28,24,58,0.85)', fg: '#d9d2ee', size: 0.42 })
    scene.add(f.tag)
  }
  /** 자리에 앉혀요 (접속하지 않았을 때) */
  const putAway = (f: Buddy) => {
    f.rod?.dispose()
    f.rod = undefined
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
  const setFriends = (list: Friend[]) => {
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
        f.heading += d * (1 - Math.exp(-12 * dt))
        p.root.rotation.y = f.heading
        if (f.air > 0) hop(p)
        else if (walking) p.play(speed > SPEED * 0.75 || gap > 1.2 ? 'Running_A' : 'Walking_A', { speed: speed > SPEED * 0.75 ? 0.95 : 1 })
        else p.play((m.e as ClipName | undefined) ?? 'Idle_A')
        at.y += (camp.heightAt(at.x, at.z) - at.y) * Math.min(1, dt * 12)
        at.y += f.hop
        // 낚시하는 친구는 낚싯대를 들고 있어요
        if (m.e === 'Fishing_Idle' && !walking) {
          f.rod ??= new Angler(scene, p)
          f.rod.aim(at.x, at.z, f.heading)
          f.rod.set('wait', { wait: 60 })
        } else putAway(f)
        f.tag?.position.set(at.x, at.y + (m.e === 'Sit_Floor_Idle' && !walking ? 2.2 : 2.95), at.z)
      }
      p.update(dt)
      f.rod?.update(dt, t)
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
    const far = label(s.title, { bg: 'rgba(28,24,58,0.88)', fg: '#fff3dc', size: 0.56 })
    const near = label(`${coarse ? 'A' : 'F'} · ${s.prompt}`, { bg: '#ffc55c', fg: '#3a2208', size: 0.62 })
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

  // 내 낚싯대. 낚시터에서만 보여요
  const rod = new Angler(scene, me)
  let angling = false
  let zoom = 0
  const eye2 = new THREE.Vector3()
  const aim2 = new THREE.Vector3()

  let dead = false
  let emoting: Emote | null = null
  let pace = 1
  let vx = 0
  let vz = 0
  let view = 0
  let air = 0
  let up0 = 0
  let heading = Math.PI
  me.root.rotation.y = heading
  const look3 = new THREE.Vector3(0, 1.4, 3)
  const eye = new THREE.Vector3()
  let last = performance.now()
  let t = 0
  const pos = me.root.position

  // 느린 폰이면 스스로 해상도와 그림자를 낮춰요
  let slow = 0
  let level = 0
  const ease = (ms: number) => {
    slow = slow * 0.97 + ms * 0.03
    if (slow < 30 || level > 2 || t < 4) return
    level++
    slow = 0
    if (level === 3) camp.sun.castShadow = false
    else renderer.setPixelRatio(Math.min(renderer.getPixelRatio(), level === 1 ? 1.25 : 1))
  }

  const frame = () => {
    const now = performance.now()
    const dt = Math.min(0.05, (now - last) / 1000)
    // 느린 폰에서는 실제로 더 천천히 걸어요. 친구들에게도 그 속도로 알려줘요.
    pace = dt / Math.max(0.001, (now - last) / 1000)
    if (now - last < 400) ease(now - last)
    last = now
    // 앨범이나 영화가 화면을 다 가리면 배터리를 아껴요
    if (['album', 'movie'].includes(gameStore.getState().openSpot ?? '')) return void (vx = vz = 0)
    tick(dt)
    renderer.render(scene, camera)
  }
  /** 낚시: 선착장 끝에 서서 호수를 보고, 카메라는 어깨 너머로 가까이 와요 */
  const aim3 = new THREE.Vector3()
  const fishTick = (dt: number, on: boolean) => {
    if (on !== angling) {
      angling = on
      emoting = null
      rod.show(on)
      if (on) {
        fishing.setState({ step: 'ready' })
        eye2.set(pos.x + 4.4, 2.9, 9.6)
        aim3.set(pos.x + 0.9, 1.25, 2.6)
      } else me.play('Idle_A')
    }
    zoom += ((on ? 1 : 0) - zoom) * (1 - Math.exp(-4 * dt))
    if (!on) return
    const f = fishing.getState()
    pos.x += (THREE.MathUtils.clamp(pos.x, 17, 19.6) - pos.x) * Math.min(1, dt * 8)
    pos.z += (5.25 - pos.z) * Math.min(1, dt * 8)
    const got = f.step === 'got'
    const want = got ? 0.45 : Math.PI
    const d = Math.atan2(Math.sin(want - heading), Math.cos(want - heading))
    heading += d * (1 - Math.exp(-7 * dt))
    if (f.step === 'ready' || f.step === 'cast') rod.aim(pos.x, 5.25, Math.PI)
    rod.set(f.step, f)
    const k = 1 - Math.exp(-3.5 * dt)
    eye2.lerp(got ? new THREE.Vector3(pos.x + 0.4, 2.1, 11) : new THREE.Vector3(pos.x + 4.4, 2.9, 9.6), k)
    aim3.lerp(got ? new THREE.Vector3(pos.x - 0.35, 1.55, 5.2) : new THREE.Vector3(pos.x + 0.9, 1.25, 2.6), k)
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
    vx = vz = 0
    if (power > 0.15) {
      emoting = null
      const nx = pos.x + x * SPEED * dt
      const nz = pos.z + y * SPEED * dt
      const go = (gx: number, gz: number) => {
        ;[vx, vz] = [((gx - pos.x) / Math.max(dt, 0.001)) * pace, ((gz - pos.z) / Math.max(dt, 0.001)) * pace]
        pos.set(gx, pos.y, gz)
      }
      if (camp.canStand(nx, nz)) go(nx, nz)
      else {
        // 물건에 걸리면 멈추지 않고 옆으로 미끄러져 돌아가요
        for (const side of [1, -1]) {
          const [sx, sz] = [y * side, x * side]
          const step = SPEED * power * 0.75 * dt
          if (!camp.canStand(nx + sx * 1.1, nz + sz * 1.1) || !camp.canStand(pos.x + sx * step, pos.z + sz * step)) continue
          go(pos.x + sx * step, pos.z + sz * step)
          break
        }
      }
      const want = Math.atan2(x, y)
      let d = want - heading
      d = Math.atan2(Math.sin(d), Math.cos(d))
      heading += d * (1 - Math.exp(-14 * dt))
      if (air <= 0) me.play(power > 0.75 ? 'Running_A' : 'Walking_A', { speed: power > 0.75 ? 0.95 : 0.7 + power * 0.7 })
    } else if (!emoting && air <= 0 && !angling) me.play('Idle_A')
    fishTick(dt, st.openSpot === 'fish')
    me.root.rotation.y = heading
    pos.y -= up0
    pos.y += (camp.heightAt(pos.x, pos.z) - pos.y) * Math.min(1, dt * 12)
    const ground = pos.y
    air = Math.max(0, air - dt)
    up0 = lift(air)
    pos.y += up0

    me.update(dt)
    if (angling) rod.update(dt, t)
    moveFriends(dt)
    camp.ticks.forEach((f) => f(t, dt))
    myTag.visible = !angling
    myTag.position.set(pos.x, pos.y + 2.95, pos.z)
    halo.position.set(pos.x, ground + 0.06, pos.z)
    bubbles.forEach((b, key) => {
      const who = key === 'me' ? me : friends.get(key)?.person
      if (t > b.until || !who) return dropBubble(key)
      b.sprite.position.copy(who.root.position).setY(who.root.position.y + 3.62)
    })

    let near: (typeof marks)[number] | null = null
    for (const m of marks) if (Math.hypot(pos.x - m.x, pos.z - m.z) < REACH) near = m
    if (st.nearSpot !== (near?.id ?? null)) st.setNearSpot(near?.id ?? null)
    for (const m of marks) {
      const on = m === near
      m.near.visible = on && !angling
      m.disc.visible = m.ring.visible = !angling
      m.far.visible = !angling && !on && m.z < pos.z + 3.5 && !(pos.z > 9 && m.z < 9) // 카메라 바로 앞의 것과, 광장에서 2027 깃발을 가리는 것은 숨겨요
      m.disc.material.color.set(on ? '#ffc55c' : '#cbb8ff')
      m.disc.material.opacity = on ? 0.42 : 0.14 + Math.sin(t * 2.4) * 0.05
      m.ring.material.color.set(on ? '#ffe09a' : '#efe6ff')
    }

    // 카메라: 뒤에서 살짝 내려다보며 따라가요
    look3.lerp(new THREE.Vector3(pos.x, 1.9, pos.z - 1.2), 1 - Math.exp(-5 * dt))
    // 선착장과 광장에서는 카메라가 낮아져서 밤하늘과 폭죽이 보여요
    const low = pos.x > 14 ? 1 : pos.z > 9.5 ? 0.6 : 0
    view += (low - view) * (1 - Math.exp(-2 * dt))
    eye.set(look3.x, look3.y + 5.6 - view * 4.3, look3.z + 13.4 - view * 2)
    camera.position.copy(eye)
    aim2.set(look3.x, look3.y + view * 1.9, look3.z)
    if (zoom > 0.001) {
      camera.position.lerp(eye2, zoom)
      aim2.lerp(aim3, zoom)
    }
    camera.lookAt(aim2)
    for (const f of camp.fades) {
      const hide = pos.z < f.z && pos.z > f.z - 9 && Math.abs(pos.x - f.x) < f.half
      f.mats.forEach((m) => (m.opacity += ((hide ? 0.12 : 1) - m.opacity) * Math.min(1, dt * 8)))
    }
    camp.sun.position.set(look3.x + 12, 26, look3.z - 6)
    camp.sun.target.position.set(look3.x, 0, look3.z)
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

  renderer.setAnimationLoop(frame)
  if (new URLSearchParams(location.search).has('debug'))
    Object.assign(window, { __fish: fishing, __w: { me, scene, camera, renderer, frame, tick, pos, friends, live, rod }, __store: gameStore })

  return {
    setFriends,
    friendMoved,
    friendLeft,
    mine: () => ({ x: pos.x, z: pos.z, vx, vz, h: Math.atan2(Math.sin(heading), Math.cos(heading)), e: angling ? 'Fishing_Idle' : (emoting ?? undefined) }),
    emote: (c) => {
      emoting = c
      me.play(c)
    },
    jump,
    say: (text, id) => {
      const key = id ?? 'me'
      dropBubble(key)
      if (!text) return
      const sprite = label(text, { bg: 'rgba(255,253,245,0.96)', fg: '#2a2140', size: 0.56, wrap: 15 })
      sprite.renderOrder = 60
      scene.add(sprite)
      bubbles.set(key, { sprite, until: t + 6 })
    },
    boom: () => camp.launch(5.2, 15.4),
    map: () => ({
      me: [pos.x, pos.z],
      friends: [...friends].filter(([id, f]) => live.has(id) && f.person).map(([, f]) => [f.person!.root.position.x, f.person!.root.position.z]),
    }),
    dispose: () => {
      dead = true
      renderer.setAnimationLoop(null)
      size.disconnect()
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', blur)
      renderer.dispose()
      renderer.forceContextLoss()
      renderer.domElement.remove()
    },
  }
}
