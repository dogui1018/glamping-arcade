/** 호수의 가운데와 반지름 (타원) */
export const LAKE = { x: 25, z: 5, rx: 11, rz: 14 }
export const inLake = (x: number, z: number, pad = 0) => ((x - LAKE.x) / (LAKE.rx + pad)) ** 2 + ((z - LAKE.z) / (LAKE.rz + pad)) ** 2 < 1
/** 물가 밖으로 나간 자리를 물속으로 당겨요. deep은 물가까지를 1로 봤을 때 어디까지 갈 수 있는지 */
export function keepInLake(p: { x: number; z: number }, deep: number) {
  const [dx, dz] = [p.x - LAKE.x, p.z - LAKE.z]
  const far = Math.hypot(dx / LAKE.rx, dz / LAKE.rz)
  if (far <= deep) return
  p.x = LAKE.x + (dx * deep) / far
  p.z = LAKE.z + (dz * deep) / far
}
