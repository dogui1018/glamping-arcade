import * as THREE from 'three'

/**
 * 가운데가 밝고 가장자리로 갈수록 사라지는 동그라미. 불빛과 그림자에 써요.
 * 캔버스에 그리면 아이폰 사파리가 사생활 보호용 잡티를 섞어서 점점이 보여요. 그래서 숫자로 바로 만들어요
 */
export function softDot(stops: [at: number, alpha: number][], color: [number, number, number] = [255, 255, 255]) {
  const n = 128
  const data = new Uint8Array(n * n * 4)
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const r = Math.min(1, Math.hypot(x + 0.5 - n / 2, y + 0.5 - n / 2) / (n / 2))
      const k = Math.max(
        1,
        stops.findIndex(([at]) => at >= r),
      )
      const [[a0, v0], [a1, v1]] = [stops[k - 1], stops[k]]
      const v = v0 + (v1 - v0) * Math.min(1, Math.max(0, (r - a0) / (a1 - a0)))
      data.set([...color, Math.round(v * 255)], (y * n + x) * 4)
    }
  const t = new THREE.DataTexture(data, n, n)
  t.colorSpace = THREE.SRGBColorSpace
  t.magFilter = THREE.LinearFilter
  t.minFilter = THREE.LinearMipmapLinearFilter
  t.generateMipmaps = true
  t.needsUpdate = true
  return t
}
