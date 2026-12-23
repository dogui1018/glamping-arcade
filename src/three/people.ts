import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js'

/** KayKit(CC0) 캐릭터. 뼈대가 모두 같아서 머리·모자·옷·바지를 서로 바꿔 입힐 수 있어요. */
export const PEOPLE = { mina: 'Protagonist_A', jun: 'Protagonist_B', hiker: 'Hiker', driver: 'Driver', elfa: 'Helper_A', elfb: 'Helper_B', witch: 'Witch' } as const
export type PersonId = keyof typeof PEOPLE

export type Outfit3D = {
  head: PersonId
  hat: 'none' | 'hiker' | 'elfa' | 'witch'
  top: PersonId
  bottom: PersonId
  glasses: 'none' | 'mina' | 'driver' | 'witch'
  bag: 'none' | 'mina' | 'jun' | 'hiker'
}

/** 캡 모자가 머리에 붙어 있어서 다른 모자를 못 쓰는 머리 */
export const CAPPED: PersonId[] = ['mina', 'jun']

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

export type ClipName = 'Idle_A' | 'Idle_B' | 'Walking_A' | 'Running_A' | 'Waving' | 'Cheering' | 'Sit_Floor_Down' | 'Sit_Floor_Idle' | 'Sit_Floor_StandUp'
async function loadClips() {
  const packs = await Promise.all(['general', 'movementbasic', 'simulation'].map((n) => loadGlb(`chars/anim_${n}`)))
  return Object.fromEntries(packs.flatMap((p) => p.animations).map((a) => [a.name, a])) as Record<ClipName, THREE.AnimationClip>
}

export class Person {
  readonly root = new THREE.Group()
  private mixer: THREE.AnimationMixer
  private current?: THREE.AnimationAction
  private name?: ClipName
  private turn = 0

  private constructor(
    private rig: THREE.Object3D,
    private clips: Record<ClipName, THREE.AnimationClip>,
  ) {
    this.root.add(rig)
    this.mixer = new THREE.AnimationMixer(rig)
  }

  static async create(look: Outfit3D) {
    const [base, clips] = await Promise.all([loadGlb('chars/driver'), loadClips()])
    const rig = clone(base.scene)
    const p = new Person(rig, clips)
    await p.dress(look)
    p.play('Idle_A')
    return p
  }

  /** 옷 갈아입기: 같은 이름의 뼈에 다른 캐릭터의 조각을 붙여요 */
  async dress(look: Outfit3D) {
    const want: [PersonId, string[]][] = [
      [look.head, ['Head']],
      [look.top, ['Body', 'ArmLeft', 'ArmRight']],
      [look.bottom, ['LegLeft', 'LegRight']],
    ]
    if (look.hat !== 'none' && !CAPPED.includes(look.head)) want.push([look.hat, ['Hat']])
    if (look.glasses !== 'none') want.push([look.glasses, ['Glasses', 'Glasses_1', 'Glasses_2', 'Sunglasses']])
    if (look.bag !== 'none') want.push([look.bag, ['Backpack']])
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
    want.forEach(([id, parts], i) => {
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
          m.castShadow = true
          bones.get(bone?.name ?? 'head')?.add(m)
          return
        }
        const m = new THREE.SkinnedMesh(src.geometry, src.material)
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
        this.rig.add(m)
      })
    })
  }

  play(name: ClipName, { fade = 0.18, once = false, speed = 1 } = {}) {
    if (this.current) this.current.timeScale = speed
    if (this.name === name) return
    const next = this.mixer.clipAction(this.clips[name])
    next.reset()
    next.timeScale = speed
    next.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, Infinity)
    next.clampWhenFinished = once
    next.fadeIn(fade).play()
    this.current?.fadeOut(fade)
    this.current = next
    this.name = name
  }

  update(dt: number) {
    this.mixer.update(dt)
  }
}
