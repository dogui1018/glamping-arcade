/**
 * KayKit(CC0) 모델을 게임용 glb로 묶어요: 텍스처는 512px webp, 동작은 쓰는 것만.
 *   node scripts/prepare_3d.mjs <모델 저장소들이 있는 폴더>
 */
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { dedup, prune, resample, textureCompress } from '@gltf-transform/functions'
import sharp from 'sharp'
import fs from 'node:fs'

const V = process.argv[2]
const OUT = 'public/game3d'
const C = `${V}/assets-kaykit-3d-characters/assets/kaykit`
const M5 = `${C}/mystery-monthly-series-5`
const P = (pack) => `${V}/assets-kaykit-3d-props/assets/kaykit/${pack}-bits-1.0/Assets/gltf`
const TREES = `${V}/assets-kaykit-3d-environments/assets/kaykit/forest-nature-pack-1.0/Assets/gltf/Color1`

const chars = {
  mina: `${M5}/10 - April 2025 - Protagonists/characters/Protagonist_A.glb`,
  jun: `${M5}/10 - April 2025 - Protagonists/characters/Protagonist_B.glb`,
  hiker: `${M5}/11 - May 2025 - Hiker/characters/Hiker.glb`,
  driver: `${C}/mystery-monthly-series-4/2 - August 2023 - Driver/character/gltf/Driver.glb`,
  elfa: `${M5}/6 - December 2024 - Helpers/characters/Helper_A.glb`,
  elfb: `${M5}/6 - December 2024 - Helpers/characters/Helper_B.glb`,
  witch: `${M5}/5 - November 2024 - Witch/characters/Witch.glb`,
}
const props = {
  tent: `${M5}/11 - May 2025 - Hiker/assets/gltf/Tent.gltf`,
  fire_base: `${M5}/8 - February 2025 - Caveman/assets/gltf/Campfire_Base.gltf`,
  fire_logs: `${M5}/8 - February 2025 - Caveman/assets/gltf/Campfire_Logs.gltf`,
  ...Object.fromEntries(
    ['lantern', 'hot_chocolate_decorated', 'christmas_tree_decorated', 'present_A_red', 'present_C_blue', 'present_B_green', 'present_E_yellow', 'snowman_A'].map((n) => [
      n,
      `${P('holiday')}/${n}.gltf`,
    ]),
  ),
  ...Object.fromEntries(
    ['couch_pillows', 'armchair_pillows', 'rug_rectangle_stripes_A', 'rug_oval_A', 'table_low', 'monitor', 'gameconsole_handheld', 'pillow_A', 'pillow_B', 'chair_stool_wood'].map(
      (n) => [n, `${P('furniture')}/${n}.gltf`],
    ),
  ),
  ...Object.fromEntries(['pizzabox_open', 'food_burger', 'crate', 'crate_buns'].map((n) => [n, `${P('restaurant')}/${n}.gltf`])),
  ...Object.fromEntries(
    ['Tree_1_A', 'Tree_1_B', 'Tree_4_A', 'Tree_4_B', 'Tree_4_C', 'Tree_7_A', 'Bush_1_A', 'Bush_1_C', 'Bush_1_F', 'Rock_1_A', 'Rock_1_J', 'Grass_1_A', 'Grass_2_A'].map((n) => [
      n.toLowerCase(),
      `${TREES}/${n}_Color1.gltf`,
    ]),
  ),
}
const clips = {
  Rig_Medium_General: ['Idle_A', 'Idle_B'],
  Rig_Medium_MovementBasic: ['Walking_A', 'Running_A'],
  Rig_Medium_Simulation: ['Waving', 'Cheering', 'Sit_Floor_Down', 'Sit_Floor_Idle', 'Sit_Floor_StandUp'],
}

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
async function pack(src, dst, tex = 512) {
  const doc = await io.read(src)
  await doc.transform(dedup(), prune(), textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [tex, tex], quality: 88 }))
  await io.write(`${OUT}/${dst}.glb`, doc)
}
fs.rmSync(OUT, { recursive: true, force: true })
fs.mkdirSync(`${OUT}/chars`, { recursive: true })
fs.mkdirSync(`${OUT}/props`)
for (const [k, f] of Object.entries(chars)) await pack(f, `chars/${k}`, 1024)
for (const [k, f] of Object.entries(props)) await pack(f, `props/${k.toLowerCase()}`)
for (const [k, keep] of Object.entries(clips)) {
  const doc = await io.read(`${C}/character-animations-1.1/Animations/gltf/Rig_Medium/${k}.glb`)
  for (const a of doc.getRoot().listAnimations()) if (!keep.includes(a.getName())) a.dispose()
  for (const n of doc.getRoot().listNodes()) n.setMesh(null).setSkin(null)
  for (const m of [...doc.getRoot().listMeshes(), ...doc.getRoot().listSkins()]) m.dispose()
  await doc.transform(resample(), prune({ keepLeaves: true }), dedup())
  await io.write(`${OUT}/chars/${k.replace('Rig_Medium_', 'anim_').toLowerCase()}.glb`, doc)
}
fs.copyFileSync(`${V}/assets-kaykit-3d-characters/LICENSES/KayKit-CC0-License.txt`, `${OUT}/LICENSE-KayKit-CC0.txt`)
