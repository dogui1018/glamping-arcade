// 엔딩 영화와 낚시에 쓰는 KayKit(CC0) 동작을 골라 담아요. 실행: node scripts/prepare_film_clips.mjs
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { dedup, prune, resample } from '@gltf-transform/functions'
import { statSync } from 'node:fs'

const SRC = '/home/claude/vendor/3d/assets-kaykit-3d-characters/assets/kaykit/character-animations-1.1/Animations/gltf/Rig_Medium'
const clips = {
  MovementBasic: ['Jump_Full_Short'],
  MovementAdvanced: ['Dodge_Left', 'Dodge_Right'],
  Simulation: ['Lie_Idle', 'Push_Ups'],
  CombatMelee: ['Melee_2H_Attack_Spin'],
  Special: ['Skeletons_Taunt'],
  General: ['Hit_A', 'Interact', 'Throw', 'Death_A'],
  Tools: ['Fishing_Cast', 'Fishing_Idle', 'Fishing_Bite', 'Fishing_Struggling', 'Fishing_Catch'],
}
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
for (const [k, keep] of Object.entries(clips)) {
  const doc = await io.read(`${SRC}/Rig_Medium_${k}.glb`)
  for (const a of doc.getRoot().listAnimations()) if (!keep.includes(a.getName())) a.dispose()
  for (const n of doc.getRoot().listNodes()) n.setMesh(null).setSkin(null)
  for (const m of [...doc.getRoot().listMeshes(), ...doc.getRoot().listSkins()]) m.dispose()
  await doc.transform(resample(), prune({ keepLeaves: true }), dedup())
  const out = `public/game3d/chars/film_${k.toLowerCase()}.glb`
  await io.write(out, doc)
  console.log(
    k,
    doc
      .getRoot()
      .listAnimations()
      .map((a) => a.getName())
      .join(),
    (statSync(out).size / 1024) | 0,
    'KB',
  )
}
