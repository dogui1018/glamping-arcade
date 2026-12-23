'use client'

import { PARTY_DATA } from './partyData'
import { TINTABLE_HATS, lookKey, type Look, type PartyId } from './look'

/**
 * 꾸미기 설정대로 캐릭터를 캔버스에 그려요 (브라우저 전용).
 * 머리(4종)와 몸(4종)을 목에서 이어 붙이고, 부위 지도(_l.png)로 색을 바꿔요.
 * 정면·뒷면 그림은 따로 있고, 옆모습은 정면 그림을 원통처럼 돌려서 만들어요.
 * 걷기는 두 다리를 몸에서 떼어 따로 움직여요.
 */

const CH = '/game/chars'
const HAIR = 1
const OUTFIT = 2
const SCARF = 3
const PANTS = 4
const SHOES = 5
const SKIN = 6

/** 한 칸 크기와 기준점 (캐릭터 원본 px) */
const FW = 208
const FH = 330
const MID = FW / 2
const FEET = FH - 6
/** 머리 캔버스 안의 목 높이 */
const HEAD_NECK = 200
const HEAD_H = 236
/** 몸 캔버스 안의 목 높이 */
const BODY_NECK = 30
const BODY_H = 190
/** 게임에서 키를 재는 기준 (원본 캐릭터 평균 키) */
const BODY_REF_H = 255

export type Facing = 'down' | 'left' | 'right' | 'up'
export const FACINGS: readonly Facing[] = ['down', 'left', 'right', 'up']
/** 방향마다 칸 수: 서기 1 + 걷기 8 */
export const FRAMES = 9

type Ref = Record<string, number>
const images = new Map<string, Promise<HTMLImageElement>>()
function loadImage(src: string) {
  let p = images.get(src)
  if (!p) {
    p = new Promise((resolve, reject) => {
      const img = new Image()
      img.onload = () => resolve(img)
      img.onerror = () => {
        images.delete(src) // 신호가 약해서 실패했으면 다음에 다시 받아요
        reject(new Error(`그림을 못 불러왔어요: ${src}`))
      }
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
const ctx = (c: HTMLCanvasElement) => c.getContext('2d', { willReadFrequently: true })!

function hexRgb(hex: string) {
  const n = parseInt(hex.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

/** 원래 밝기 대비를 살리면서 목표 색으로 (밝은 곳은 밝게, 그늘은 어둡게) */
function recolor(px: Uint8ClampedArray, i: number, rgb: number[], ref: number) {
  const l = 0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2]
  const k = Math.min(1.6, Math.max(0.3, (l / Math.max(ref, 1)) ** 0.85))
  for (let j = 0; j < 3; j++) px[i + j] = Math.min(255, rgb[j] * k)
}

/** 부위 지도를 보고 색을 바꾼 조각 */
async function painted(name: string, colors: Record<number, { hex: string; ref: number }>) {
  const [img, lab] = await Promise.all([loadImage(`${CH}/${name}.png`), loadImage(`${CH}/${name}_l.png`)])
  const c = canvas(img.width, img.height)
  const g = ctx(c)
  g.drawImage(lab, 0, 0)
  const labels = g.getImageData(0, 0, c.width, c.height).data
  g.clearRect(0, 0, c.width, c.height)
  g.drawImage(img, 0, 0)
  const d = g.getImageData(0, 0, c.width, c.height)
  const rgb = Object.fromEntries(
    Object.entries(colors)
      .filter(([, v]) => v.hex.startsWith('#'))
      .map(([k, v]) => [k, hexRgb(v.hex)]),
  )
  for (let i = 0; i < d.data.length; i += 4) {
    const t = rgb[labels[i]]
    if (t && d.data[i + 3] > 0) recolor(d.data, i, t, colors[labels[i]].ref)
  }
  g.putImageData(d, 0, 0)
  return c
}

function tinted(img: HTMLImageElement | HTMLCanvasElement, hex: string, ref = 120) {
  const c = canvas(img.width, img.height)
  const g = ctx(c)
  g.drawImage(img, 0, 0)
  const d = g.getImageData(0, 0, c.width, c.height)
  const rgb = hexRgb(hex)
  for (let i = 0; i < d.data.length; i += 4) if (d.data[i + 3] > 0) recolor(d.data, i, rgb, ref)
  g.putImageData(d, 0, 0)
  return c
}

/** 표정: 원래 눈을 피부색으로 덮고 도트로 다시 그려요 */
function drawFace(g: CanvasRenderingContext2D, look: Look, eyeY: number, eyeDx: number, skin: string) {
  if (look.face === 'basic') return
  const P = 2.5
  const INK = '#3A1E2C'
  const dots = (cx: number, rows: string[], palette: Record<string, string>) => {
    const w = rows[0].length
    rows.forEach((row, y) =>
      [...row].forEach((ch, x) => {
        if (!palette[ch]) return
        g.fillStyle = palette[ch]
        g.fillRect(Math.round(cx + (x - w / 2) * P), Math.round(eyeY + (y - rows.length / 2) * P), Math.ceil(P), Math.ceil(P))
      }),
    )
  }
  const happy = ['..###..', '.#...#.', '#.....#']
  const sleepy = ['#######', '.#####.', '..#.#..']
  const wide = ['.###.', '#####', '#o###', '#####', '#####', '.###.']
  const star = ['...y...', '...y...', '.yywyy.', 'yywwwyy', '.yywyy.', '...y...', '...y...']
  for (const s of [-1, 1]) {
    const cx = MID + s * eyeDx
    if (look.face === 'wink' && s < 0) continue
    g.fillStyle = skin
    g.beginPath()
    g.ellipse(cx, eyeY, 10, 11, 0, 0, Math.PI * 2)
    g.fill()
    if (look.face === 'smile' || look.face === 'wink') dots(cx, happy, { '#': INK })
    if (look.face === 'sleepy') dots(cx, sleepy, { '#': INK })
    if (look.face === 'surprised') dots(cx, wide, { '#': INK, o: '#FFFFFF' })
    if (look.face === 'star') dots(cx, star, { y: '#F0A63A', w: '#FFF3C4' })
  }
}

async function buildHead(look: Look, back: boolean) {
  const info = PARTY_DATA.chars[look.hairStyle]
  const ref = info.ref as Ref
  const part = await painted(`${look.hairStyle}_head${back ? 'B' : ''}`, { [HAIR]: { hex: look.hairColor, ref: ref.hair }, [SKIN]: { hex: look.skinColor, ref: ref.skin } })
  const c = canvas(FW, HEAD_H)
  const g = ctx(c)
  g.drawImage(part, MID - info.cx, HEAD_NECK - info.neckY)
  const eyeY = HEAD_NECK - info.neckY + info.eyeY

  // 머리를 덮는 모자는 밖으로 나온 윗머리를 지워요
  if (['beanie', 'beret', 'santa'].includes(look.hat)) {
    const line = eyeY - (look.hat === 'beanie' ? 34 : 38)
    g.clearRect(0, 0, FW, line - 12)
    g.clearRect(0, 0, MID - 52, line)
    g.clearRect(MID + 52, 0, FW, line)
  }
  // 머리와 옷 조합에 따라 비는 목을 채워요
  g.globalCompositeOperation = 'destination-over'
  g.fillStyle = look.skinColor === 'base' ? '#D9966F' : look.skinColor
  g.fillRect(MID - 14, HEAD_NECK - 24, 28, 22)
  g.globalCompositeOperation = 'source-over'
  if (!back) {
    const skin = look.skinColor === 'base' ? `rgb(${info.skin.join(',')})` : look.skinColor
    drawFace(g, look, eyeY, info.eyeDx, skin)
    if (look.blush) {
      g.fillStyle = 'rgba(242, 110, 110, 0.4)'
      for (const s of [-1, 1]) {
        g.beginPath()
        g.ellipse(MID + s * info.cheekDx * 0.66, eyeY + 14, 6.5, 3.4, 0, 0, Math.PI * 2)
        g.fill()
      }
    }
    if (look.glasses) {
      const img = await loadImage(`${CH}/acc_glasses.png`)
      const w = info.cheekDx * 2.3
      const h = (img.height / img.width) * w
      g.drawImage(img, MID - w / 2, eyeY - h * 0.5, w, h)
    }
  }
  return { head: c, eyeY }
}

/** 모자는 돌린 머리 위에 따로 씌워요 (옆모습에서 찌그러지지 않게) */
async function putHat(c: HTMLCanvasElement, look: Look, eyeY: number, side: boolean) {
  const g = ctx(c)
  g.save()
  if (side) {
    g.translate(MID, 0)
    g.scale(0.93, 1)
    g.translate(-MID, 0)
  }
  if (look.hat === 'party') {
    const img = await loadImage(`${CH}/acc_party_hat.png`)
    const h = 58
    const w = (img.width / img.height) * h
    g.save()
    g.translate(MID + 8, eyeY - 62)
    g.rotate(0.16)
    g.drawImage(img, -w / 2, -h, w, h)
    g.restore()
  } else if (look.hat !== 'none') {
    const m = PARTY_DATA.hats[look.hat]
    const tint = TINTABLE_HATS.includes(look.hat) && look.hatColor !== 'base'
    const img = tint ? await painted(`hat_${look.hat}`, { 7: { hex: look.hatColor, ref: m.ref } }) : await loadImage(`${CH}/hat_${look.hat}.png`)
    g.drawImage(img, MID + m.dx, eyeY + m.dy)
  }
  g.restore()
  return c
}

/** 몸통(팔·손 포함)과 왼쪽·오른쪽 다리 */
async function buildBody(look: Look, back: boolean) {
  const info = PARTY_DATA.chars[look.outfitStyle]
  const ref = info.ref as Ref
  const part = await painted(`${look.outfitStyle}_body${back ? 'B' : ''}`, {
    [OUTFIT]: { hex: look.outfitColor, ref: ref.outfit },
    [SCARF]: { hex: look.scarfColor, ref: ref.scarf },
    [PANTS]: { hex: look.pantsColor, ref: ref.pants },
    [SHOES]: { hex: look.shoesColor, ref: ref.shoes },
    [SKIN]: { hex: look.skinColor, ref: 214 },
  })
  const ox = MID - info.cx
  const oy = BODY_NECK - info.neckY
  const hip = info.hipY + oy
  const torso = canvas(FW, BODY_H)
  const tg = ctx(torso)
  tg.drawImage(part, ox, oy)
  tg.clearRect(MID - 42, hip + 3, 84, BODY_H)
  const leg = (left: boolean) => {
    const c = canvas(FW, BODY_H)
    const g = ctx(c)
    g.drawImage(part, ox, oy)
    g.clearRect(0, 0, FW, hip - 3)
    g.clearRect(0, 0, left ? MID - 42 : MID, BODY_H)
    g.clearRect(left ? MID : MID + 42, 0, FW, BODY_H)
    return c
  }
  if (!info.hasScarf && look.scarfColor !== 'none') {
    const img = await loadImage(`${CH}/acc_scarf.png`)
    const w = 70
    const h = (img.height / img.width) * w
    if (back) tg.drawImage(tinted(img, look.scarfColor), 0, 0, img.width, img.height * 0.42, MID - w / 2, BODY_NECK - 13, w, h * 0.42)
    else tg.drawImage(tinted(img, look.scarfColor), MID - w / 2, BODY_NECK - 13, w, h)
  }
  return { torso, legs: [leg(true), leg(false)], hip, feet: info.feetY + oy, hand: { x: info.hand[0], y: info.hand[1] + oy } }
}

/** 정면 그림을 세로축으로 rot만큼 돌린 것처럼 휘어요 (오른쪽을 봐요). 뒤로 돌아간 쪽은 옆머리를 거울처럼 이어요. */
function turn(src: HTMLCanvasElement, rot: number, squash: number) {
  const { width: w, height: h } = src
  const s = ctx(src).getImageData(0, 0, w, h)
  const S = new Uint32Array(s.data.buffer)
  // 줄마다 가운데에서 왼쪽·오른쪽 끝까지의 거리
  const left = new Float32Array(h)
  const right = new Float32Array(h)
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      if (S[y * w + x] >>> 24 > 127) {
        left[y] = Math.max(left[y], MID - x)
        right[y] = Math.max(right[y], x - MID)
      }
  const mean = (y: number, k: number) => {
    let sum = 0
    let n = 0
    for (let i = Math.max(0, y - k); i <= Math.min(h - 1, y + k); i++)
      if (left[i] + right[i] > 0) {
        sum += (left[i] + right[i]) / 2
        n++
      }
    return sum / Math.max(1, n)
  }
  const out = new ImageData(w, h)
  const O = new Uint32Array(out.data.buffer)
  for (let y = 0; y < h; y++) {
    if (left[y] + right[y] === 0) continue
    // R: 돌린 뒤의 폭 (귀처럼 툭 튀어나온 줄은 눌러요), rl·rr: 외곽선을 뺀 안쪽 폭 (외곽선은 마지막에 새로 그려요)
    const R = Math.max(2, Math.min(mean(y, 7), mean(y, 22) + 1))
    const rl = Math.max(1, left[y] - 8)
    const rr = Math.max(1, right[y] - 4)
    for (let x = 0; x < w; x++) {
      const u = (x - MID) / (R * squash)
      if (u < -1 || u > 1) continue
      let th = Math.asin(u) - rot
      if (th < -Math.PI / 2) th = -Math.PI - th
      O[y * w + x] = S[y * w + Math.min(w - 1, Math.max(0, Math.round(MID + (th < 0 ? rl : rr) * Math.sin(th))))]
    }
  }
  const solid = O.map((v) => (v >>> 24 > 127 ? 1 : 0))
  for (let y = 0; y < h; y++)
    for (let x = 2; x < w - 2; x++) {
      const i = y * w + x
      if (solid[i] && !(solid[i - 2] && solid[i + 2] && (y < 2 || solid[i - 2 * w]))) O[i] = 0xff2a1624 // 짙은 외곽선 (ABGR)
    }
  const c = canvas(w, h)
  ctx(c).putImageData(out, 0, 0)
  return c
}

function darker(src: HTMLCanvasElement) {
  const c = canvas(src.width, src.height)
  const g = ctx(c)
  g.drawImage(src, 0, 0)
  g.globalCompositeOperation = 'source-atop'
  g.fillStyle = 'rgba(16, 10, 34, 0.38)'
  g.fillRect(0, 0, c.width, c.height)
  return c
}

type View = { head: HTMLCanvasElement; body: Awaited<ReturnType<typeof buildBody>> }

async function buildViews(look: Look) {
  const [hf, bf, hb, bb] = await Promise.all([buildHead(look, false), buildBody(look, false), buildHead(look, true), buildBody(look, true)])
  const sideHead = turn(hf.head, 0.62, 0.95)
  await Promise.all([putHat(hf.head, look, hf.eyeY, false), putHat(hb.head, look, hb.eyeY, false), putHat(sideHead, look, hf.eyeY, true)])
  const front: View = { head: hf.head, body: bf }
  const back: View = { head: hb.head, body: bb }
  const side: View = { head: sideHead, body: { ...bf, torso: turn(bf.torso, 0.55, 0.84), legs: [darker(bf.legs[1]), bf.legs[1]] } }
  const prop = look.prop === 'none' ? null : await loadImage(`/game/ui/item_${look.prop}.png`)
  return { front, back, side, prop }
}
type Views = Awaited<ReturnType<typeof buildViews>>

/** 한 칸: 발바닥 가운데가 (0, 0). step 0은 서 있기, 1~8은 걷기 한 바퀴 */
function drawPose(g: CanvasRenderingContext2D, v: Views, look: Look, facing: Facing, step: number) {
  const view = facing === 'down' ? v.front : facing === 'up' ? v.back : v.side
  const { torso, legs, hip, feet, hand } = view.body
  const ph = step === 0 ? 0 : ((step - 1) / 8) * Math.PI * 2
  const go = step === 0 ? 0 : 1
  const side = facing === 'left' || facing === 'right'
  const s = Math.sin(ph) * go
  g.save()
  if (facing === 'left') g.scale(-1, 1)
  g.translate(-MID, -feet)

  if (side) {
    // 옆모습: 엉덩이를 축으로 두 다리를 앞뒤로 엇갈려요. 앞으로 나가는 다리는 살짝 들려요.
    const cx = MID + 20
    legs.forEach((leg, i) => {
      const dir = i === 0 ? -1 : 1
      const lift = Math.max(0, Math.cos(ph) * dir) * 6 * go
      g.save()
      g.translate(MID + (i === 0 ? 3 : -1), hip - lift)
      g.rotate(-s * dir * 0.5)
      g.drawImage(leg, -cx, -hip)
      g.restore()
    })
  } else {
    // 정면·뒷모습: 한 발씩 들어 올려요. 든 다리는 원근 때문에 조금 짧아 보여요.
    legs.forEach((leg, i) => {
      const up = Math.max(0, i === 0 ? s : -s)
      g.save()
      g.translate(0, hip)
      g.scale(1, 1 - up * 0.26)
      g.drawImage(leg, 0, -hip)
      g.restore()
    })
  }

  // 몸은 발을 디딜 때마다 아주 조금만 오르내려요 (기울이지 않아요)
  const bob = go * (side ? Math.abs(Math.sin(ph)) * 2.5 : -Math.abs(Math.sin(ph)) * 2.5)
  const drawProp = () => {
    if (!v.prop) return
    const big = look.prop === 'lantern' || look.prop === 'sparkler' || look.prop === 'marshmallow'
    const h = big ? 72 : 46
    const w = (v.prop.width / v.prop.height) * h
    const x = side ? MID + 22 : facing === 'up' ? MID - hand.x : MID + hand.x
    g.drawImage(v.prop, x - w * (side ? 0.3 : facing === 'up' ? 0.75 : 0.25), hand.y - h * (look.prop === 'lantern' ? 0.1 : 0.62) + bob + s * (side ? 2 : 0), w, h)
  }
  if (facing === 'up') drawProp()
  g.drawImage(torso, 0, bob)
  if (facing !== 'up') drawProp()
  const headBob = go * (side ? Math.abs(Math.sin(ph - 0.5)) * 2.5 : -Math.abs(Math.sin(ph - 0.5)) * 2.5)
  g.drawImage(view.head, side ? 3 : 0, BODY_NECK - HEAD_NECK + headBob)
  g.restore()
}

export type Sheet = { canvas: HTMLCanvasElement; frameW: number; frameH: number; /** 발바닥 높이 (칸 위에서부터 비율) */ feetY: number; bodyH: number }

const sheets = new Map<string, Promise<Sheet>>()

/** 게임용 시트: 줄 = 방향(정면·왼쪽·오른쪽·뒤), 칸 = 서기 1 + 걷기 8. 같은 모습은 한 번만 그려요. */
export function composeSheet(look: Look): Promise<Sheet> {
  const key = lookKey(look)
  let p = sheets.get(key)
  if (!p) {
    p = drawSheet(look)
    sheets.set(key, p)
    p.catch(() => sheets.delete(key))
    // 꾸미는 동안 쌓이지 않게 최근 것만 남겨요
    if (sheets.size > 16) sheets.delete(sheets.keys().next().value!)
  }
  return p
}

async function drawSheet(look: Look): Promise<Sheet> {
  const views = await buildViews(look)
  const c = canvas(FW * FRAMES, FH * FACINGS.length)
  const g = c.getContext('2d')!
  FACINGS.forEach((facing, row) => {
    for (let i = 0; i < FRAMES; i++) {
      g.save()
      g.beginPath()
      g.rect(i * FW, row * FH, FW, FH)
      g.clip()
      g.translate(i * FW + MID, row * FH + FEET)
      drawPose(g, views, look, facing, i)
      g.restore()
    }
  })
  return { canvas: c, frameW: FW, frameH: FH, feetY: FEET / FH, bodyH: BODY_REF_H }
}

/** 정면 한 장 (그림 주소). 작은 미리보기용 */
const urls = new Map<string, string>()
const pending = new Set<string>()
const listeners = new Set<() => void>()
export function figureUrl(look: Look) {
  const key = lookKey(look)
  const u = urls.get(key)
  if (!u && typeof window !== 'undefined' && !pending.has(key)) {
    pending.add(key)
    composeSheet(look)
      .then((s) => {
        const c = canvas(FW, FH)
        c.getContext('2d')!.drawImage(s.canvas, 0, 0)
        urls.set(key, c.toDataURL())
        listeners.forEach((l) => l())
      })
      .catch(() => {})
      .finally(() => pending.delete(key))
  }
  return u
}
export function subscribeFigures(l: () => void) {
  listeners.add(l)
  return () => listeners.delete(l)
}

export type { PartyId }
