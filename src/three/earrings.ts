import * as THREE from 'three'
import type { Look } from '@/characters/look'

type Kind = Exclude<Look['ear'], 'none'>
/** 납작한 모양을 도톰하게 */
const plump = (sh: THREE.Shape, depth: number, bevel: number) =>
  new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 14 }).translate(0, 0, -depth / 2)
const heart = () => {
  const s = new THREE.Shape()
  s.moveTo(0, -0.032)
  s.bezierCurveTo(-0.05, 0, -0.036, 0.034, -0.016, 0.03)
  s.bezierCurveTo(-0.006, 0.028, 0, 0.02, 0, 0.014)
  s.bezierCurveTo(0, 0.02, 0.006, 0.028, 0.016, 0.03)
  s.bezierCurveTo(0.036, 0.034, 0.05, 0, 0, -0.032)
  return s
}

/** 양쪽 귀에 다는 작은 귀걸이 (차렷 자세 좌표). 긴 단발은 귀가 머리에 덮여서 머리 바깥쪽에 달아요 */
export function makeEarrings(kind: Kind, color: string, longHair: boolean) {
  const g = new THREE.Group()
  const std = (c: string, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.3, ...o })
  const gold = std(color || '#f0bd4a', { metalness: 0.45 })
  const add = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z = 0, ry = 0) => {
    const m = new THREE.Mesh(geo, mat)
    m.position.set(x, y, z)
    m.rotation.y = ry
    m.castShadow = true
    g.add(m)
    return m
  }
  const side = Math.PI / 2
  for (const s of [-1, 1]) {
    // 링은 귓불 옆에
    const y = longHair ? 1.38 : 1.425
    const z = longHair ? 0.05 : 0.012
    // 나머지는 귓불 앞면에 붙어서 정면에서 보여요. 긴 단발은 옆머리 위에
    const [fx, fy, fz] = longHair ? [s * 0.5, 1.36, 0.255] : [s * 0.487, 1.425, 0.05]
    if (kind === 'ball') add(new THREE.SphereGeometry(0.03, 16, 12), gold, fx, fy, fz)
    if (kind === 'gem') {
      add(new THREE.CylinderGeometry(0.034, 0.029, 0.016, 18).rotateX(side), std('#f0bd4a', { metalness: 0.45 }), fx, fy, fz)
      add(
        new THREE.OctahedronGeometry(0.027, 1),
        std(color || '#d8f3ff', { roughness: 0.05, metalness: 0.1, emissive: color || '#8fd8f5', emissiveIntensity: 0.3 }),
        fx,
        fy,
        fz + 0.012,
      )
    }
    // 귓불에 딱 붙는 링. 옆에서 보면 동그래요
    if (kind === 'huggie') add(new THREE.TorusGeometry(0.042, 0.0135, 10, 26), gold, s * (longHair ? 0.572 : 0.485), y - 0.035, z - 0.01, side)
    if (kind === 'heart') add(plump(heart(), 0.012, 0.007), std(color || '#f2607a', { roughness: 0.25 }), fx, fy, fz + 0.006)
    if (kind === 'flower') {
      const petal = std(color || '#fff8ee', { roughness: 0.5 })
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 + side
        add(new THREE.SphereGeometry(0.019, 12, 10).scale(1, 1, 0.55), petal, fx + Math.cos(a) * 0.026, fy + Math.sin(a) * 0.026, fz)
      }
      add(new THREE.SphereGeometry(0.014, 12, 10), std('#ffc83a'), fx, fy, fz + 0.01)
    }
    // 이어커프는 한쪽 귀에만
    if (kind === 'cuff' && s > 0) {
      if (longHair) {
        add(new THREE.TorusGeometry(0.036, 0.013, 8, 22), gold, s * 0.575, y + 0.06, z, side)
        continue
      }
      // 귓바퀴 가장자리를 앞뒤로 감싸는 이어커프 하나. 귀는 가로 0.085, 세로 0.16짜리 타원이에요
      const a = (30 * Math.PI) / 180
      const m = add(new THREE.TorusGeometry(0.052, 0.0135, 10, 26), gold, s * (0.455 + Math.cos(a) * 0.043), 1.52 + Math.sin(a) * 0.112, -0.015)
      const out = new THREE.Vector3(s * Math.cos(a) * 0.16, Math.sin(a) * 0.085, 0).normalize()
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(-out.y, out.x, 0))
    }
  }
  return g
}
