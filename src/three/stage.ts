import * as THREE from 'three'
import type { Look } from '@/characters/look'
import { loadGlb, Person, type ClipName } from './people'
import { addStudioLight } from './portrait'

/** 꾸미기 화면의 큰 무대: 내 캐릭터가 서 있고, 끌면 돌아가요 */
export type Stage = { dress: (l: Look) => Promise<void>; play: (c: ClipName) => void; turn: (by: number) => void; dispose: () => void }

export async function createStage(el: HTMLElement, look: Look): Promise<Stage> {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.05
  el.append(renderer.domElement)
  const scene = new THREE.Scene()
  const key = addStudioLight(scene)
  key.castShadow = true
  key.shadow.mapSize.setScalar(1024)
  Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4 })
  key.shadow.normalBias = 0.03
  const warm = new THREE.PointLight('#ffb35c', 14, 9)
  warm.position.set(-2.4, 1.6, 1.4)
  scene.add(warm)

  const floor = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.9, 0.18, 48), new THREE.MeshStandardMaterial({ color: '#7f6fb8', roughness: 0.8 }))
  floor.position.y = -0.09
  floor.receiveShadow = true
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.045, 10, 64), new THREE.MeshBasicMaterial({ color: '#ffc55c' }))
  rim.rotation.x = Math.PI / 2
  scene.add(floor, rim)
  const deco = async (n: string, x: number, z: number, s: number, rot = 0) => {
    const o = (await loadGlb(`props/${n}`)).scene.clone()
    o.position.set(x, -0.18, z)
    o.scale.setScalar(s)
    o.rotation.y = rot
    scene.add(o)
  }

  const [me] = await Promise.all([
    Person.create(look),
    deco('lantern', -2.3, -1.2, 0.85),
    deco('tree_4_a', 2.6, -2.2, 0.85),
    deco('tree_1_a', -3.6, -3, 0.9),
    deco('present_a_red', 1.9, -0.3, 0.9, 0.5),
    deco('present_c_blue', 2.35, 0.5, 0.8, -0.3),
  ])
  scene.add(me.root)
  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 50)
  const fit = () => {
    const [w, h] = [el.clientWidth, Math.max(1, el.clientHeight)]
    renderer.setSize(w, h)
    camera.aspect = w / h
    // 좁고 긴 칸에서도 양옆이 잘리지 않게 물러나요
    const d = Math.max(7.2, 4.6 / camera.aspect + 1.5)
    camera.position.set(0, 2.1, d)
    camera.lookAt(0, 1.18, 0)
    camera.updateProjectionMatrix()
  }
  fit()
  const size = new ResizeObserver(fit)
  size.observe(el)

  let want = 0.25
  let drag: number | null = null
  const down = (e: PointerEvent) => {
    drag = e.clientX
    el.setPointerCapture(e.pointerId)
  }
  const move = (e: PointerEvent) => {
    if (drag === null) return
    want += (e.clientX - drag) * 0.012
    drag = e.clientX
  }
  const up = () => (drag = null)
  el.addEventListener('pointerdown', down)
  el.addEventListener('pointermove', move)
  el.addEventListener('pointerup', up)
  el.addEventListener('pointercancel', up)

  let last = performance.now()
  renderer.setAnimationLoop(() => {
    const now = performance.now()
    const dt = Math.min(0.05, (now - last) / 1000)
    last = now
    me.root.rotation.y += (want - me.root.rotation.y) * Math.min(1, dt * 12)
    me.update(dt)
    renderer.render(scene, camera)
  })

  return {
    dress: (l) => me.dress(l),
    play: (c) => me.play(c),
    turn: (by) => (want += by),
    dispose: () => {
      renderer.setAnimationLoop(null)
      size.disconnect()
      el.removeEventListener('pointerdown', down)
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerup', up)
      el.removeEventListener('pointercancel', up)
      renderer.dispose()
      renderer.forceContextLoss()
      renderer.domElement.remove()
    },
  }
}
