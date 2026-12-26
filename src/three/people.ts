import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { CAPPED, type Look, type PersonId } from '@/characters/look'
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js'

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
/** 색상표 텍스처에서 피부 칸(왼쪽 위 1/8 × 1/4)만 빼고 색상을 돌린 재질 */
const tinted = new Map<string, THREE.Material>()
function withHue(src: THREE.Material, hue: number) {
  if (!hue) return src
  const key = `${src.uuid}_${hue}`
  let m = tinted.get(key)
  if (!m) {
    m = src.clone()
    const a = (hue * Math.PI) / 180
    m.onBeforeCompile = (sh) => {
      sh.uniforms.hueShift = { value: a }
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float hueShift;').replace(
        '#include <map_fragment>',
        `#include <map_fragment>
          if (!(vMapUv.x < .125 && vMapUv.y < .25)) {
            vec3 k = vec3(.57735); vec3 q = diffuseColor.rgb; float cs = cos(hueShift);
            float before = dot(q, vec3(.3,.59,.11));
            q = q*cs + cross(k,q)*sin(hueShift) + k*dot(k,q)*(1.-cs);
            q = max(q, 0.); q *= clamp(before/max(dot(q, vec3(.3,.59,.11)), .02), .5, 1.7);
            diffuseColor.rgb = min(q, 1.);
          }`,
      )
    }
    m.customProgramCacheKey = () => 'hue'
    tinted.set(key, m)
  }
  return m
}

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
/** 엔딩 영화에서만 쓰는 동작 (scripts/prepare_film_clips.mjs) */
export type FilmClip = 'Jump_Full_Short' | 'Dodge_Left' | 'Dodge_Right' | 'Lie_Idle' | 'Push_Ups' | 'Melee_2H_Attack_Spin' | 'Skeletons_Taunt'
const FILM = ['movementbasic', 'movementadvanced', 'simulation', 'combatmelee', 'special'].map((n) => `film_${n}`)
async function loadClips(film: boolean) {
  const packs = await Promise.all(['anim_general', 'anim_movementbasic', 'anim_simulation', ...(film ? FILM : [])].map((n) => loadGlb(`chars/${n}`)))
  return Object.fromEntries(packs.flatMap((p) => p.animations).map((a) => [a.name, a])) as Record<ClipName | FilmClip, THREE.AnimationClip>
}

export class Person {
  readonly root = new THREE.Group()
  private mixer: THREE.AnimationMixer
  private current?: THREE.AnimationAction
  private name?: ClipName | FilmClip
  private turn = 0

  private constructor(
    private rig: THREE.Object3D,
    private clips: Record<ClipName | FilmClip, THREE.AnimationClip>,
  ) {
    this.root.add(rig)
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
    const want: [PersonId, string[], number][] = [
      [look.head, ['Head'], look.headHue],
      [look.top, ['Body', 'ArmLeft', 'ArmRight'], look.topHue],
      [look.bottom, ['LegLeft', 'LegRight'], look.bottomHue],
    ]
    if (look.hat !== 'none' && !CAPPED.includes(look.head)) want.push([look.hat, ['Hat'], look.hatHue])
    if (look.glasses !== 'none') want.push([look.glasses, ['Glasses', 'Glasses_1', 'Glasses_2', 'Sunglasses'], 0])
    if (look.bag !== 'none') want.push([look.bag, ['Backpack'], look.bagHue])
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
    want.forEach(([id, parts, hue], i) => {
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
        const m = new THREE.SkinnedMesh(src.geometry, withHue(src.material as THREE.Material, hue))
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
    this.current = undefined
    this.name = undefined
  }

  play(name: ClipName | FilmClip, { fade = 0.18, once = false, speed = 1 } = {}) {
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
