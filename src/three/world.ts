import * as THREE from 'three'
import { gameStore } from '@/game/store'
import { SPOTS3D, buildCamp } from './camp'
import { Person, type ClipName, type Outfit3D } from './people'

const SPEED = 5.2
const REACH = 1.9

/** 말풍선 이름표 (항상 카메라를 봐요) */
function label(text: string, opts: { bg: string; fg: string; size?: number }) {
  const c = document.createElement('canvas')
  const g = c.getContext('2d')!
  const font = "700 44px 'Noto Sans KR', sans-serif"
  g.font = font
  const w = Math.ceil(g.measureText(text).width) + 48
  c.width = w
  c.height = 76
  g.font = font
  g.fillStyle = opts.bg
  g.beginPath()
  g.roundRect(2, 2, w - 4, 72, 26)
  g.fill()
  g.fillStyle = opts.fg
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillText(text, w / 2, 40)
  const map = new THREE.CanvasTexture(c)
  map.colorSpace = THREE.SRGBColorSpace
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, depthTest: false, transparent: true, fog: false, toneMapped: false }))
  const h = (opts.size ?? 0.52) * 1
  s.scale.set((w / 76) * h, h, 1)
  s.renderOrder = 50
  return s
}

const FRIENDS: { name: string; x: number; z: number; rot: number; clip: ClipName; look: Outfit3D }[] = [
  { name: '하은', x: -2.9, z: 2.2, rot: 2.2, clip: 'Sit_Floor_Idle', look: { head: 'elfa', hat: 'elfa', top: 'elfa', bottom: 'elfa', glasses: 'none', bag: 'none' } },
  { name: '서준', x: 2.1, z: 3.6, rot: 3.6, clip: 'Waving', look: { head: 'driver', hat: 'none', top: 'driver', bottom: 'driver', glasses: 'none', bag: 'none' } },
  { name: '지우', x: 6.7, z: -2.9, rot: 2.9, clip: 'Cheering', look: { head: 'witch', hat: 'none', top: 'jun', bottom: 'mina', glasses: 'witch', bag: 'none' } },
]

export type World = { dispose: () => void; dress: (l: Outfit3D) => Promise<void>; emote: (c: 'Waving' | 'Cheering' | 'Sit_Floor_Idle') => void }

export async function createWorld(el: HTMLElement, name: string, look: Outfit3D): Promise<World> {
  const coarse = matchMedia('(pointer: coarse)').matches
  const quality = coarse ? 'low' : 'high'
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
  renderer.setPixelRatio(Math.min(devicePixelRatio, coarse ? 1.75 : 2))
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
  const [camp, me, ...friends] = await Promise.all([buildCamp(scene, quality), Person.create(look), ...FRIENDS.map((f) => Person.create(f.look))])

  scene.add(me.root)
  me.root.position.set(0.6, 0, 5.4)
  const myTag = label(name, { bg: '#ffc55c', fg: '#3a2208' })
  scene.add(myTag)
  const halo = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.74, 40), new THREE.MeshBasicMaterial({ color: '#ffc55c', transparent: true, opacity: 0.9, depthWrite: false }))
  halo.rotation.x = -Math.PI / 2
  scene.add(halo)
  friends.forEach((p, i) => {
    const f = FRIENDS[i]
    p.root.position.set(f.x, f.clip === 'Sit_Floor_Idle' ? 0.08 : 0, f.z)
    p.root.rotation.y = f.rot
    p.play(f.clip)
    const tag = label(f.name, { bg: 'rgba(28,24,58,0.85)', fg: '#fff3dc', size: 0.44 })
    tag.position.set(f.x, f.clip === 'Sit_Floor_Idle' ? 2.15 : 2.95, f.z)
    scene.add(p.root, tag)
  })

  // 스팟: 바닥 원이 실제 반응 범위예요
  const marks = SPOTS3D.map((s) => {
    const y = camp.heightAt(s.x, s.z) + 0.05
    const disc = new THREE.Mesh(new THREE.CircleGeometry(REACH, 48), new THREE.MeshBasicMaterial({ color: '#cbb8ff', transparent: true, opacity: 0.16, depthWrite: false }))
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(REACH - 0.1, REACH, 56),
      new THREE.MeshBasicMaterial({ color: '#efe6ff', transparent: true, opacity: 0.75, depthWrite: false }),
    )
    disc.rotation.x = ring.rotation.x = -Math.PI / 2
    disc.position.set(s.x, y, s.z)
    ring.position.set(s.x, y + 0.01, s.z)
    const far = label(s.label, { bg: 'rgba(28,24,58,0.88)', fg: '#fff3dc', size: 0.56 })
    const near = label(`${coarse ? 'A' : 'Space'} · ${s.prompt}`, { bg: '#ffc55c', fg: '#3a2208', size: 0.62 })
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
    keys.add(e.code)
    if (e.repeat) return
    if (e.code === 'Space' || e.code === 'Enter') {
      e.preventDefault()
      gameStore.getState().pressA()
    }
    if (e.code === 'Escape' || e.code === 'KeyX') gameStore.getState().pressB()
  }
  const up = (e: KeyboardEvent) => keys.delete(e.code)
  const blur = () => keys.clear()
  window.addEventListener('keydown', down)
  window.addEventListener('keyup', up)
  window.addEventListener('blur', blur)

  let emoting = false
  let view = 0
  let heading = Math.PI
  me.root.rotation.y = heading
  const look3 = new THREE.Vector3(0, 1.4, 3)
  const eye = new THREE.Vector3()
  let last = performance.now()
  let t = 0
  const pos = me.root.position

  const frame = () => {
    const now = performance.now()
    const dt = Math.min(0.05, (now - last) / 1000)
    last = now
    tick(dt)
    renderer.render(scene, camera)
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
    if (power > 0.15) {
      emoting = false
      const nx = pos.x + x * SPEED * dt
      const nz = pos.z + y * SPEED * dt
      if (camp.canStand(nx, nz)) pos.set(nx, 0, nz)
      const want = Math.atan2(x, y)
      let d = want - heading
      d = Math.atan2(Math.sin(d), Math.cos(d))
      heading += d * (1 - Math.exp(-14 * dt))
      me.play(power > 0.75 ? 'Running_A' : 'Walking_A', { speed: power > 0.75 ? 0.95 : 0.7 + power * 0.7 })
    } else if (!emoting) me.play('Idle_A')
    me.root.rotation.y = heading
    pos.y += (camp.heightAt(pos.x, pos.z) - pos.y) * Math.min(1, dt * 12)

    me.update(dt)
    friends.forEach((f) => f.update(dt))
    camp.ticks.forEach((f) => f(t, dt))
    myTag.position.set(pos.x, pos.y + 2.95, pos.z)
    halo.position.set(pos.x, pos.y + 0.06, pos.z)

    let near: (typeof marks)[number] | null = null
    for (const m of marks) if (Math.hypot(pos.x - m.x, pos.z - m.z) < REACH) near = m
    if (st.nearSpot !== (near?.id ?? null)) st.setNearSpot(near?.id ?? null)
    for (const m of marks) {
      const on = m === near
      m.near.visible = on
      m.far.visible = !on && m.z < pos.z + 3.5 // 카메라 바로 앞의 이름표는 화면을 가려서 숨겨요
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
    camera.lookAt(look3.x, look3.y + view * 1.9, look3.z)
    for (const f of camp.fades) {
      const hide = pos.z < f.z && pos.z > f.z - 9 && Math.abs(pos.x - f.x) < f.half
      f.mats.forEach((m) => (m.opacity += ((hide ? 0.12 : 1) - m.opacity) * Math.min(1, dt * 8)))
    }
    camp.sun.position.set(look3.x + 12, 26, look3.z - 6)
    camp.sun.target.position.set(look3.x, 0, look3.z)
  }
  renderer.setAnimationLoop(frame)
  if (new URLSearchParams(location.search).has('debug')) Object.assign(window, { __w: { me, scene, camera, renderer, frame, tick, pos } })

  return {
    dress: (l) => me.dress(l),
    emote: (c) => {
      emoting = true
      me.play(c)
    },
    dispose: () => {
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
