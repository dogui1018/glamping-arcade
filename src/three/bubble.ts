import * as THREE from 'three'
import { BODY_FONT, TITLE_FONT } from '@/config/fonts'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { bragText, type Brag } from '@/game/brag'
import { catchModel, lootModel } from './fishing'
import { sheep } from './newyear'

/** 머리 위에 뜨는 말풍선과 자랑 카드. 아래 꼬리 끝이 머리를 가리켜요 */
type G = CanvasRenderingContext2D
const BODY = BODY_FONT
const TAIL = 24

/** 꼬리 달린 둥근 네모 */
function shape(g: G, x: number, y: number, w: number, h: number, r: number) {
  const m = x + w / 2
  g.beginPath()
  g.moveTo(m - 20, y + h)
  g.arcTo(x, y + h, x, y, r)
  g.arcTo(x, y, x + w, y, r)
  g.arcTo(x + w, y, x + w, y + h, r)
  g.arcTo(x + w, y + h, x, y + h, r)
  g.lineTo(m + 20, y + h)
  g.quadraticCurveTo(m + 6, y + h + 5, m, y + h + TAIL)
  g.quadraticCurveTo(m - 6, y + h + 5, m - 20, y + h)
  g.closePath()
}
function sprite(c: HTMLCanvasElement, unit: number) {
  const map = new THREE.CanvasTexture(c)
  map.colorSpace = THREE.SRGBColorSpace
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, depthTest: false, transparent: true, fog: false, toneMapped: false }))
  s.userData = { w: c.width * unit, h: c.height * unit }
  s.scale.set(s.userData.w, s.userData.h, 1)
  s.center.set(0.5, 0)
  s.renderOrder = 60
  return s
}

/** 한글 글씨체는 글자 묶음별로 받아 와요. 쓸 글자를 먼저 받아 두지 않으면 몇 글자만 다른 모양으로 나와요 */
export const readyFonts = (text: string) =>
  Promise.race([
    Promise.all([`42px ${TITLE_FONT}`, `500 31px ${BODY}`, `700 40px ${BODY}`].map((f) => document.fonts.load(f, text))),
    new Promise((r) => setTimeout(r, 2500)),
  ]).catch(() => {})

/** 보통 말: 크림색 말풍선 */
export function chatBubble(text: string) {
  const c = document.createElement('canvas')
  const g = c.getContext('2d')!
  const font = `500 34px ${BODY}`
  g.font = font
  const lines = ['']
  for (const ch of text) {
    const last = lines.length - 1
    if (g.measureText(lines[last] + ch).width > 400) {
      // 되도록 띄어쓰기에서 줄을 바꿔요
      const cut = lines[last].lastIndexOf(' ')
      const rest = cut > 5 && ch !== ' ' ? lines[last].slice(cut + 1) : ''
      if (rest) lines[last] = lines[last].slice(0, cut)
      lines.push((rest + ch).trimStart())
    } else lines[last] += ch
  }
  const w = Math.ceil(Math.max(...lines.map((l) => g.measureText(l).width))) + 56
  const h = lines.length * 44 + 28
  c.width = Math.max(w, 100) + 12
  c.height = h + TAIL + 12
  g.font = font
  shape(g, 6, 5, c.width - 12, h, 26)
  g.fillStyle = '#fffaf0'
  g.fill()
  g.lineWidth = 4
  g.strokeStyle = '#3a2f5c'
  g.stroke()
  g.fillStyle = '#33284f'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  lines.forEach((l, i) => g.fillText(l, c.width / 2, 5 + 14 + 23 + i * 44))
  return sprite(c, 0.0076)
}

/** 3D 모형을 작은 그림으로 찍어요 (배경은 투명) */
const SHOT = 256
export function snap(renderer: THREE.WebGLRenderer, o: THREE.Object3D, turn: number) {
  const scene = new THREE.Scene()
  const hold = new THREE.Group()
  hold.add(o)
  hold.rotation.y = turn
  scene.add(hold, new THREE.HemisphereLight('#ffffff', '#b8a8c8', 2.4))
  const sun = new THREE.DirectionalLight('#fff4e0', 2.6)
  sun.position.set(-2, 4, 5)
  scene.add(sun)
  const box = new THREE.Box3().setFromObject(hold)
  const mid = box.getCenter(new THREE.Vector3())
  const size = box.getSize(new THREE.Vector3())
  const r = Math.max(size.x, size.y) * 0.54
  const cam = new THREE.OrthographicCamera(-r, r, r, -r, 0.1, 40)
  cam.position.set(mid.x, mid.y, mid.z + 15)
  const target = new THREE.WebGLRenderTarget(SHOT, SHOT, { samples: 4 })
  const [color, alpha] = [renderer.getClearColor(new THREE.Color()), renderer.getClearAlpha()]
  renderer.setClearColor(0, 0)
  renderer.setRenderTarget(target)
  renderer.clear()
  renderer.render(scene, cam)
  const raw = new Uint8Array(SHOT * SHOT * 4)
  renderer.readRenderTargetPixels(target, 0, 0, SHOT, SHOT, raw)
  renderer.setRenderTarget(null)
  renderer.setClearColor(color, alpha)
  target.dispose()
  hold.traverse((m) => {
    if (!(m instanceof THREE.Mesh)) return
    m.geometry.dispose()
    ;(m.material as THREE.Material).dispose()
  })
  const c = document.createElement('canvas')
  c.width = c.height = SHOT
  const g = c.getContext('2d')!
  const img = g.createImageData(SHOT, SHOT)
  for (let y = 0; y < SHOT; y++)
    for (let x = 0; x < SHOT; x++) {
      const from = ((SHOT - 1 - y) * SHOT + x) * 4
      const to = (y * SHOT + x) * 4
      // 화면에 보이는 밝기로 바꿔요
      for (let k = 0; k < 3; k++) img.data[to + k] = 255 * Math.min(1, raw[from + k] / 255) ** (1 / 2.2)
      img.data[to + 3] = raw[from + 3]
    }
  g.putImageData(img, 0, 0)
  return c
}

function marshmallow(level: number) {
  const g = new THREE.Group()
  const m = (color: string) => new THREE.MeshStandardMaterial({ color, roughness: 0.8 })
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.3, 10), m('#a87445'))
  stick.position.y = -0.55
  const puff = new THREE.Mesh(new RoundedBoxGeometry(0.86, 1, 0.86, 6, 0.3), m(['#fff8ec', '#f8dfb0', '#dc9a4e', '#3a2a28'][level]))
  puff.position.y = 0.5
  g.add(stick, puff)
  if (level === 2) {
    const mark = new THREE.Mesh(new RoundedBoxGeometry(0.88, 0.3, 0.88, 5, 0.14), m('#a8622a'))
    mark.position.y = 0.72
    g.add(mark)
  }
  g.rotation.z = -0.5
  return g
}

const [W, H] = [560, 184]
/** 배경: 낚시는 물속, 마시멜로는 모닥불 밤, 운세는 붉은 비단과 종이 */
function backdrop(g: G, b: Brag) {
  const fill = (stops: string[]) => {
    const l = g.createLinearGradient(0, 0, 0, H)
    stops.forEach((s, i) => l.addColorStop(i / (stops.length - 1), s))
    g.fillStyle = l
    g.fillRect(0, 0, W + 20, H + 60)
  }
  if (b.type === 'fish') {
    fill(['#8fdcf0', '#3f9fd0', '#1f5f9c'])
    g.globalAlpha = 0.2
    g.fillStyle = '#ffffff'
    for (const [x, w] of [
      [60, 46],
      [190, 30],
      [350, 60],
      [480, 34],
    ]) {
      g.beginPath()
      g.moveTo(x, 0)
      g.lineTo(x + w, 0)
      g.lineTo(x + w - 70, H + 30)
      g.lineTo(x - 90, H + 30)
      g.fill()
    }
    g.globalAlpha = 0.6
    g.strokeStyle = '#ffffff'
    g.lineWidth = 3
    for (const [x, y, r] of [
      [196, 22, 6],
      [186, 40, 3.5],
      [528, 122, 9],
      [506, 146, 5],
      [538, 92, 4],
      [26, 150, 6],
    ]) {
      g.beginPath()
      g.arc(x, y, r, 0, 7)
      g.stroke()
    }
    g.globalAlpha = 0.55
    g.fillStyle = '#17497c'
    g.beginPath()
    g.moveTo(0, H + 60)
    for (let x = 0; x <= W + 20; x += 20) g.lineTo(x, H - 8 + Math.sin(x / 34) * 8)
    g.lineTo(W + 20, H + 60)
    g.fill()
  } else if (b.type === 'loot') {
    // 보물상자 빛
    fill(['#6a3fa0', '#8d4a8f', '#c9743f'])
    g.globalAlpha = 0.22
    g.fillStyle = '#ffe9a0'
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2
      g.beginPath()
      g.moveTo(98, 94)
      g.lineTo(98 + Math.cos(a) * 700, 94 + Math.sin(a) * 700)
      g.lineTo(98 + Math.cos(a + 0.26) * 700, 94 + Math.sin(a + 0.26) * 700)
      g.fill()
    }
  } else if (b.type === 'roast') {
    fill(['#2c2150', '#6a2f56', '#e0703a'])
    g.fillStyle = '#ffe9b0'
    for (const [x, y, r] of [
      [230, 24, 2],
      [300, 40, 1.6],
      [410, 20, 2.2],
      [470, 52, 1.6],
      [530, 26, 2],
      [40, 28, 2],
    ]) {
      g.beginPath()
      g.arc(x, y, r, 0, 7)
      g.fill()
    }
    const glow = g.createRadialGradient(100, H + 20, 10, 100, H + 20, 210)
    glow.addColorStop(0, 'rgba(255,214,110,0.95)')
    glow.addColorStop(1, 'rgba(255,140,60,0)')
    g.fillStyle = glow
    g.fillRect(0, 0, W, H + 40)
    for (const [x, h, w, col] of [
      [60, 92, 40, '#ff8a3c'],
      [140, 104, 42, '#ff7a34'],
      [100, 74, 34, '#ffd76a'],
    ] as const) {
      g.fillStyle = col
      g.beginPath()
      g.moveTo(x, H + 14 - h)
      g.bezierCurveTo(x + w * 1.5, H - h * 0.35, x + w, H + 24, x, H + 24)
      g.bezierCurveTo(x - w, H + 24, x - w * 1.3, H - h * 0.3, x, H + 14 - h)
      g.fill()
    }
  } else {
    fill(['#d5454a', '#b52d38'])
    g.globalAlpha = 0.28
    g.strokeStyle = '#ffcf7a'
    g.lineWidth = 2.5
    for (let y = 0; y < 5; y++)
      for (let x = 0; x < 9; x++)
        for (const r of [30, 20, 10]) {
          g.beginPath()
          g.arc(x * 70 + (y % 2) * 35, y * 40 + 34, r, Math.PI, 0)
          g.stroke()
        }
    g.globalAlpha = 1
    g.fillStyle = '#fff4dc'
    g.beginPath()
    g.roundRect(196, 20, W - 214, H - 34, 12)
    g.fill()
    g.strokeStyle = '#e0a83e'
    g.lineWidth = 3
    g.stroke()
  }
  g.globalAlpha = 1
}

/** 자랑 카드: 내용에 맞는 배경 + 3D 모형 + 짧은 글 */
export function bragCard(renderer: THREE.WebGLRenderer, b: Brag) {
  const c = document.createElement('canvas')
  c.width = W + 16
  c.height = H + TAIL + 16
  const g = c.getContext('2d')!
  g.translate(8, 6)
  g.save()
  shape(g, 0, 0, W, H, 30)
  g.clip()
  backdrop(g, b)
  const model = b.type === 'fish' ? catchModel(b.kind, b.cm) : b.type === 'loot' ? lootModel(b.loot) : b.type === 'roast' ? marshmallow(b.level) : sheep('#cf3436')
  const swims = b.type === 'fish' && ['crucian', 'smelt', 'trout', 'carp'].includes(b.kind)
  if (swims) model.rotation.z = 1.25 // 매달린 물고기를 헤엄치는 모습으로 눕혀요
  const pic = snap(renderer, model, b.type === 'luck' ? 0.45 : b.type === 'fish' || b.type === 'loot' ? (swims ? 0 : 0.4) : 0)
  g.shadowColor = 'rgba(20,10,40,0.4)'
  g.shadowBlur = 12
  g.shadowOffsetY = 5
  g.drawImage(pic, 12, 8, 172, 172)
  g.restore()
  shape(g, 0, 0, W, H, 30)
  g.lineWidth = 6
  g.strokeStyle = b.type === 'fish' ? '#f2fbff' : b.type === 'roast' ? '#ffd9a0' : '#ffd98a'
  g.stroke()

  const text = bragText(b)
  const luck = b.type === 'luck'
  const x = luck ? 222 : 204
  g.textBaseline = 'alphabetic'
  g.fillStyle = luck ? '#c4343a' : '#ffffff'
  let size = luck ? 48 : 46
  do g.font = `${size}px ${TITLE_FONT}`
  while (g.measureText(text.title).width > W - x - 44 && size-- > 24)
  if (!luck) {
    g.shadowColor = 'rgba(15,10,40,0.45)'
    g.shadowBlur = 6
    g.shadowOffsetY = 2
  }
  g.fillText(text.title, x, 90)
  g.fillStyle = luck ? '#4a2a22' : '#fff6d8'
  g.font = `500 ${luck ? 28 : 31}px ${BODY}`
  g.fillText(text.line, x, 136)
  return sprite(c, 0.0078)
}
