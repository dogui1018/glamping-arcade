import { SKINS } from './options'
import type { AvatarConfig, Facing } from './types'

/**
 * 아바타 SVG 생성기. 한 프레임은 48x64 단위(ZEP 권장 아바타 비율)예요.
 * 외곽선 + 그라데이션 음영 + 표정 디테일을 파츠별로 겹쳐 그려요.
 * step: 0 서기, 1 걸음A, 2 걸음B
 */

export const AVATAR_W = 48
export const AVATAR_H = 64
/** 발바닥 높이 (그림자 중심) */
export const AVATAR_FEET_Y = 60.5

const OL = '#2b2238'
const SW = 1.25

type Ctx = { a: AvatarConfig; id: string; facing: 'down' | 'left' | 'up'; step: 0 | 1 | 2; bob: number; cy: number }

const n = (v: number) => Math.round(v * 100) / 100

function mix(hex: string, target: number, k: number) {
  const h = hex.replace('#', '')
  const c = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16))
  const out = c.map((v) => Math.round(v + (target - v) * k))
  return `#${out.map((v) => v.toString(16).padStart(2, '0')).join('')}`
}
const darker = (hex: string, k = 0.2) => mix(hex, 0, k)
const lighter = (hex: string, k = 0.3) => mix(hex, 255, k)

/* ---------------- 그라데이션 ---------------- */
function defs({ a, id }: Ctx) {
  const skin = SKINS[a.skin]
  const grad = (name: string, c1: string, c2: string, diag = false) =>
    `<linearGradient id="${name}${id}" x1="0" y1="0" x2="${diag ? 1 : 0}" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient>`
  return `<defs>${grad('sk', skin.base, skin.shade)}${grad('tp', lighter(a.topColor, 0.15), darker(a.topColor, 0.18), true)}${grad('hr', lighter(a.hairColor, 0.2), darker(a.hairColor, 0.2))}${grad('ht', lighter(a.hatColor, 0.15), darker(a.hatColor, 0.15))}</defs>`
}

/* ---------------- 하체 ---------------- */
function legs({ a, facing, step }: Ctx) {
  const p = a.pantsColor
  const s = a.shoesColor
  if (facing !== 'left') {
    const la = step === 1 ? -1.6 : 0
    const ra = step === 2 ? -1.6 : 0
    return `
<path d="M17.5 47h5.5v${n(10 + la)}h-5.5z" fill="${p}" stroke="${OL}" stroke-width="${SW}" stroke-linejoin="round"/>
<path d="M25 47h5.5v${n(10 + ra)}h-5.5z" fill="${p}" stroke="${OL}" stroke-width="${SW}" stroke-linejoin="round"/>
<path d="M15.8 ${n(58.6 + la)}q0-3 4-3t4 3q0 1.6-4 1.6t-4-1.6z" fill="${s}" stroke="${OL}" stroke-width="${SW}"/>
<path d="M24.2 ${n(58.6 + ra)}q0-3 4-3t4 3q0 1.6-4 1.6t-4-1.6z" fill="${s}" stroke="${OL}" stroke-width="${SW}"/>`
  }
  if (step === 0) {
    return `
<path d="M22 47h5.5v10.5H22z" fill="${darker(p, 0.15)}" stroke="${OL}" stroke-width="${SW}"/>
<path d="M19.5 47H25v10.5h-5.5z" fill="${p}" stroke="${OL}" stroke-width="${SW}"/>
<path d="M16.2 58.8q0-3 4.6-3t4.6 3q0 1.5-4.6 1.5t-4.6-1.5z" fill="${s}" stroke="${OL}" stroke-width="${SW}"/>`
  }
  const [fx, bx] = step === 1 ? [15.5, 26] : [26, 15.5]
  return `
<path d="M${bx} 46.5h5l1 10h-5z" fill="${darker(p, 0.15)}" stroke="${OL}" stroke-width="${SW}"/>
<path d="M${bx - 1} 57.6q0-2.6 4-2.6t4 2.6q0 1.3-4 1.3t-4-1.3z" fill="${darker(s, 0.15)}" stroke="${OL}" stroke-width="${SW}"/>
<path d="M${fx + 1} 46.5h5l-1 10.5h-5z" fill="${p}" stroke="${OL}" stroke-width="${SW}"/>
<path d="M${fx - 4} 58.6q0-3 4.4-3t4.4 3q0 1.5-4.4 1.5t-4.4-1.5z" fill="${s}" stroke="${OL}" stroke-width="${SW}"/>`
}

/* ---------------- 상체 ---------------- */
function torso({ a, id, facing, bob }: Ctx) {
  const side = facing === 'left'
  const [l, r] = side ? [17, 31] : [15, 33]
  const t = 33 + bob
  let s = `<path d="M${l} ${t + 3}Q${l} ${t} ${l + 3.5} ${t}H${r - 3.5}Q${r} ${t} ${r} ${t + 3}V47.6Q${r} 49 ${r - 1.5} 49H${l + 1.5}Q${l} 49 ${l} 47.6Z" fill="url(#tp${id})" stroke="${OL}" stroke-width="${SW}" stroke-linejoin="round"/>`
  const d = darker(a.topColor, 0.22)
  const x0 = l + 0.6
  const x1 = r - 0.6
  if (a.top === 'puffer') {
    for (const y of [38.4, 42.4, 46]) s += `<path d="M${x0} ${n(y + bob * 0.5)}Q24 ${n(y + 1.5 + bob * 0.5)} ${x1} ${n(y + bob * 0.5)}" fill="none" stroke="${d}" stroke-width=".9" stroke-linecap="round"/>`
    if (facing === 'down') s += `<path d="M24 ${t + 1}V48.6" stroke="${darker(a.topColor, 0.4)}" stroke-width="1"/><rect x="23.2" y="${t + 1.5}" width="1.6" height="2.4" rx=".5" fill="#d9d4cc" stroke="${OL}" stroke-width=".5"/>`
  } else if (a.top === 'hoodie') {
    if (facing === 'down') {
      s += `<path d="M18.5 ${n(42 + bob * 0.5)}h11l-1 5h-9z" fill="${d}" opacity=".5"/>`
      s += `<path d="M21.5 ${t + 1}v4.5M26.5 ${t + 1}v4.5" stroke="#f6efe2" stroke-width=".9" stroke-linecap="round"/><circle cx="21.5" cy="${t + 5.8}" r=".7" fill="#f6efe2"/><circle cx="26.5" cy="${t + 5.8}" r=".7" fill="#f6efe2"/>`
    } else if (facing === 'up') {
      s += `<path d="M17.5 ${t + 0.5}Q24 ${t + 7} 30.5 ${t + 0.5}" fill="${d}" stroke="${OL}" stroke-width=".9"/>`
    } else {
      s += `<path d="M26 ${t + 0.5}q5 1 4.5 6" fill="none" stroke="${d}" stroke-width="1.1"/>`
    }
  } else if (a.top === 'coat') {
    if (facing === 'down') {
      s += `<path d="M24 ${t + 1}V48.6" stroke="${d}" stroke-width="1.1"/><path d="M19.5 ${t + 0.4}l4.5 4 4.5-4" fill="none" stroke="${d}" stroke-width="1"/>`
      for (const y of [39, 42.5, 46]) s += `<circle cx="21.6" cy="${n(y + bob * 0.5)}" r=".95" fill="#ffd56a" stroke="${OL}" stroke-width=".5"/><circle cx="26.4" cy="${n(y + bob * 0.5)}" r=".95" fill="#ffd56a" stroke="${OL}" stroke-width=".5"/>`
    }
  } else {
    for (let x = l + 3; x < r - 1; x += 3) s += `<path d="M${x} ${t + 2.5}v12" stroke="${d}" stroke-width=".8" stroke-dasharray="1.3 1"/>`
    s += `<path d="M${l + 0.6} 47.2H${r - 0.6}" stroke="${d}" stroke-width="1.4"/>`
  }
  return s
}

function arm({ a, id }: Ctx, x: number, y: number, swing: number, front = true) {
  const col = front ? `url(#tp${id})` : darker(a.topColor, 0.15)
  return `<g transform="rotate(${n(swing)} ${n(x + 2.6)} ${n(y)})"><rect x="${n(x)}" y="${n(y)}" width="5.2" height="12" rx="2.6" fill="${col}" stroke="${OL}" stroke-width="${SW}"/><circle cx="${n(x + 2.6)}" cy="${n(y + 12.3)}" r="2.5" fill="url(#sk${id})" stroke="${OL}" stroke-width="${SW}"/></g>`
}

function scarf({ a, facing, bob }: Ctx) {
  if (!a.scarfColor) return ''
  const c = a.scarfColor
  const d = darker(c, 0.2)
  const t = 33 + bob
  if (facing === 'left') {
    return `<path d="M17 ${t}Q24 ${t + 3.5} 31 ${t}v3Q24 ${t + 6.5} 17 ${t + 3}z" fill="${c}" stroke="${OL}" stroke-width="${SW}"/><path d="M29 ${t + 3}l4.5 5-3 1.2-3.8-5.4z" fill="${d}" stroke="${OL}" stroke-width="${SW}" stroke-linejoin="round"/>`
  }
  let s = `<path d="M15.5 ${t}Q24 ${t + 4} 32.5 ${t}v3.2Q24 ${t + 7} 15.5 ${t + 3.2}z" fill="${c}" stroke="${OL}" stroke-width="${SW}"/>`
  for (const x of [19, 23, 27, 30]) s += `<path d="M${x} ${t + 1.3}v2.6" stroke="${d}" stroke-width=".6"/>`
  if (facing === 'down') s += `<path d="M26.5 ${t + 4}h4v7l-1 1.4-1-1.4-1 1.4-1-1.4z" fill="${d}" stroke="${OL}" stroke-width="${SW}" stroke-linejoin="round"/>`
  return s
}

/* ---------------- 얼굴 ---------------- */
function eye(c: Ctx, cx: number, cy: number, w = 1) {
  const { a } = c
  const skin = SKINS[a.skin]
  if (a.eyes === 'smile') {
    return `<path d="M${n(cx - 2.6 * w)} ${n(cy + 0.9)}Q${cx} ${n(cy - 2.6)} ${n(cx + 2.6 * w)} ${n(cy + 0.9)}" fill="none" stroke="${OL}" stroke-width="1.5" stroke-linecap="round"/>`
  }
  const sharp = a.eyes === 'sharp'
  const ry = sharp ? 2.5 : 3.2
  let s = `<ellipse cx="${cx}" cy="${cy}" rx="${n(2.85 * w)}" ry="${ry}" fill="#fff" stroke="${OL}" stroke-width=".7"/>`
  s += `<ellipse cx="${n(cx + 0.15 * w)}" cy="${n(cy + 0.4)}" rx="${n(2.05 * w)}" ry="${n(ry - 0.5)}" fill="${a.eyeColor}"/>`
  s += `<ellipse cx="${n(cx + 0.15 * w)}" cy="${n(cy + 1.4)}" rx="${n(1.6 * w)}" ry="${n(ry * 0.35)}" fill="${lighter(a.eyeColor, 0.35)}" opacity=".7"/>`
  s += `<ellipse cx="${n(cx + 0.15 * w)}" cy="${n(cy + 0.2)}" rx="${n(0.95 * w)}" ry="${n(ry * 0.42)}" fill="${OL}"/>`
  s += `<circle cx="${n(cx + 0.8 * w)}" cy="${n(cy - ry * 0.32)}" r=".95" fill="#fff"/><circle cx="${n(cx - 0.75 * w)}" cy="${n(cy + ry * 0.4)}" r=".42" fill="#fff"/>`
  // 윗눈꺼풀 라인 (속눈썹)
  const lift = sharp ? 1.2 : 0
  s += `<path d="M${n(cx - 3.1 * w)} ${n(cy - ry * 0.35 + lift)}Q${cx} ${n(cy - ry - 1.3)} ${n(cx + 3.2 * w)} ${n(cy - ry * 0.5 - lift)}" fill="none" stroke="${OL}" stroke-width="1.35" stroke-linecap="round"/>`
  if (a.eyes === 'sleepy') {
    s += `<path d="M${n(cx - 3 * w)} ${n(cy - 0.3)}Q${cx} ${n(cy - ry - 1.6)} ${n(cx + 3 * w)} ${n(cy - 0.3)}Z" fill="${skin.base}"/><path d="M${n(cx - 3 * w)} ${n(cy - 0.3)}Q${cx} ${n(cy - 1.4)} ${n(cx + 3 * w)} ${n(cy - 0.3)}" fill="none" stroke="${OL}" stroke-width="1.25" stroke-linecap="round"/>`
  }
  return s
}

function brow(c: Ctx, cx: number, cy: number, mirror: boolean, w = 1) {
  const col = darker(c.a.hairColor, 0.25)
  const m = mirror ? -1 : 1
  const y = cy - 5.6
  const path =
    c.a.brows === 'straight'
      ? `M${n(cx - 2.2 * m * w)} ${n(y + 0.3)}L${n(cx + 2.2 * m * w)} ${n(y)}`
      : c.a.brows === 'raised'
        ? `M${n(cx - 2.3 * m * w)} ${n(y + 0.6)}Q${cx} ${n(y - 1.6)} ${n(cx + 2.3 * m * w)} ${n(y - 0.4)}`
        : `M${n(cx - 2.2 * m * w)} ${n(y + 0.5)}Q${cx} ${n(y - 0.9)} ${n(cx + 2.2 * m * w)} ${n(y + 0.3)}`
  return `<path d="${path}" fill="none" stroke="${col}" stroke-width="1.25" stroke-linecap="round"/>`
}

function mouth(c: Ctx, cx: number, y: number, w = 1) {
  const lip = '#7a3238'
  switch (c.a.mouth) {
    case 'laugh':
      return `<path d="M${n(cx - 2.6 * w)} ${y}Q${cx} ${n(y + 4)} ${n(cx + 2.6 * w)} ${y}Z" fill="#a8424a" stroke="${lip}" stroke-width=".8" stroke-linejoin="round"/><path d="M${n(cx - 1.4 * w)} ${n(y + 1.9)}Q${cx} ${n(y + 3.1)} ${n(cx + 1.4 * w)} ${n(y + 1.9)}" fill="#ff8f8f"/>`
    case 'grin':
      return `<path d="M${n(cx - 2.9 * w)} ${y}Q${cx} ${n(y + 3.6)} ${n(cx + 2.9 * w)} ${y}Z" fill="#fff" stroke="${lip}" stroke-width=".9" stroke-linejoin="round"/><path d="M${n(cx - 2.6 * w)} ${n(y + 0.6)}H${n(cx + 2.6 * w)}" stroke="#d8cfd0" stroke-width=".5"/>`
    case 'cat':
      return `<path d="M${n(cx - 2.4 * w)} ${y}q${n(1.2 * w)} 1.6 ${n(2.4 * w)} 0q${n(1.2 * w)} 1.6 ${n(2.4 * w)} 0" fill="none" stroke="${lip}" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"/>`
    case 'o':
      return `<ellipse cx="${cx}" cy="${n(y + 1)}" rx="${n(1.2 * w)}" ry="1.4" fill="#a8424a" stroke="${lip}" stroke-width=".7"/>`
    default:
      return `<path d="M${n(cx - 2.3 * w)} ${y}Q${cx} ${n(y + 2.3)} ${n(cx + 2.3 * w)} ${y}" fill="none" stroke="${lip}" stroke-width="1.1" stroke-linecap="round"/>`
  }
}

function faceFront(c: Ctx) {
  const ey = c.cy + 2.6
  const skin = SKINS[c.a.skin]
  return [
    eye(c, 18.4, ey),
    eye(c, 29.6, ey),
    brow(c, 18.4, ey, false),
    brow(c, 29.6, ey, true),
    `<path d="M23.3 ${n(ey + 3.6)}q.7.7 1.4 0" fill="none" stroke="${skin.shade}" stroke-width=".9" stroke-linecap="round"/>`,
    `<ellipse cx="15.4" cy="${n(ey + 4.2)}" rx="2.6" ry="1.4" fill="#ff7b7b" opacity=".42"/><ellipse cx="32.6" cy="${n(ey + 4.2)}" rx="2.6" ry="1.4" fill="#ff7b7b" opacity=".42"/>`,
    mouth(c, 24, n(ey + 6.1)),
  ].join('')
}

function faceSide(c: Ctx) {
  const ey = c.cy + 2.6
  const skin = SKINS[c.a.skin]
  return [
    eye(c, 15, ey, 0.78),
    brow(c, 15, ey, false, 0.85),
    `<path d="M9.2 ${n(ey + 2.4)}q-1.1 1.2.3 1.8" fill="none" stroke="${skin.shade}" stroke-width=".9" stroke-linecap="round"/>`,
    `<ellipse cx="13.6" cy="${n(ey + 4.3)}" rx="2.3" ry="1.3" fill="#ff7b7b" opacity=".42"/>`,
    mouth(c, 11.6, n(ey + 6.1), 0.7),
  ].join('')
}

/* ---------------- 머리카락 ---------------- */
const isHood = (a: AvatarConfig) => a.hat === 'bearHood' || a.hat === 'bunnyHood'

function hairBehind(c: Ctx) {
  const { a, id, facing, cy } = c
  if (isHood(a) || facing === 'up') return ''
  const hr = `fill="url(#hr${id})" stroke="${OL}" stroke-width="${SW}" stroke-linejoin="round"`
  if (a.hairStyle === 'long') {
    return facing === 'left'
      ? `<path d="M22 ${cy - 10}Q38 ${cy - 12} 38.5 ${cy + 4}L37.5 ${cy + 21}Q31 ${cy + 23} 26 ${cy + 18}Z" ${hr}/>`
      : `<path d="M9.4 ${cy - 2}Q7.6 ${cy + 18} 11.5 ${cy + 21}H36.5Q40.4 ${cy + 18} 38.6 ${cy - 2}Z" ${hr}/>`
  }
  if (a.hairStyle === 'ponytail' && facing === 'left') {
    return `<path d="M35 ${cy - 6}Q44 ${cy - 4} 42.5 ${cy + 8}Q41.5 ${cy + 16} 37.5 ${cy + 17}Q39.5 ${cy + 8} 33.5 ${cy + 1}Z" ${hr}/><rect x="33.6" y="${cy - 6.4}" width="3" height="3.6" rx="1" fill="${a.hatColor}" stroke="${OL}" stroke-width=".8"/>`
  }
  return ''
}

function strands(c: Ctx, paths: string[]) {
  const hl = lighter(c.a.hairColor, 0.45)
  return paths.map((d) => `<path d="${d}" fill="none" stroke="${hl}" stroke-width="1.3" stroke-linecap="round" opacity=".7"/>`).join('')
}

function hairFront(c: Ctx) {
  const { a, id, cy } = c
  const hr = `fill="url(#hr${id})" stroke="${OL}" stroke-width="${SW}" stroke-linejoin="round"`
  const dk = darker(a.hairColor, 0.3)
  const st = a.hairStyle
  let s = ''
  if (isHood(a)) {
    // 후드 안쪽으로 앞머리만 살짝
    return `<path d="M13 ${cy - 7}Q24 ${cy - 12} 35 ${cy - 7}L33 ${cy - 4.5}L29.5 ${cy - 6}L26 ${cy - 3.8}L22 ${cy - 6}L18.5 ${cy - 4}L15 ${cy - 5.5}Z" ${hr}/>`
  }
  if (st === 'curly') {
    for (const [x, y] of [[10.5, -3], [12.5, -9], [17, -12.5], [22.5, -14], [28, -13.5], [33, -11], [36.5, -6], [38, -1], [9.6, 2], [38.4, 2.4]] as const)
      s += `<circle cx="${x}" cy="${cy + y}" r="4.3" ${hr}/>`
    s += `<path d="M11 ${cy - 3}Q24 ${cy - 16} 37 ${cy - 3}Q30 ${cy - 7} 24 ${cy - 6}Q18 ${cy - 7} 11 ${cy - 3}Z" fill="url(#hr${id})"/>`
    s += strands(c, [`M15 ${cy - 11}q2-2 4-1.6`, `M26 ${cy - 13}q2-1.4 4 0`])
    return s
  }
  // 정수리 덮개
  s += `<path d="M8.7 ${cy + 2}C7.6 ${cy - 16} 40.4 ${cy - 16} 39.3 ${cy + 2}C38 ${cy - 6} 34 ${cy - 9} 24 ${cy - 9}C14 ${cy - 9} 10 ${cy - 6} 8.7 ${cy + 2}Z" ${hr}/>`
  // 옆머리
  if (st === 'bob') {
    s += `<path d="M8.8 ${cy - 2}Q6.6 ${cy + 10} 10.8 ${cy + 13.5}L14.2 ${cy + 12.6}Q12.2 ${cy + 5} 12.6 ${cy - 2}Z" ${hr}/><path d="M39.2 ${cy - 2}Q41.4 ${cy + 10} 37.2 ${cy + 13.5}L33.8 ${cy + 12.6}Q35.8 ${cy + 5} 35.4 ${cy - 2}Z" ${hr}/>`
  } else if (st === 'long') {
    s += `<path d="M8.8 ${cy - 2}Q7.6 ${cy + 12} 10 ${cy + 20}L13.6 ${cy + 19}Q12.2 ${cy + 8} 12.6 ${cy - 2}Z" ${hr}/><path d="M39.2 ${cy - 2}Q40.4 ${cy + 12} 38 ${cy + 20}L34.4 ${cy + 19}Q35.8 ${cy + 8} 35.4 ${cy - 2}Z" ${hr}/>`
  } else if (st === 'twoblock') {
    s += `<path d="M9.4 ${cy - 1}Q9 ${cy + 4} 10.4 ${cy + 5.6}L11.8 ${cy + 4}V${cy - 1}Z" fill="${dk}" opacity=".75"/><path d="M38.6 ${cy - 1}Q39 ${cy + 4} 37.6 ${cy + 5.6}L36.2 ${cy + 4}V${cy - 1}Z" fill="${dk}" opacity=".75"/>`
  } else {
    s += `<path d="M8.9 ${cy - 2}Q8.5 ${cy + 4} 10.4 ${cy + 6.2}L11.8 ${cy + 4.2}V${cy - 2}Z" ${hr}/><path d="M39.1 ${cy - 2}Q39.5 ${cy + 4} 37.6 ${cy + 6.2}L36.2 ${cy + 4.2}V${cy - 2}Z" ${hr}/>`
  }
  // 앞머리
  if (st === 'short') {
    s += `<path d="M10 ${cy - 3.5}Q11.5 ${cy - 12} 24 ${cy - 12}Q36.5 ${cy - 12} 38 ${cy - 3.5}L35.2 ${cy - 5.2}L33 ${cy - 2.2}L30 ${cy - 5.4}L27 ${cy - 1.8}L24 ${cy - 5.4}L21 ${cy - 2}L18 ${cy - 5.4}L15 ${cy - 2.4}L12.6 ${cy - 4.8}Z" ${hr}/>`
    s += strands(c, [`M14 ${cy - 9}Q18 ${cy - 11.5} 23 ${cy - 11}`, `M28 ${cy - 10.6}q3 .2 5 1.6`])
  } else if (st === 'part' || st === 'ponytail' || st === 'bun') {
    s += `<path d="M9.6 ${cy - 2}Q9.4 ${cy - 13} 21 ${cy - 13}H26Q38.6 ${cy - 13} 38.6 ${cy - 1.5}Q35 ${cy - 8.4} 28 ${cy - 8.4}Q22.5 ${cy - 3.5} 14.5 ${cy - 1}Q12 ${cy - 1} 9.6 ${cy - 2}Z" ${hr}/>`
    s += `<path d="M27.5 ${cy - 13}Q26.6 ${cy - 10.5} 28 ${cy - 8.6}" fill="none" stroke="${dk}" stroke-width=".9"/>`
    s += strands(c, [`M13 ${cy - 8}Q17 ${cy - 11.8} 23 ${cy - 11.4}`, `M30 ${cy - 11.4}q3.4.6 5.4 3`])
  } else if (st === 'twoblock') {
    s += `<path d="M10.6 ${cy - 5}L12.6 ${cy - 14.5}L16.6 ${cy - 11.6}L19.8 ${cy - 16.6}L23.8 ${cy - 12.6}L28 ${cy - 16.8}L31 ${cy - 11.8}L35.4 ${cy - 14.6}L37.4 ${cy - 5}Q31 ${cy - 8.6} 24 ${cy - 7.6}Q17 ${cy - 8.6} 10.6 ${cy - 5}Z" ${hr}/>`
    s += strands(c, [`M17 ${cy - 11}l2.4-3`, `M26 ${cy - 11.6}l2-3.4`])
  } else {
    // bob, long: 일자 앞머리
    s += `<path d="M9.5 ${cy - 1}Q9 ${cy - 13.4} 24 ${cy - 13.4}Q39 ${cy - 13.4} 38.5 ${cy - 1}L37.6 ${cy - 3.2}Q36.6 ${cy - 4.4} 34.6 ${cy - 4.6}H13.4Q11.4 ${cy - 4.4} 10.4 ${cy - 3.2}Z" ${hr}/>`
    s += `<path d="M16 ${cy - 4.6}v-3M20.5 ${cy - 4.6}v-3.6M25.5 ${cy - 4.6}v-3.6M30 ${cy - 4.6}v-3" stroke="${dk}" stroke-width=".7" opacity=".7"/>`
    s += strands(c, [`M13.6 ${cy - 9.6}Q18 ${cy - 12.2} 23 ${cy - 12}`])
  }
  if (st === 'bun') s = `<circle cx="24" cy="${cy - 14.6}" r="5.6" ${hr}/><path d="M21 ${cy - 16}q3-2 6 0" fill="none" stroke="${lighter(a.hairColor, 0.45)}" stroke-width="1" opacity=".7"/>` + s
  return s
}

function hairSide(c: Ctx) {
  const { a, id, cy } = c
  const hr = `fill="url(#hr${id})" stroke="${OL}" stroke-width="${SW}" stroke-linejoin="round"`
  if (isHood(a)) return `<path d="M11.5 ${cy - 5}Q14 ${cy - 10} 22 ${cy - 9}L20 ${cy - 5}L17 ${cy - 6.4}L14 ${cy - 3.6}Z" ${hr}/>`
  const st = a.hairStyle
  let s = ''
  if (st === 'curly') {
    for (const [x, y] of [[12, -8], [17, -12.5], [23, -14], [29, -12.6], [34, -9], [37, -3.5], [36.6, 2.6], [33.6, 7]] as const) s += `<circle cx="${x}" cy="${cy + y}" r="4.3" ${hr}/>`
    s += `<path d="M14 ${cy - 8}Q30 ${cy - 16} 35.5 ${cy + 4}L29 ${cy + 6}Q28 ${cy - 3} 20 ${cy - 5}Z" fill="url(#hr${id})"/>`
    return s
  }
  if (st === 'bun') s += `<circle cx="31" cy="${cy - 14}" r="5.4" ${hr}/>`
  const spiky = st === 'twoblock'
  s += spiky
    ? `<path d="M9.6 ${cy}L11 ${cy - 11}L15.6 ${cy - 10.6}L18.6 ${cy - 16}L23 ${cy - 12.6}L27.6 ${cy - 16.4}L30.6 ${cy - 11.6}L35.6 ${cy - 12}C40 ${cy - 6} 40 ${cy + 4} 36.4 ${cy + 9.6}C33.6 ${cy + 12} 30 ${cy + 11} 29 ${cy + 6}C29 ${cy} 25 ${cy - 5} 19 ${cy - 5}C15 ${cy - 5} 12 ${cy - 3} 9.6 ${cy}Z" ${hr}/>`
    : `<path d="M9.4 ${cy + 1}C8.8 ${cy - 15} 26 ${cy - 17.4} 33.4 ${cy - 12.4}C40.4 ${cy - 7} 40.4 ${cy + 4} 36.4 ${cy + 10}C33.4 ${cy + 13} 29.6 ${cy + 11.4} 28.8 ${cy + 6}C29 ${cy} 25 ${cy - 5} 19 ${cy - 5}C15 ${cy - 5} 12 ${cy - 3} 9.4 ${cy + 1}Z" ${hr}/>`
  if (st === 'bob') s += `<path d="M28.6 ${cy + 4}Q30 ${cy + 13} 36 ${cy + 13.4}Q40.6 ${cy + 11} 39.4 ${cy + 2}Z" ${hr}/>`
  if (st === 'twoblock') s += `<path d="M30 ${cy + 3}Q31 ${cy + 9} 35.6 ${cy + 9.4}" fill="none" stroke="${darker(a.hairColor, 0.3)}" stroke-width=".9"/>`
  s += strands(c, [`M14 ${cy - 9.6}Q20 ${cy - 13.8} 27 ${cy - 12.4}`, `M33 ${cy - 7}q3 3 3 8`])
  return s
}

function hairBack(c: Ctx) {
  const { a, id, cy } = c
  const hr = `fill="url(#hr${id})" stroke="${OL}" stroke-width="${SW}" stroke-linejoin="round"`
  if (isHood(a)) return ''
  const st = a.hairStyle
  const hl = lighter(a.hairColor, 0.4)
  let s = ''
  if (st === 'long') s += `<path d="M9.2 ${cy}Q8 ${cy + 19} 12.4 ${cy + 21.4}H35.6Q40 ${cy + 19} 38.8 ${cy}Z" ${hr}/>`
  if (st === 'bob') s += `<path d="M8.8 ${cy}Q7.6 ${cy + 11} 12 ${cy + 13.6}H36Q40.4 ${cy + 11} 39.2 ${cy}Z" ${hr}/>`
  if (st === 'curly') {
    for (const [x, y] of [[11, -6], [16, -11.5], [24, -13.6], [32, -11.5], [37, -6], [38.4, 1], [36, 8], [24, 10], [12, 8], [9.6, 1]] as const) s += `<circle cx="${x}" cy="${cy + y}" r="4.6" ${hr}/>`
  }
  s += `<ellipse cx="24" cy="${cy}" rx="15.3" ry="14.3" ${hr}/>`
  if (st === 'twoblock') s += `<path d="M11 ${cy + 6}Q24 ${cy + 3} 37 ${cy + 6}Q35 ${cy + 13} 24 ${cy + 14}Q13 ${cy + 13} 11 ${cy + 6}Z" fill="${darker(a.hairColor, 0.3)}" opacity=".6"/>`
  s += `<path d="M24 ${cy - 13.6}V${cy + 8}" stroke="${darker(a.hairColor, 0.3)}" stroke-width=".8" opacity=".55"/>`
  s += `<path d="M15.5 ${cy - 9}Q24 ${cy - 13} 32.5 ${cy - 9}" fill="none" stroke="${hl}" stroke-width="1.5" stroke-linecap="round" opacity=".7"/>`
  if (st === 'ponytail') s += `<path d="M21.6 ${cy - 2}Q24 ${cy - 4} 26.4 ${cy - 2}L27.6 ${cy + 16}Q24 ${cy + 21} 20.4 ${cy + 16}Z" ${hr}/><rect x="21.6" y="${cy - 3.4}" width="4.8" height="2.8" rx="1" fill="${a.hatColor}" stroke="${OL}" stroke-width=".8"/>`
  if (st === 'bun') s = `<circle cx="24" cy="${cy - 14.6}" r="5.6" ${hr}/>` + s
  return s
}

/* ---------------- 모자, 후드, 소품 ---------------- */
function hoodBehind(c: Ctx) {
  const { a, id, cy, facing } = c
  if (!isHood(a)) return ''
  const fill = `fill="url(#ht${id})" stroke="${OL}" stroke-width="${SW}"`
  const inner = lighter(a.hatColor, 0.45)
  let ears = ''
  const xs = facing === 'left' ? [18, 31] : [11.5, 36.5]
  if (a.hat === 'bearHood') {
    ears = xs.map((x) => `<circle cx="${x}" cy="${cy - 13.6}" r="4.8" ${fill}/><circle cx="${x}" cy="${cy - 13.6}" r="2.4" fill="${inner}"/>`).join('')
  } else {
    ears = xs
      .map((x, i) => `<g transform="rotate(${(i ? 1 : -1) * 10} ${x} ${cy - 12})"><ellipse cx="${x}" cy="${cy - 21}" rx="3.6" ry="9.6" ${fill}/><ellipse cx="${x}" cy="${cy - 20}" rx="1.7" ry="7" fill="${inner}"/></g>`)
      .join('')
  }
  return ears + `<ellipse cx="24" cy="${cy + 0.5}" rx="17.6" ry="16.6" ${fill}/>`
}

function hoodFront(c: Ctx) {
  const { a, id, cy, facing } = c
  if (!isHood(a)) return ''
  if (facing === 'up') return ''
  // 얼굴 주위 테두리 (가운데는 비워서 얼굴이 보이게)
  const ox = facing === 'left' ? -4 : 0
  return `<path fill-rule="evenodd" d="M6.4 ${cy + 0.5}a17.6 16.6 0 1 0 35.2 0a17.6 16.6 0 1 0-35.2 0ZM${n(10.6 + ox)} ${cy + 2}a${n(13.4)} 12.6 0 1 0 26.8 0a13.4 12.6 0 1 0-26.8 0Z" fill="url(#ht${id})" stroke="${OL}" stroke-width="${SW}"/>`
}

function hat(c: Ctx) {
  const { a, id, cy, facing } = c
  const fill = `fill="url(#ht${id})" stroke="${OL}" stroke-width="${SW}"`
  const h = a.hatColor
  if (a.hat === 'beanie') {
    let s = `<path d="M8.2 ${cy - 2}C7.6 ${cy - 19} 40.4 ${cy - 19} 39.8 ${cy - 2}Z" ${fill}/>`
    for (let x = 12; x < 37; x += 3.2) s += `<path d="M${n(x)} ${cy - 14}Q${n(x - 0.6)} ${cy - 8} ${n(x - 0.4)} ${cy - 3}" fill="none" stroke="${darker(h, 0.18)}" stroke-width=".7"/>`
    s += `<rect x="7.4" y="${cy - 6}" width="33.2" height="6" rx="2.8" fill="${darker(h, 0.12)}" stroke="${OL}" stroke-width="${SW}"/>`
    for (let x = 10; x < 39; x += 2.4) s += `<path d="M${n(x)} ${cy - 5.4}v4.8" stroke="${darker(h, 0.3)}" stroke-width=".6"/>`
    const px = facing === 'left' ? 26 : 24
    s += `<circle cx="${px}" cy="${cy - 16.6}" r="3.8" fill="${lighter(h, 0.45)}" stroke="${OL}" stroke-width="${SW}"/><circle cx="${px - 1}" cy="${cy - 17.6}" r="1.2" fill="#fff" opacity=".6"/>`
    return s
  }
  if (a.hat === 'cap') {
    let s = `<path d="M8.6 ${cy - 2.5}C8 ${cy - 18} 40 ${cy - 18} 39.4 ${cy - 2.5}Z" ${fill}/>`
    s += `<path d="M24 ${cy - 16}V${cy - 3}" stroke="${darker(h, 0.25)}" stroke-width=".8"/>`
    if (facing === 'down') s += `<path d="M9.6 ${cy - 3}Q24 ${cy + 1} 38.4 ${cy - 3}L37.2 ${cy - 0.2}Q24 ${cy + 3.4} 10.8 ${cy - 0.2}Z" fill="${darker(h, 0.2)}" stroke="${OL}" stroke-width="${SW}"/>`
    if (facing === 'left') s += `<path d="M12 ${cy - 3.6}L1.6 ${cy - 1.2}Q2.4 ${cy + 1.6} 12 ${cy + 0.2}Z" fill="${darker(h, 0.2)}" stroke="${OL}" stroke-width="${SW}"/>`
    if (facing === 'up') s += `<path d="M18 ${cy - 3}h12v2.6H18z" fill="${darker(h, 0.3)}" stroke="${OL}" stroke-width=".8"/>`
    s += `<circle cx="24" cy="${cy - 15.4}" r="1.3" fill="${darker(h, 0.3)}"/>`
    return s
  }
  return ''
}

function accessory(c: Ctx) {
  const { a, cy, facing } = c
  const ey = cy + 2.6
  const col = a.accessoryColor
  if (a.accessory === 'glasses' && facing !== 'up') {
    if (facing === 'left') return `<circle cx="15" cy="${ey}" r="3.6" fill="#ffffff" fill-opacity=".15" stroke="${col}" stroke-width="1"/><path d="M18.6 ${ey - 0.6}H27" stroke="${col}" stroke-width=".9"/>`
    return `<circle cx="18.4" cy="${ey}" r="3.9" fill="#ffffff" fill-opacity=".15" stroke="${col}" stroke-width="1.05"/><circle cx="29.6" cy="${ey}" r="3.9" fill="#ffffff" fill-opacity=".15" stroke="${col}" stroke-width="1.05"/><path d="M22.3 ${ey - 0.6}Q24 ${ey - 1.8} 25.7 ${ey - 0.6}" fill="none" stroke="${col}" stroke-width="1"/>`
  }
  if (a.accessory === 'sunglasses' && facing !== 'up') {
    const lens = (x: number, w: number) => `<rect x="${n(x - w / 2)}" y="${n(ey - 2.8)}" width="${w}" height="5.4" rx="2.2" fill="#1d1a2b" stroke="${col}" stroke-width=".9"/><path d="M${n(x - w / 2 + 1.2)} ${n(ey - 1.4)}l2.4 2.2" stroke="#fff" stroke-width=".8" opacity=".55"/>`
    if (facing === 'left') return lens(15, 6.6) + `<path d="M18.4 ${ey - 1}H27" stroke="${col}" stroke-width=".9"/>`
    return lens(18.4, 7.6) + lens(29.6, 7.6) + `<path d="M22.2 ${ey - 1}H25.8" stroke="${col}" stroke-width="1"/>`
  }
  if (a.accessory === 'earmuffs') {
    const muff = (x: number) => `<circle cx="${x}" cy="${cy + 3}" r="4.4" fill="${col}" stroke="${OL}" stroke-width="${SW}"/><circle cx="${x - 1.2}" cy="${cy + 1.8}" r="1.4" fill="#fff" opacity=".45"/>`
    const band = `<path d="M${facing === 'left' ? 22 : 9.6} ${cy + 1}Q${facing === 'left' ? 25 : 24} ${cy - 19} ${facing === 'left' ? 30 : 38.4} ${cy + 1}" fill="none" stroke="${OL}" stroke-width="2.6"/><path d="M${facing === 'left' ? 22 : 9.6} ${cy + 1}Q${facing === 'left' ? 25 : 24} ${cy - 19} ${facing === 'left' ? 30 : 38.4} ${cy + 1}" fill="none" stroke="${darker(col, 0.25)}" stroke-width="1.3"/>`
    if (facing === 'left') return band + muff(28)
    return band + muff(9.4) + muff(38.6)
  }
  return ''
}

/* ---------------- 조립 ---------------- */
function ears(c: Ctx) {
  const { id, cy, facing } = c
  if (isHood(c.a)) return ''
  const e = (x: number) => `<ellipse cx="${x}" cy="${cy + 3}" rx="2.3" ry="3.1" fill="url(#sk${id})" stroke="${OL}" stroke-width="${SW}"/><path d="M${x} ${cy + 1.8}q-.8 1.2 0 2.4" fill="none" stroke="${SKINS[c.a.skin].shade}" stroke-width=".8"/>`
  if (facing === 'down') return e(9.2) + e(38.8)
  if (facing === 'left') return ''
  return e(9) + e(39)
}

function figure(c: Ctx) {
  const { id, facing, step, bob, cy } = c
  const swing = step === 0 ? 0 : step === 1 ? 14 : -14
  const head = `<ellipse cx="24" cy="${cy}" rx="${facing === 'left' ? 14.6 : 15}" ry="14" fill="url(#sk${id})" stroke="${OL}" stroke-width="${SW}"/>`
  const parts: string[] = [defs(c), `<ellipse cx="24" cy="${AVATAR_FEET_Y}" rx="11" ry="2.6" fill="#000" opacity=".28"/>`]
  parts.push(hoodBehind(c), hairBehind(c))
  if (facing !== 'left') {
    parts.push(legs(c), arm(c, 10.4, 35 + bob, swing), arm(c, 32.4, 35 + bob, -swing), torso(c), scarf(c))
  } else {
    parts.push(legs(c), arm(c, 23, 35 + bob, -swing * 1.6, false), torso(c), scarf(c))
  }
  if (facing === 'up') {
    parts.push(ears(c), hairBack(c))
    if (isHood(c.a)) parts.push(`<ellipse cx="24" cy="${cy + 0.5}" rx="17.6" ry="16.6" fill="url(#ht${id})" stroke="${OL}" stroke-width="${SW}"/>`)
  } else if (facing === 'down') {
    parts.push(ears(c), head, faceFront(c), hairFront(c), hoodFront(c))
  } else {
    parts.push(head, faceSide(c), hairSide(c), hoodFront(c))
    if (!isHood(c.a)) parts.push(`<ellipse cx="29.4" cy="${cy + 3}" rx="2.2" ry="3" fill="url(#sk${id})" stroke="${OL}" stroke-width="${SW}"/>`)
  }
  parts.push(hat(c), accessory(c))
  if (facing === 'left') parts.push(arm(c, 20, 35 + bob, swing * 1.6))
  return parts.join('')
}

let uid = 0

/** 한 프레임 SVG 조각 (translate 없이 0,0 기준) */
export function avatarFrame(a: AvatarConfig, facing: Facing, step: 0 | 1 | 2) {
  const src = facing === 'right' ? 'left' : facing
  const bob = step ? 0.9 : 0
  const g = figure({ a, id: `a${uid++}`, facing: src, step, bob, cy: 22 + bob })
  return facing === 'right' ? `<g transform="translate(${AVATAR_W} 0) scale(-1 1)">${g}</g>` : g
}

/** 미리보기용 단일 SVG */
export function avatarSvg(a: AvatarConfig, facing: Facing = 'down', step: 0 | 1 | 2 = 0, px = 192) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${(px * AVATAR_H) / AVATAR_W}" viewBox="0 0 ${AVATAR_W} ${AVATAR_H}">${avatarFrame(a, facing, step)}</svg>`
}

export const SHEET_FACINGS: Facing[] = ['down', 'left', 'right', 'up']

/** 게임용 시트: 아래/왼/오른/위 x (서기, 걸음A, 걸음B) = 가로 12프레임 */
export function avatarSheetSvg(a: AvatarConfig, scale = 2) {
  const frames = SHEET_FACINGS.flatMap((f, fi) =>
    ([0, 1, 2] as const).map((step, si) => `<g transform="translate(${(fi * 3 + si) * AVATAR_W} 0)">${avatarFrame(a, f, step)}</g>`),
  )
  const w = AVATAR_W * 12
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w * scale}" height="${AVATAR_H * scale}" viewBox="0 0 ${w} ${AVATAR_H}">${frames.join('')}</svg>`
}
