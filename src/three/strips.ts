import * as THREE from 'three'
import type { Look } from '@/characters/look'
import { Person, type ClipName } from './people'
import { addStudioLight } from './portrait'

/** 엔딩 영화에 나올 캐릭터의 움직임을 투명한 그림 여러 장으로 찍어둬요 (1초에 12장) */
export async function filmStrips(looks: Look[]) {
  if (!looks.length) return []
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true })
  try {
    const scene = new THREE.Scene()
    addStudioLight(scene)
    const w = 352
    const h = 440
    const tall = 3.25
    const camera = new THREE.OrthographicCamera((-tall * w) / h / 2, (tall * w) / h / 2, tall / 2, -tall / 2, 0.1, 30)
    camera.position.set(0, 1.42 + 0.7, 8)
    camera.lookAt(0, 1.42, 0)
    const film = (who: Person, clip: ClipName, count: number, scale: number) => {
      renderer.setSize(w * scale, h * scale, false)
      who.play(clip, { fade: 0.01 })
      who.update(0.05)
      return Array.from({ length: count }, () => {
        who.update(1 / 12)
        renderer.render(scene, camera)
        const c = Object.assign(document.createElement('canvas'), { width: Math.round(w * scale), height: Math.round(h * scale) })
        c.getContext('2d')!.drawImage(renderer.domElement, 0, 0)
        return c
      })
    }
    const strips: { wave: HTMLCanvasElement[]; cheer: HTMLCanvasElement[] }[] = []
    for (const [i, look] of looks.entries()) {
      const who = await Person.create(look)
      scene.add(who.root)
      who.root.rotation.y = i % 2 ? -0.3 : 0.3
      const wave = film(who, 'Waving', 24, 1)
      who.root.rotation.y = 0
      strips.push({ wave, cheer: film(who, 'Cheering', 16, 0.6) })
      scene.remove(who.root)
    }
    return strips
  } finally {
    renderer.dispose()
    renderer.forceContextLoss()
  }
}
