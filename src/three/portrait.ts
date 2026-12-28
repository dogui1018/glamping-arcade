import * as THREE from 'three'
import type { Look } from '@/characters/look'
import { Person } from './people'

/** 꾸미기 화면용 작은 증명사진. 렌더러 하나로 차례차례 찍어서 그림 주소로 돌려줘요. */
export type Crop = 'head' | 'face' | 'ear' | 'top' | 'bottom' | 'back'
const VIEW: Record<Crop, { y: number; h: number; turn: number }> = {
  head: { y: 1.72, h: 1.75, turn: 0.35 },
  face: { y: 1.55, h: 1.15, turn: 0.15 },
  ear: { y: 1.5, h: 1.0, turn: 0.75 },
  top: { y: 0.92, h: 1.35, turn: 0.35 },
  bottom: { y: 0.38, h: 0.95, turn: 0.45 },
  back: { y: 0.95, h: 1.5, turn: 2.6 },
}

export function addStudioLight(scene: THREE.Scene) {
  scene.add(new THREE.HemisphereLight('#ffffff', '#8a7fb0', 2.1))
  const key = new THREE.DirectionalLight('#fff1d6', 2.6)
  key.position.set(3, 5, 5)
  const rim = new THREE.DirectionalLight('#9fb2ff', 1.8)
  rim.position.set(-4, 3, -4)
  scene.add(key, rim)
  return key
}

let studio: { renderer: THREE.WebGLRenderer; scene: THREE.Scene; camera: THREE.OrthographicCamera } | null = null
const shots = new Map<string, Promise<string>>()
let queue: Promise<unknown> = Promise.resolve()

export function portrait(look: Look, crop: Crop): Promise<string> {
  const key = `${crop}_${JSON.stringify(look)}`
  let p = shots.get(key)
  if (!p) {
    p = queue.then(async () => {
      if (!studio) {
        const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true })
        renderer.setSize(192, 192, false)
        const scene = new THREE.Scene()
        addStudioLight(scene)
        studio = { renderer, scene, camera: new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 30) }
      }
      const { renderer, scene, camera } = studio
      const who = await Person.create(look)
      who.update(0.3)
      const v = VIEW[crop]
      who.root.rotation.y = v.turn
      scene.add(who.root)
      Object.assign(camera, { left: -v.h / 2, right: v.h / 2, top: v.h / 2, bottom: -v.h / 2 })
      camera.position.set(0, v.y + 0.9, 8)
      camera.lookAt(0, v.y, 0)
      camera.updateProjectionMatrix()
      renderer.render(scene, camera)
      scene.remove(who.root)
      return renderer.domElement.toDataURL()
    })
    queue = p.catch(() => {})
    shots.set(key, p)
    p.catch(() => shots.delete(key))
    if (shots.size > 160) shots.delete(shots.keys().next().value!)
  }
  return p
}

/** 게임으로 들어갈 때 그래픽 메모리를 비워요 */
export function closeStudio() {
  studio?.renderer.dispose()
  studio?.renderer.forceContextLoss()
  studio = null
}
