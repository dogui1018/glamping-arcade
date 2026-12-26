import * as THREE from 'three'

/** 한국 시각에 따라 하늘과 빛이 바뀌어요. 한겨울이라 7시 반쯤 해가 뜨고 5시 반쯤 져요. */
export type Light = {
  top: THREE.Color
  mid: THREE.Color
  low: THREE.Color
  sun: THREE.Color
  sunPower: number
  fill: THREE.Color
  ground: THREE.Color
  fillPower: number
  /** 0 = 낮, 1 = 한밤. 별, 달, 등불, 폭죽에 써요 */
  night: number
}
type Key = { h: number; top: string; mid: string; low: string; sun: string; sunPower: number; fill: string; ground: string; fillPower: number; night: number }
const KEYS: Key[] = [
  { h: 0, top: '#0c1033', mid: '#383380', low: '#9e5c9e', sun: '#a9b8ff', sunPower: 1.5, fill: '#8f9bff', ground: '#4c4a3a', fillPower: 1.25, night: 1 },
  { h: 6.2, top: '#0c1033', mid: '#383380', low: '#9e5c9e', sun: '#a9b8ff', sunPower: 1.4, fill: '#8f9bff', ground: '#4c4a3a', fillPower: 1.25, night: 1 },
  { h: 7.4, top: '#3d5aa8', mid: '#c98fb0', low: '#ffc18a', sun: '#ffc08a', sunPower: 2, fill: '#c3bfe8', ground: '#7a6a58', fillPower: 1.5, night: 0.35 },
  { h: 8.6, top: '#3f8fdc', mid: '#8fc7f2', low: '#e8f0ee', sun: '#fff0d2', sunPower: 2.7, fill: '#d7e8ff', ground: '#8c8a68', fillPower: 1.75, night: 0 },
  { h: 15.6, top: '#3f8fdc', mid: '#8fc7f2', low: '#e8f0ee', sun: '#fff0d2', sunPower: 2.7, fill: '#d7e8ff', ground: '#8c8a68', fillPower: 1.75, night: 0 },
  { h: 17.2, top: '#46549f', mid: '#e58d7c', low: '#ffbe6e', sun: '#ffa763', sunPower: 2.2, fill: '#d8b6cf', ground: '#7a5f52', fillPower: 1.45, night: 0.3 },
  { h: 18.4, top: '#151a4a', mid: '#4d3f8f', low: '#c06a92', sun: '#a9b0ff', sunPower: 1.45, fill: '#969cf6', ground: '#4c4a3a', fillPower: 1.25, night: 0.95 },
  { h: 24, top: '#0c1033', mid: '#383380', low: '#9e5c9e', sun: '#a9b8ff', sunPower: 1.5, fill: '#8f9bff', ground: '#4c4a3a', fillPower: 1.25, night: 1 },
]

/** 지금 한국 시각 (0~24). 주소에 ?hour=14 를 붙이면 그 시각으로 볼 수 있어요 */
export function hourNow() {
  const forced = Number(new URLSearchParams(location.search).get('hour') ?? NaN)
  if (Number.isFinite(forced)) return ((forced % 24) + 24) % 24
  return (((Date.now() / 3_600_000 + 9) % 24) + 24) % 24
}

export function lightAt(h: number): Light {
  const i = Math.max(
    1,
    KEYS.findIndex((k) => k.h > h),
  )
  const [a, b] = [KEYS[i - 1], KEYS[i]]
  const u = (h - a.h) / (b.h - a.h)
  const c = (x: string, y: string) => new THREE.Color(x).lerp(new THREE.Color(y), u)
  const n = (x: number, y: number) => x + (y - x) * u
  return {
    top: c(a.top, b.top),
    mid: c(a.mid, b.mid),
    low: c(a.low, b.low),
    sun: c(a.sun, b.sun),
    sunPower: n(a.sunPower, b.sunPower),
    fill: c(a.fill, b.fill),
    ground: c(a.ground, b.ground),
    fillPower: n(a.fillPower, b.fillPower),
    night: n(a.night, b.night),
  }
}
