import * as THREE from 'three'
import type { Look } from '@/characters/look'

/** 양쪽 귀에 다는 귀걸이 (차렷 자세 좌표). 긴 단발은 귀가 머리에 덮여서 머리 바깥쪽에 달아요 */
export function makeEarrings(kind: Exclude<Look['ear'], 'none'>, color: string, longHair: boolean) {
  const g = new THREE.Group()
  const metal = new THREE.MeshStandardMaterial({ color: color || '#f5c451', metalness: 0.45, roughness: 0.3 })
  const add = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z = 0, ry = 0) => {
    const m = new THREE.Mesh(geo, mat)
    m.position.set(x, y, z)
    m.rotation.y = ry
    m.castShadow = true
    g.add(m)
    return m
  }
  const side = Math.PI / 2 // 링과 별은 옆에서 볼 때 제 모양이 보이게 돌려요
  for (const s of [-1, 1]) {
    // 귓불 자리
    const x = s * (longHair ? 0.6 : 0.49)
    const y = 1.39
    const z = longHair ? 0.06 : 0.0
    if (kind === 'stud')
      add(
        new THREE.OctahedronGeometry(0.058),
        color ? metal : new THREE.MeshStandardMaterial({ color: '#8fe0ff', roughness: 0.12, metalness: 0.1, emissive: '#3a9cc8', emissiveIntensity: 0.35 }),
        x + s * 0.025,
        y + 0.02,
        z + 0.035,
      )
    if (kind === 'hoop') add(new THREE.TorusGeometry(0.078, 0.017, 10, 28), metal, x + s * 0.004, y - 0.04, z, side)
    if (kind === 'big') add(new THREE.TorusGeometry(0.13, 0.019, 10, 36), metal, x + s * 0.004, y - 0.095, z, side)
    if (kind === 'star') {
      const sh = new THREE.Shape()
      for (let i = 0; i < 10; i++) {
        const [a, r] = [(i / 10) * Math.PI * 2 + Math.PI / 2, i % 2 ? 0.045 : 0.1]
        if (i) sh.lineTo(Math.cos(a) * r, Math.sin(a) * r)
        else sh.moveTo(Math.cos(a) * r, Math.sin(a) * r)
      }
      const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.02, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2 }).translate(0, 0, -0.01)
      add(new THREE.CylinderGeometry(0.008, 0.008, 0.07, 6), metal, x + s * 0.012, y - 0.03, z)
      add(geo, metal, x + s * 0.012, y - 0.15, z, side)
    }
    if (kind === 'drop') {
      add(new THREE.SphereGeometry(0.024, 12, 10), metal, x + s * 0.016, y, z + 0.02)
      add(new THREE.CylinderGeometry(0.007, 0.007, 0.08, 6), metal, x + s * 0.016, y - 0.045, z + 0.02)
      add(
        new THREE.SphereGeometry(0.058, 18, 14),
        color ? metal : new THREE.MeshStandardMaterial({ color: '#fff6ec', roughness: 0.2, metalness: 0.15 }),
        x + s * 0.016,
        y - 0.135,
        z + 0.02,
      )
    }
    if (kind === 'pierce') {
      if (longHair) {
        for (const [r, py] of [
          [0.045, 1.42],
          [0.038, 1.32],
        ])
          add(new THREE.TorusGeometry(r, 0.014, 8, 22), metal, s * 0.585, py, z, side)
        continue
      }
      // 귓바퀴 가장자리를 앞뒤로 감싸는 링 두 개. 귀는 가로 0.085, 세로 0.16짜리 타원이에요
      for (const [deg, r] of [
        [56, 0.058],
        [14, 0.058],
      ]) {
        const a = (deg * Math.PI) / 180
        const m = add(new THREE.TorusGeometry(r, 0.0145, 10, 26), metal, s * (0.455 + Math.cos(a) * 0.043), 1.52 + Math.sin(a) * 0.112, -0.015)
        // 링의 구멍이 가장자리를 따라 놓이게 세워요
        const out = new THREE.Vector3(s * Math.cos(a) * 0.16, Math.sin(a) * 0.085, 0).normalize()
        const along = new THREE.Vector3(-out.y, out.x, 0)
        m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), along)
      }
    }
  }
  return g
}
