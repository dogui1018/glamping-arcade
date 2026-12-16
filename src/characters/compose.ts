'use client'

import { PARTY_DATA } from './partyData'
import { lookKey, type Look, type PartyId } from './look'

/**
 * 꾸미기 설정대로 캐릭터를 캔버스에 그려요 (브라우저 전용).
 * 시트에서 오린 캐릭터 + 부위 지도(빨강 머리카락, 초록 옷, 파랑 스카프)로 색을 바꾸고,
 * 안경·볼터치·파티모자·스카프·손에 든 소품을 얹어요.
 */

const CH = '/game/chars'
const PROP_IMG: Record<string, string> = {
  lantern: '/game/ui/item_lantern.png',
  camera: '/game/ui/item_camera.png',
  sparkler: '/game/ui/item_sparkler.png',
  cocoa: '/game/ui/item_cocoa.png',
}

/** 모자와 소품이 들어갈 여백 (캐릭터 원본 px) */
const PAD = { top: 34, left: 14, right: 46, bottom: 4 }

const images = new Map<string, Promise<HTMLImageElement>>()
function loadImage(src: string) {
  let p = images.get(src)
  if (!p) {
    p = new Promise((resolve, reject) => {
      const img = new Image()
      img.onload = () => resolve(img)
      img.onerror = () => reject(new Error(`그림을 못 불러왔어요: ${src}`))
      img.src = src
    })
    images.set(src, p)
  }
  return p
}

function canvas(w: number, h: number) {
  const c = document.createElement('canvas')
  c.width = Math.ceil(w)
  c.height = Math.ceil(h)
  return c
}

function hexRgb(hex: string) {
  const n = parseInt(hex.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

/** 원래 밝기 대비를 살리면서 목표 색으로 (밝은 곳은 밝게, 그늘은 어둡게) */
function recolor(px: Uint8ClampedArray, i: number, rgb: number[], ref: number) {
  const l = 0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2]
  const k = Math.min(1.7, Math.max(0.3, (l / Math.max(ref, 1)) ** 0.85))
  px[i] = Math.min(255, rgb[0] * k)
  px[i + 1] = Math.min(255, rgb[1] * k)
  px[i + 2] = Math.min(255, rgb[2] * k)
}

function tinted(img: HTMLImageElement, hex: string) {
  const c = canvas(img.width, img.height)
  const g = c.getContext('2d')!
  g.drawImage(img, 0, 0)
  const d = g.getImageData(0, 0, c.width, c.height)
  const rgb = hexRgb(hex)
  for (let i = 0; i < d.data.length; i += 4) if (d.data[i + 3] > 0) recolor(d.data, i, rgb, 120)
  g.putImageData(d, 0, 0)
  return c
}

export type Figure = {
  canvas: HTMLCanvasElement
  /** 발바닥 높이 (캔버스 위에서부터 비율) */
  feetY: number
  /** 캐릭터 몸 키 (모자·소품 빼고, 원본 px) */
  bodyH: number
}

const figures = new Map<string, Promise<Figure>>()

/** 한 자세(정면, 서 있기)를 그려요. 같은 설정은 한 번만 그려요. */
export function composeFigure(id: PartyId, look: Look): Promise<Figure> {
  const key = lookKey(id, look)
  let p = figures.get(key)
  if (!p) {
    p = draw(id, look)
    figures.set(key, p)
  }
  return p
}

async function draw(id: PartyId, look: Look): Promise<Figure> {
  const info = PARTY_DATA.chars[id]
  const [base, mask] = await Promise.all([loadImage(`${CH}/${id}_base.png`), loadImage(`${CH}/${id}_mask.png`)])

  // 1) 색 바꾸기
  const body = canvas(info.w, info.h)
  const bg = body.getContext('2d', { willReadFrequently: true })!
  bg.drawImage(base, 0, 0)
  const px = bg.getImageData(0, 0, info.w, info.h)
  const mc = canvas(info.w, info.h).getContext('2d', { willReadFrequently: true })!
  mc.drawImage(mask, 0, 0)
  const mk = mc.getImageData(0, 0, info.w, info.h).data
  const ref = info.ref as Record<string, number>
  const hair = hexRgb(look.hairColor)
  const outfit = hexRgb(look.outfitColor)
  const scarf = look.scarfColor !== 'none' && info.hasScarf ? hexRgb(look.scarfColor) : null
  for (let i = 0; i < px.data.length; i += 4) {
    if (px.data[i + 3] === 0) continue
    if (mk[i] > 127) recolor(px.data, i, hair, ref.hair)
    else if (mk[i + 1] > 127) recolor(px.data, i, outfit, ref.outfit)
    else if (scarf && mk[i + 2] > 127) recolor(px.data, i, scarf, ref.scarf)
  }
  bg.putImageData(px, 0, 0)

  // 2) 얹기
  const out = canvas(info.w + PAD.left + PAD.right, info.h + PAD.top + PAD.bottom)
  const g = out.getContext('2d')!
  const ox = PAD.left
  const oy = PAD.top
  const f = info.face
  g.drawImage(body, ox, oy)

  if (look.blush) {
    g.fillStyle = 'rgba(242, 120, 120, 0.42)'
    for (const s of [-1, 1]) {
      g.beginPath()
      g.ellipse(ox + f.cx + s * f.cheekDx * 0.62, oy + f.eyeY + 13, 6, 3.2, 0, 0, Math.PI * 2)
      g.fill()
    }
  }
  if (!info.hasScarf && look.scarfColor !== 'none') {
    const img = await loadImage(`${CH}/acc_scarf.png`)
    const w = f.cheekDx * 2.1
    const h = (img.height / img.width) * w
    g.drawImage(tinted(img, look.scarfColor), ox + f.cx - w / 2, oy + f.neckY - h * 0.3, w, h)
  }
  if (look.glasses && !info.hasGlasses) {
    const img = await loadImage(`${CH}/acc_glasses.png`)
    const w = f.cheekDx * 2 * 0.98
    const h = (img.height / img.width) * w
    g.drawImage(img, ox + f.cx - w / 2, oy + f.eyeY - h / 2, w, h)
  }
  if (look.hat === 'party') {
    const img = await loadImage(`${CH}/acc_party_hat.png`)
    const h = info.h * 0.2
    const w = (img.width / img.height) * h
    g.save()
    g.translate(ox + f.cx + 10, oy + f.top + 10)
    g.rotate(0.18)
    g.drawImage(img, -w / 2, -h, w, h)
    g.restore()
  }
  if (look.prop !== 'none') {
    const img = await loadImage(PROP_IMG[look.prop])
    const h = info.h * (look.prop === 'lantern' || look.prop === 'sparkler' ? 0.3 : 0.2)
    const w = (img.width / img.height) * h
    g.drawImage(img, ox + f.hand[0] - w * 0.25, oy + f.hand[1] - h * 0.55, w, h)
  }

  return { canvas: out, feetY: (oy + info.h) / out.height, bodyH: info.h }
}

export type Sheet = Figure & { frameW: number; frameH: number }

/**
 * 게임용 12칸 시트: 정면·왼쪽·오른쪽·뒤 × [서기, 걸음A, 걸음B].
 * 시트에는 정면 그림만 있어서 왼쪽은 좌우 반전, 걸음은 몸을 살짝 기울이고 튀어 올라요.
 */
export async function composeSheet(id: PartyId, look: Look): Promise<Sheet> {
  const fig = await composeFigure(id, look)
  const fw = fig.canvas.width + 8
  const fh = fig.canvas.height + 6
  const sheet = canvas(fw * 12, fh)
  const g = sheet.getContext('2d')!
  const feet = fig.feetY * fig.canvas.height + 6
  const poses = [
    { rot: 0, lift: 0 },
    { rot: -0.06, lift: 4 },
    { rot: 0.06, lift: 4 },
  ]
  ;['down', 'left', 'right', 'up'].forEach((facing, fi) => {
    poses.forEach((pose, pi) => {
      g.save()
      g.translate((fi * 3 + pi) * fw + fw / 2, feet)
      if (facing === 'left') g.scale(-1, 1)
      g.rotate(pose.rot)
      g.drawImage(fig.canvas, -fig.canvas.width / 2, -fig.feetY * fig.canvas.height - pose.lift)
      g.restore()
    })
  })
  return { ...fig, canvas: sheet, frameW: fw, frameH: fh, feetY: feet / fh }
}

/** React 미리보기용: 그려진 그림 주소를 모아 두고 바뀌면 알려줘요 */
const urls = new Map<string, string>()
const listeners = new Set<() => void>()
export function figureUrl(id: PartyId, look: Look) {
  const key = lookKey(id, look)
  const u = urls.get(key)
  if (!u && typeof window !== 'undefined') {
    composeFigure(id, look).then((f) => {
      urls.set(key, f.canvas.toDataURL())
      listeners.forEach((l) => l())
    })
  }
  return u
}
export function subscribeFigures(l: () => void) {
  listeners.add(l)
  return () => listeners.delete(l)
}
