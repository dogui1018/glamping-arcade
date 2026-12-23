import * as THREE from 'three'
import type { Look } from '@/characters/look'
import { Person, type ClipName, type FilmClip } from './people'
import { addStudioLight } from './portrait'

/** 영화에 나오는 동작. 한 바퀴를 고르게 나눠 찍어서 이어 틀면 매끄럽게 반복돼요. */
const MOVES = {
  wave: { clips: ['Waving'], frames: 20, scale: 0.8 },
  cheer: { clips: ['Cheering'], frames: 12, scale: 0.65 },
  jump: { clips: ['Jump_Full_Short'], frames: 14, scale: 0.65 },
  step: { clips: ['Dodge_Left', 'Dodge_Right'], frames: 14, scale: 0.65 },
  spin: { clips: ['Melee_2H_Attack_Spin'], frames: 12, scale: 0.65 },
  taunt: { clips: ['Skeletons_Taunt'], frames: 14, scale: 0.65 },
  run: { clips: ['Running_A'], frames: 10, scale: 0.55, turn: Math.PI / 2 },
  push: { clips: ['Push_Ups'], frames: 10, scale: 0.65, turn: Math.PI / 2.4, x: -0.62 },
  sleep: { clips: ['Lie_Idle'], frames: 6, scale: 0.65, turn: Math.PI / 2, x: 0.5 },
  back: { clips: ['Sit_Floor_Idle'], frames: 6, scale: 0.55, turn: Math.PI },
} satisfies Record<string, { clips: (ClipName | FilmClip)[]; frames: number; scale: number; turn?: number; x?: number }>
export type Move = keyof typeof MOVES
export type Strip = Record<Move, { frames: HTMLCanvasElement[]; dur: number }>

/** 캐릭터의 움직임을 투명한 그림 여러 장으로 찍어둬요 */
export async function filmStrips(looks: Look[]): Promise<Strip[]> {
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
    // 사람이 많으면 조금 작게 찍어서 메모리를 아껴요
    const save = looks.length > 5 ? 0.75 : 1
    const strips: Strip[] = []
    for (const [i, look] of looks.entries()) {
      const who = await Person.create(look, true)
      scene.add(who.root)
      const film = (m: { clips: (ClipName | FilmClip)[]; frames: number; scale: number; turn?: number; x?: number }) => {
        const cw = Math.round(w * m.scale * save)
        const ch = Math.round(h * m.scale * save)
        renderer.setSize(cw, ch, false)
        who.root.rotation.y = m.turn ?? (i % 2 ? -0.22 : 0.22)
        who.root.position.x = m.x ?? 0
        const each = m.frames / m.clips.length
        const frames = m.clips.flatMap((clip) =>
          Array.from({ length: each }, (_, k) => {
            who.pose(clip, k / each)
            renderer.render(scene, camera)
            const c = Object.assign(document.createElement('canvas'), { width: cw, height: ch })
            c.getContext('2d')!.drawImage(renderer.domElement, 0, 0)
            return c
          }),
        )
        return { frames, dur: m.clips.reduce((n, c) => n + who.lengthOf(c), 0) }
      }
      strips.push(Object.fromEntries(Object.entries(MOVES).map(([k, m]) => [k, film(m)])) as Strip)
      scene.remove(who.root)
      await new Promise((r) => setTimeout(r)) // 준비 막대가 멈춰 보이지 않게
    }
    return strips
  } finally {
    renderer.dispose()
    renderer.forceContextLoss()
  }
}
