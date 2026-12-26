import * as THREE from 'three'
import { BODY_FONT } from '@/config/fonts'

/** 이름표와 말풍선 (항상 카메라를 봐요). 긴 글은 두세 줄로 나눠요 */
export function label(text: string, opts: { bg: string; fg: string; size?: number; wrap?: number; gold?: boolean }) {
  const c = document.createElement('canvas')
  const g = c.getContext('2d')!
  const font = `700 44px ${BODY_FONT}`
  g.font = font
  const lines: string[] = []
  for (let rest = text; rest;) {
    const cut = opts.wrap && rest.length > opts.wrap ? (rest.lastIndexOf(' ', opts.wrap) > 4 ? rest.lastIndexOf(' ', opts.wrap) : opts.wrap) : rest.length
    lines.push(rest.slice(0, cut))
    rest = rest.slice(cut).trimStart()
  }
  const w = Math.ceil(Math.max(...lines.map((l) => g.measureText(l).width))) + 48
  const h = 76 + (lines.length - 1) * 54
  c.width = w
  c.height = h
  g.font = font
  g.fillStyle = opts.bg
  g.beginPath()
  g.roundRect(2, 2, w - 4, h - 4, 26)
  if (opts.gold) {
    // 복주머니를 모두 채운 친구의 금색 이름표
    const l = g.createLinearGradient(0, 0, w, h)
    ;['#fff3b8', '#ffc83a', '#fff6cf', '#f3a91f'].forEach((c, i) => l.addColorStop(i / 3, c))
    g.fillStyle = l
  }
  g.fill()
  if (opts.gold) {
    g.lineWidth = 5
    g.strokeStyle = '#b5651d'
    g.stroke()
  }
  g.fillStyle = opts.gold ? '#6b2f12' : opts.fg
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  lines.forEach((l, i) => g.fillText(l, w / 2, 40 + i * 54))
  const map = new THREE.CanvasTexture(c)
  map.colorSpace = THREE.SRGBColorSpace
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, depthTest: false, transparent: true, fog: false, toneMapped: false }))
  const k = (opts.size ?? 0.52) / 76
  s.scale.set(w * k, h * k, 1)
  s.userData = { w: w * k, h: h * k }
  s.center.set(0.5, 38 / h)
  s.renderOrder = 50
  return s
}
