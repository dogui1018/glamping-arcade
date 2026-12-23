import type { Look } from './look'

/**
 * 캐릭터를 벡터(곡선)로 그려요. 아무리 크게 그려도 깨지지 않고, 색은 부위마다 따로 칠해요.
 * 디자인은 '4인 파티 캐릭터 시트'를 따라요. 좌표: 발바닥 가운데가 (0, 0), 위쪽이 -y, 키 약 236.
 */
export type G = CanvasRenderingContext2D
export type View = 'front' | 'side' | 'back'
type Pt = readonly [x: number, y: number, corner?: 1]

const INK = '#2B1A33'
const LINE = 3
export const BODY_HEIGHT = 236

// ---------- 색 ----------
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
function mix(a: string, b: string, t: number) {
  const [x, y] = [rgb(a), rgb(b)]
  return (
    '#' +
    x
      .map((v, i) =>
        Math.round(v + (y[i] - v) * t)
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  )
}
const shade = (c: string, t = 0.26) => mix(c, '#2A1450', t)
const light = (c: string, t = 0.24) => mix(c, '#FFF3DC', t)
/** 같은 계열의 짙은 선 */
const deep = (c: string) => mix(c, '#1E0F30', 0.58)

// ---------- 그리기 도구 ----------
/** 점들을 부드럽게 잇는 닫힌 모양. corner=1인 점은 뾰족해요 */
function blob(pts: readonly Pt[], close = true) {
  const p = new Path2D()
  const n = pts.length
  const at = (i: number) => pts[(i + n) % n]
  const tan = (i: number) => {
    if (at(i)[2]) return [0, 0]
    if (!close && (i === 0 || i === n - 1)) return [0, 0]
    return [(at(i + 1)[0] - at(i - 1)[0]) / 6, (at(i + 1)[1] - at(i - 1)[1]) / 6]
  }
  p.moveTo(pts[0][0], pts[0][1])
  for (let i = 0; i < (close ? n : n - 1); i++) {
    const [a, b, ta, tb] = [at(i), at(i + 1), tan(i), tan(i + 1)]
    p.bezierCurveTo(a[0] + ta[0], a[1] + ta[1], b[0] - tb[0], b[1] - tb[1], b[0], b[1])
  }
  if (close) p.closePath()
  return p
}
const flip = (pts: readonly Pt[]) => pts.map(([x, y, c]) => [-x, y, c] as Pt).reverse()
/** 왼쪽 절반을 거울처럼 이어 좌우 대칭 모양으로 */
const mirror = (half: readonly Pt[]) => blob([...half, ...flip(half)])
function oval(x: number, y: number, rx: number, ry: number, rot = 0) {
  const p = new Path2D()
  p.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2)
  return p
}
function box(x: number, y: number, w: number, h: number, r: number) {
  const p = new Path2D()
  p.roundRect(x, y, w, h, r)
  return p
}
/** 채우고, 안쪽에만 그늘·무늬를 그린 뒤, 외곽선을 둘러요 */
function form(g: G, p: Path2D, fill: string, inside?: () => void, line = LINE) {
  g.fillStyle = fill
  g.fill(p)
  if (inside) {
    g.save()
    g.clip(p)
    inside()
    g.restore()
  }
  if (line) {
    g.strokeStyle = INK
    g.lineWidth = line
    g.lineJoin = g.lineCap = 'round'
    g.stroke(p)
  }
}
function paint(g: G, p: Path2D, fill: string) {
  g.fillStyle = fill
  g.fill(p)
}
function line(g: G, pts: readonly Pt[], color: string, width: number) {
  g.strokeStyle = color
  g.lineWidth = width
  g.lineJoin = g.lineCap = 'round'
  g.stroke(blob(pts, false))
}

// ---------- 얼굴 ----------
const SKIN = '#F9D2B2'
const skinOf = (l: Look) => (l.skinColor === 'base' ? SKIN : l.skinColor)

function eye(g: G, x: number, y: number, l: Look, s: number, lash: boolean, wink: boolean) {
  const face = wink ? 'smile' : l.face === 'wink' ? 'basic' : l.face
  const dark = '#38202E'
  if (face === 'smile')
    return line(
      g,
      [
        [x - 8, y + 3],
        [x, y - 5],
        [x + 8, y + 3],
      ],
      dark,
      3.4,
    )
  if (face === 'sleepy') {
    line(
      g,
      [
        [x - 8, y - 1],
        [x, y + 4],
        [x + 8, y - 1],
      ],
      dark,
      3.4,
    )
    line(
      g,
      [
        [x + s * 8, y - 1],
        [x + s * 11, y + 2],
      ],
      dark,
      2.4,
    )
    return
  }
  if (face === 'star') {
    const pts: Pt[] = Array.from({ length: 10 }, (_, i) => {
      const r = i % 2 ? 4.4 : 10.5
      const a = -Math.PI / 2 + (i * Math.PI) / 5
      return [x + r * Math.cos(a), y + r * Math.sin(a), 1]
    })
    form(g, blob(pts), '#FFC94D', () => paint(g, oval(x - 3, y - 4, 4, 4), '#FFF0B8'), 2)
    return
  }
  const big = face === 'surprised' ? 1.16 : 1
  paint(g, oval(x, y, 7 * big, 10.5 * big), dark)
  g.save()
  g.clip(oval(x, y, 6 * big, 9.5 * big))
  paint(g, oval(x, y + 9, 7, 8), '#8A5140')
  g.restore()
  paint(g, oval(x - 2.2, y - 4.4, 2.8, 3.4), '#FFFFFF')
  paint(g, oval(x + 2.6, y + 4.2, 1.5, 1.7), 'rgba(255,255,255,0.8)')
  if (lash) {
    line(
      g,
      [
        [x + s * 5, y - 9],
        [x + s * 10.5, y - 11.5],
      ],
      dark,
      2.6,
    )
    line(
      g,
      [
        [x + s * 6.5, y - 5],
        [x + s * 11.5, y - 6],
      ],
      dark,
      2.2,
    )
  }
}

function mouth(g: G, x: number, y: number, l: Look, w = 7) {
  const c = '#7A3B3B'
  if (l.face === 'surprised') return form(g, oval(x, y + 1, 4, 5), '#B4545A', undefined, 2)
  if (l.face === 'smile' || l.face === 'star') {
    const p = new Path2D()
    p.moveTo(x - w, y - 2)
    p.quadraticCurveTo(x, y - 0.5, x + w, y - 2)
    p.quadraticCurveTo(x + w * 0.7, y + 8, x, y + 8)
    p.quadraticCurveTo(x - w * 0.7, y + 8, x - w, y - 2)
    p.closePath()
    form(g, p, '#A8434E', () => paint(g, oval(x, y + 8, 5, 4), '#EE8E8E'), 2)
    return
  }
  line(
    g,
    [
      [x - w, y - 1],
      [x, y + 3],
      [x + w, y - 1],
    ],
    c,
    2.6,
  )
}

const FACE: readonly Pt[] = [
  [-34, -222],
  [-51, -194],
  [-53, -164],
  [-46, -143],
  [-30, -128],
  [-10, -122],
]

function face(g: G, l: Look, view: View) {
  const skin = skinOf(l)
  const sh = shade(skin, 0.15)
  const lash = ['p3', 'p4', 'long', 'bun'].includes(l.hairStyle)
  const brow = deep(l.hairColor)
  if (view === 'side') {
    // 옆얼굴: 오른쪽을 봐요. 코가 살짝 나오고 귀는 뒤쪽에
    const p = blob([
      [-44, -196],
      [-48, -164],
      [-30, -132],
      [2, -122],
      [30, -125],
      [44, -136],
      [49, -148],
      [55, -154],
      [51, -162],
      [52, -186],
      [40, -216],
      [0, -226],
    ])
    form(g, p, skin, () =>
      paint(
        g,
        blob([
          [-50, -130],
          [0, -134],
          [40, -130],
          [50, -118],
          [0, -110],
          [-50, -115],
        ]),
        sh,
      ),
    )
    eye(g, 32, -160, l, 1, lash, l.face === 'wink')
    line(
      g,
      [
        [25, -178],
        [32, -181],
        [40, -178],
      ],
      brow,
      2.8,
    )
    mouth(g, 41, -139, l, 4.5)
    if (l.blush) paint(g, oval(24, -145, 8, 5), 'rgba(240,110,110,0.42)')
    return
  }
  for (const s of [-1, 1]) {
    form(g, oval(s * 54, -161, 9, 12), skin, () => paint(g, oval(s * 54, -160, 4.5, 7), sh))
  }
  form(g, mirror(FACE), skin, () =>
    paint(
      g,
      blob([
        [-60, -128],
        [0, -128],
        [60, -128],
        [60, -110],
        [-60, -110],
      ]),
      sh,
    ),
  )
  if (view === 'back') return
  for (const s of [-1, 1]) {
    eye(g, s * 23, -159, l, s, lash, l.face === 'wink' && s === 1)
    line(
      g,
      [
        [s * 15, -178],
        [s * 23, -181],
        [s * 31, -178],
      ],
      brow,
      2.8,
    )
    if (l.blush) paint(g, oval(s * 37, -144, 9, 5.5), 'rgba(240,110,110,0.42)')
  }
  line(
    g,
    [
      [-1.5, -149],
      [1.5, -149],
    ],
    shade(skin, 0.32),
    2.4,
  )
  mouth(g, 0, -139, l)
}

function glasses(g: G, view: View) {
  const c = '#3A2A44'
  const lens = (x: number, rx: number) => {
    const p = box(x - rx, -173, rx * 2, 26, 10)
    paint(g, p, 'rgba(200,225,255,0.22)')
    g.strokeStyle = c
    g.lineWidth = 3.2
    g.stroke(p)
    line(
      g,
      [
        [x - rx * 0.45, -157],
        [x + rx * 0.05, -168],
      ],
      'rgba(255,255,255,0.75)',
      2.4,
    )
  }
  if (view === 'side') {
    lens(34, 14)
    line(
      g,
      [
        [20, -163],
        [-6, -166],
      ],
      c,
      3,
    )
    return
  }
  lens(-23, 17)
  lens(23, 17)
  line(
    g,
    [
      [-6, -163],
      [0, -165],
      [6, -163],
    ],
    c,
    3,
  )
}

// ---------- 머리카락 ----------
/** 결과 윤기: 모양 안에서만 */
function strands(g: G, c: string, view: View) {
  paint(
    g,
    blob([
      [-80, -168],
      [-50, -190],
      [0, -178],
      [50, -190],
      [80, -168],
      [80, -90],
      [-80, -90],
    ]),
    shade(c, 0.17),
  )
  const x = view === 'side' ? 6 : 0
  g.strokeStyle = light(c, 0.34)
  g.lineWidth = 5
  g.lineCap = 'round'
  for (const [a, b] of [
    [-0.86, -0.62],
    [-0.52, -0.4],
    [0.28, 0.6],
  ]) {
    g.beginPath()
    g.ellipse(x, -184, 46, 38, 0, -Math.PI / 2 + a, -Math.PI / 2 + b)
    g.stroke()
  }
}

/** 정면·뒷면 윗머리 윤곽 (왼쪽 아래 → 위 → 오른쪽 아래) */
const TOP: Record<string, readonly Pt[]> = {
  p1: [
    [-55, -154, 1],
    [-61, -170],
    [-70, -179, 1],
    [-62, -190],
    [-70, -204, 1],
    [-56, -210],
    [-56, -226, 1],
    [-38, -226],
    [-26, -240, 1],
    [-12, -232],
    [4, -246, 1],
    [14, -233],
    [32, -238, 1],
    [40, -224],
    [57, -222, 1],
    [57, -207],
    [70, -200, 1],
    [62, -187],
    [69, -175, 1],
    [60, -168],
    [55, -154, 1],
  ],
  p2: [
    [-56, -150, 1],
    [-65, -164],
    [-67, -186],
    [-62, -208],
    [-46, -228],
    [-24, -238],
    [-2, -230],
    [20, -239],
    [44, -230],
    [62, -209],
    [67, -186],
    [65, -164],
    [56, -150, 1],
  ],
  round: [
    [-57, -148, 1],
    [-63, -172],
    [-60, -200],
    [-42, -227],
    [0, -238],
    [42, -227],
    [60, -200],
    [63, -172],
    [57, -148, 1],
  ],
}
/** 앞머리 (오른쪽 → 왼쪽). 뾰족한 끝이 얼굴 쪽 */
const BANGS: Record<string, readonly Pt[]> = {
  p1: [
    [47, -164],
    [46, -184, 1],
    [37, -170, 1],
    [30, -190, 1],
    [18, -168, 1],
    [9, -189, 1],
    [-6, -166, 1],
    [-15, -188, 1],
    [-28, -169, 1],
    [-37, -187, 1],
    [-45, -168, 1],
    [-49, -160],
  ],
  p2: [
    [52, -154, 1],
    [49, -172],
    [36, -186],
    [16, -196],
    [3, -210, 1],
    [-12, -197],
    [-34, -186],
    [-49, -172],
    [-52, -154, 1],
  ],
  p3: [
    [51, -150, 1],
    [47, -178, 1],
    [34, -170, 1],
    [28, -186, 1],
    [14, -170, 1],
    [6, -187, 1],
    [-8, -170, 1],
    [-15, -187, 1],
    [-28, -170, 1],
    [-36, -184, 1],
    [-47, -170, 1],
    [-51, -150, 1],
  ],
  p4: [
    [51, -152, 1],
    [48, -174],
    [36, -184],
    [14, -190],
    [-16, -204, 1],
    [-30, -186],
    [-48, -174],
    [-51, -152, 1],
  ],
}
/** 머리를 덮는 모자를 쓰면 윗머리를 눌러요 */
const COVER = ['beanie', 'beret', 'santa']
const hairOf = (id: string, hat: string) => ({
  top: COVER.includes(hat) ? TOP.round : (TOP[id] ?? TOP.round),
  bangs: BANGS[id === 'long' ? 'p3' : id === 'bun' ? 'p4' : id] ?? BANGS.p3,
})

function braid(g: G, c: string, s: number, sway: number) {
  g.save()
  g.translate(s * 56, -146)
  g.rotate(-s * 0.24 + sway)
  for (let i = 0; i < 4; i++) form(g, oval(0, 8 + i * 13, 10 - i * 0.8, 9.5), c, () => paint(g, oval(-s * 2 + 5 * (i % 2 ? 1 : -1), 13 + i * 13, 8, 7), shade(c, 0.2)), 2.6)
  form(
    g,
    blob([
      [-6, 56],
      [6, 56],
      [9, 72],
      [0, 77, 1],
      [-9, 72],
    ]),
    c,
    undefined,
    2.6,
  )
  form(g, box(-6, 52, 12, 7, 3), '#E8736F', undefined, 2.2)
  g.restore()
}

/** 몸 뒤로 내려오는 머리 */
function hairBehind(g: G, l: Look, view: View) {
  const c = l.hairColor
  const id = l.hairStyle
  const side = view === 'side'
  if (view === 'back') return
  if (id === 'p3')
    form(
      g,
      side
        ? blob([
            [-20, -220],
            [-60, -190],
            [-62, -140],
            [-44, -116],
            [-16, -122],
            [4, -150],
          ])
        : mirror([
            [-40, -210],
            [-64, -170],
            [-66, -134],
            [-52, -116],
            [-30, -118],
          ]),
      shade(c, 0.2),
    )
  if (id === 'long')
    form(
      g,
      side
        ? blob([
            [-16, -220],
            [-60, -190],
            [-66, -130],
            [-62, -78],
            [-38, -72],
            [-20, -90],
            [0, -150],
          ])
        : mirror([
            [-40, -210],
            [-66, -170],
            [-68, -110],
            [-60, -74],
            [-38, -76],
            [-26, -100],
          ]),
      shade(c, 0.2),
    )
  if (id === 'bun' && !COVER.includes(l.hat)) form(g, side ? oval(-34, -238, 22, 20) : oval(0, -246, 25, 21), c, () => strandsBun(g, c, side ? -34 : 0, side ? -238 : -246))
}
function strandsBun(g: G, c: string, x: number, y: number) {
  paint(g, oval(x + 4, y + 13, 24, 12), shade(c, 0.2))
  line(
    g,
    [
      [x - 12, y - 4],
      [x - 2, y - 12],
    ],
    light(c, 0.34),
    4,
  )
}

function hairFront(g: G, l: Look, view: View, sway: number) {
  const c = l.hairColor
  const id = l.hairStyle
  const { top, bangs } = hairOf(id, l.hat)
  if (view === 'side') {
    const spiky = id === 'p1' && !COVER.includes(l.hat)
    const back: Pt[] = spiky
      ? [
          [50, -186],
          [60, -196, 1],
          [50, -212],
          [48, -230, 1],
          [30, -230],
          [14, -246, 1],
          [0, -234],
          [-20, -240, 1],
          [-32, -226],
          [-52, -224, 1],
          [-52, -206],
          [-68, -196, 1],
          [-60, -180],
          [-66, -162, 1],
          [-54, -154],
          [-50, -138, 1],
          [-34, -132],
          [-24, -138, 1],
        ]
      : id === 'p2'
        ? [
            [50, -180],
            [58, -204],
            [44, -230],
            [14, -240],
            [-18, -238],
            [-48, -222],
            [-65, -190],
            [-62, -158],
            [-46, -134],
            [-24, -136, 1],
          ]
        : [
            [51, -182],
            [55, -204],
            [38, -230],
            [0, -239],
            [-38, -228],
            [-60, -198],
            [-62, -164],
            [-50, -138],
            [-26, -136, 1],
          ]
    const front: Pt[] = spiky
      ? [
          [-16, -152],
          [-10, -172, 1],
          [0, -160],
          [6, -156, 1],
          [10, -180, 1],
          [22, -170, 1],
          [28, -190, 1],
          [42, -172, 1],
          [46, -186, 1],
        ]
      : id === 'p2'
        ? [
            [-14, -150],
            [-8, -168],
            [4, -150, 1],
            [14, -176],
            [30, -192],
            [42, -196],
          ]
        : [
            [-14, -150],
            [-8, -170],
            [2, -146, 1],
            [10, -176, 1],
            [24, -172, 1],
            [30, -186, 1],
            [44, -174, 1],
          ]
    form(g, blob([...back, ...front]), c, () => strands(g, c, view))
    // 귀
    form(g, oval(-8, -158, 8, 11), skinOf(l), () => paint(g, oval(-7, -157, 4, 6), shade(skinOf(l), 0.18)), 2.6)
    if (id === 'p4') {
      g.save()
      g.translate(40, 2)
      braid(g, c, -1, sway)
      g.restore()
    }
    return
  }
  if (view === 'back') {
    const low: Pt[] =
      id === 'p1'
        ? [
            [48, -142],
            [40, -130, 1],
            [28, -138],
            [16, -126, 1],
            [4, -136],
            [-8, -125, 1],
            [-20, -137],
            [-32, -127, 1],
            [-46, -142],
          ]
        : id === 'p3'
          ? [
              [67, -138],
              [54, -117],
              [20, -120],
              [0, -117],
              [-20, -120],
              [-54, -117],
              [-67, -138],
            ]
          : id === 'long'
            ? [
                [68, -120],
                [62, -76],
                [30, -70],
                [0, -73],
                [-30, -70],
                [-62, -76],
                [-68, -120],
              ]
            : [
                [50, -138],
                [30, -126],
                [0, -123],
                [-30, -126],
                [-50, -138],
              ]
    if (id === 'bun' && !COVER.includes(l.hat)) form(g, oval(0, -240, 25, 21), c, () => strandsBun(g, c, 0, -240))
    form(g, blob([...top, ...low]), c, () => {
      strands(g, c, view)
      if (id === 'p4')
        line(
          g,
          [
            [0, -236],
            [1, -180],
            [0, -120],
          ],
          deep(c),
          2.4,
        )
      else
        for (const x of [-30, -10, 12, 32])
          line(
            g,
            [
              [x * 0.8, -186],
              [x, -150],
              [x * 1.05, -118],
            ],
            shade(c, 0.3),
            2.2,
          )
    })
    if (id === 'p4') [-1, 1].forEach((s) => braid(g, c, s, sway))
    return
  }
  form(g, blob([...top, ...bangs]), c, () => strands(g, c, view))
  if (id === 'p4') [-1, 1].forEach((s) => braid(g, c, s, sway))
}

// ---------- 모자 ----------
function hat(g: G, l: Look, view: View) {
  const side = view === 'side'
  const tint = (base: string) => (l.hatColor === 'base' ? base : l.hatColor)
  g.save()
  if (side) g.translate(-3, 0)
  switch (l.hat) {
    case 'beanie': {
      const c = tint('#EBD5A6')
      form(g, oval(0, -260, 18, 16), light(c, 0.2), () => paint(g, oval(5, -252, 16, 10), shade(c, 0.14)))
      form(
        g,
        mirror([
          [-62, -188],
          [-61, -212],
          [-46, -238],
          [-18, -250],
        ]),
        c,
        () => {
          paint(
            g,
            blob([
              [24, -260],
              [70, -230],
              [70, -180],
              [36, -186],
            ]),
            shade(c, 0.14),
          )
          for (const x of [-40, -20, 0, 20, 40])
            line(
              g,
              [
                [x * 0.5, -248],
                [x * 0.95, -224],
                [x * 1.08, -200],
              ],
              shade(c, 0.24),
              2.6,
            )
        },
      )
      form(g, box(-66, -204, 132, 24, 11), light(c, 0.12), () => {
        for (let x = -54; x < 60; x += 13)
          line(
            g,
            [
              [x, -200],
              [x, -184],
            ],
            shade(c, 0.22),
            2.6,
          )
      })
      break
    }
    case 'beret': {
      const c = tint('#B58ADB')
      line(
        g,
        [
          [6, -246],
          [10, -256],
        ],
        INK,
        7,
      )
      line(
        g,
        [
          [6, -246],
          [10, -255],
        ],
        c,
        3,
      )
      form(
        g,
        blob([
          [-62, -196],
          [-72, -214],
          [-54, -238],
          [-10, -250],
          [40, -242],
          [70, -220],
          [68, -200],
          [40, -204],
          [0, -207],
          [-40, -203],
        ]),
        c,
        () => {
          paint(
            g,
            blob([
              [-70, -204],
              [0, -214],
              [74, -212],
              [70, -190],
              [-70, -190],
            ]),
            shade(c, 0.2),
          )
          paint(g, oval(-22, -236, 20, 6, -0.25), light(c, 0.3))
        },
      )
      break
    }
    case 'party':
      form(
        g,
        blob([
          [-26, -226, 1],
          [4, -284, 1],
          [32, -224, 1],
          [4, -218],
        ]),
        '#8F6BD6',
        () => {
          for (const y of [-268, -250, -232])
            line(
              g,
              [
                [-40, y + 14],
                [0, y + 6],
                [40, y - 8],
              ],
              '#FFC55C',
              6,
            )
        },
      )
      form(g, oval(4, -286, 9, 9), '#FFE09A', undefined, 2.6)
      break
    case 'santa':
      form(
        g,
        blob([
          [-58, -200, 1],
          [-50, -226],
          [-22, -254],
          [20, -262],
          [52, -240],
          [62, -214, 1],
          [46, -224],
          [56, -200, 1],
        ]),
        '#D8404B',
        () =>
          paint(
            g,
            blob([
              [-60, -196],
              [-20, -214],
              [30, -230],
              [70, -240],
              [70, -190],
            ]),
            shade('#D8404B', 0.2),
          ),
      )
      form(g, oval(63, -208, 11, 11), '#FFF7F0', () => paint(g, oval(66, -202, 9, 7), '#E4D6E0'))
      form(g, box(-66, -208, 124, 22, 11), '#FFF7F0', () => paint(g, box(-66, -194, 124, 10, 5), '#E4D6E0'))
      break
    case 'crown': {
      const c = '#F6BE4C'
      form(
        g,
        blob([
          [-32, -222, 1],
          [-37, -256, 1],
          [-18, -240, 1],
          [0, -264, 1],
          [18, -240, 1],
          [37, -256, 1],
          [32, -222, 1],
          [0, -217],
        ]),
        c,
        () => paint(g, box(-40, -230, 80, 14, 0), shade(c, 0.2)),
      )
      for (const [x, k] of [
        [-18, '#E8616E'],
        [0, '#5AA7E0'],
        [18, '#E8616E'],
      ] as const)
        paint(g, oval(x, -229, 3.6, 3.6), k)
      break
    }
    case 'bunny':
      for (const s of side ? [0.4, 1] : [-1, 1]) {
        g.save()
        g.translate(s * 24, -226)
        g.rotate(s * 0.16)
        form(g, oval(0, -28, 13, 34), '#FBF1F2', () => paint(g, oval(0, -24, 6.5, 24), '#F3A7B8'))
        g.restore()
      }
      band(g, '#EE7F9B')
      break
    case 'cat':
      for (const s of side ? [0.35, 1] : [-1, 1]) {
        g.save()
        g.translate(s * 38, -222)
        g.rotate(s * 0.35)
        form(
          g,
          blob([
            [-17, 6, 1],
            [-4, -28, 1],
            [17, 6, 1],
          ]),
          '#4C3E60',
          () =>
            paint(
              g,
              blob([
                [-8, 6, 1],
                [-3, -15, 1],
                [9, 6, 1],
              ]),
              '#F3A7B8',
            ),
        )
        g.restore()
      }
      band(g, '#4C3E60')
      break
    case 'headphone': {
      g.strokeStyle = INK
      g.lineWidth = 14
      g.beginPath()
      if (side) {
        g.moveTo(-6, -240)
        g.lineTo(-6, -176)
      } else g.ellipse(0, -176, 62, 66, 0, Math.PI, 0)
      g.stroke()
      g.strokeStyle = '#7A6AA6'
      g.lineWidth = 8.5
      g.stroke()
      for (const x of side ? [-5] : [-63, 63])
        form(g, side ? oval(x, -160, 17, 20) : box(x - 11, -181, 22, 40, 10), '#EE7F9B', () =>
          paint(g, side ? oval(x, -160, 9, 11) : box(x - 11, -160, 22, 22, 8), shade('#EE7F9B', 0.18)),
        )
      break
    }
    case 'flower':
      line(
        g,
        [
          [-58, -200],
          [-34, -221],
          [0, -228],
          [34, -221],
          [58, -200],
        ],
        INK,
        9,
      )
      line(
        g,
        [
          [-58, -200],
          [-34, -221],
          [0, -228],
          [34, -221],
          [58, -200],
        ],
        '#6DA061',
        5,
      )
      ;[
        [-54, -204, '#F49AB5'],
        [-29, -222, '#FFE3C2'],
        [0, -229, '#BFA0EE'],
        [29, -222, '#F49AB5'],
        [54, -204, '#FFE3C2'],
      ].forEach(([x, y, c]) => {
        const [px, py] = [Number(x), Number(y)]
        const petals = new Path2D()
        for (let i = 0; i < 5; i++) petals.addPath(oval(px + 6 * Math.cos((i * 2 * Math.PI) / 5 - 1.57), py + 6 * Math.sin((i * 2 * Math.PI) / 5 - 1.57), 6, 6))
        g.strokeStyle = INK
        g.lineWidth = 4
        g.stroke(petals)
        paint(g, petals, String(c))
        paint(g, oval(px, py, 3.6, 3.6), '#FFC94D')
      })
      break
  }
  g.restore()
}
function band(g: G, c: string) {
  line(
    g,
    [
      [-59, -196],
      [-38, -221],
      [0, -231],
      [38, -221],
      [59, -196],
    ],
    INK,
    10,
  )
  line(
    g,
    [
      [-59, -196],
      [-38, -221],
      [0, -231],
      [38, -221],
      [59, -196],
    ],
    c,
    5.5,
  )
}

// ---------- 몸 ----------
type Outfit = { sleeve: (c: string) => string; pants: string; shoes: string; hem: number; mitten?: string }
const OUTFITS: Record<string, Outfit> = {
  p1: { sleeve: () => '#6A6577', pants: '#4A414F', shoes: '#75616B', hem: -54 },
  p2: { sleeve: (c) => c, pants: '#41566A', shoes: '#85523F', hem: -40 },
  p3: { sleeve: (c) => c, pants: '#7B3F66', shoes: '#CF8E44', hem: -56, mitten: '#7B3F66' },
  p4: { sleeve: (c) => c, pants: '#3D3C57', shoes: '#96543F', hem: -52 },
  hanbok: { sleeve: (c) => light(c, 0.5), pants: '#6F7FB8', shoes: '#F0E4D8', hem: -58 },
  longpad: { sleeve: (c) => c, pants: '#3A3646', shoes: '#ECE6EE', hem: -26 },
}
const outfitOf = (l: Look) => OUTFITS[l.outfitStyle] ?? OUTFITS.p1

/** 다리 하나. (0, 0)이 엉덩이, 길이 56 */
function leg(g: G, l: Look, side: boolean, far = false) {
  const o = outfitOf(l)
  const pants = l.pantsColor === 'base' ? o.pants : l.pantsColor
  const shoes = l.shoesColor === 'base' ? o.shoes : l.shoesColor
  const pc = far ? shade(pants, 0.3) : pants
  const sc = far ? shade(shoes, 0.3) : shoes
  form(g, box(-12, -8, 24, 52, 7), pc, () => paint(g, box(2, -8, 12, 54, 0), shade(pc, 0.16)))
  if (l.outfitStyle === 'p3' || l.outfitStyle === 'p4') form(g, box(-13.5, 32, 27, 9, 4), far ? '#B9AFC0' : '#F7EDE6', undefined, 2.6)
  const shoe = side
    ? blob([
        [-14, 40, 1],
        [-15, 56, 1],
        [8, 56],
        [21, 56, 1],
        [21, 48],
        [10, 42],
        [8, 38, 1],
      ])
    : blob([
        [-13, 40, 1],
        [-16, 50],
        [-15, 56, 1],
        [15, 56, 1],
        [16, 50],
        [13, 40, 1],
      ])
  form(g, shoe, sc, () => {
    paint(g, box(-20, 51.5, 44, 6, 0), shade(sc, 0.36))
    if (side)
      line(
        g,
        [
          [2, 43],
          [8, 46],
        ],
        light(sc, 0.4),
        2.4,
      )
    else
      [44, 48].forEach((y) =>
        line(
          g,
          [
            [-5, y],
            [5, y],
          ],
          light(sc, 0.4),
          2,
        ),
      )
  })
}

/** 팔 하나. (0, 0)이 어깨, 아래로 늘어져요 */
function arm(g: G, l: Look, far = false) {
  const o = outfitOf(l)
  const base = o.sleeve(l.outfitColor)
  const c = far ? shade(base, 0.28) : base
  const skin = far ? shade(skinOf(l), 0.24) : skinOf(l)
  form(g, oval(0, 45, 8.5, 9), o.mitten ? (far ? shade(o.mitten, 0.3) : o.mitten) : skin)
  const wide = l.outfitStyle === 'hanbok' ? 4 : l.outfitStyle === 'longpad' || l.outfitStyle === 'p4' ? 1.5 : 0
  form(
    g,
    blob([
      [-10, -4],
      [-11 - wide * 0.4, 18],
      [-11 - wide, 38, 1],
      [11 + wide, 38, 1],
      [11 + wide * 0.4, 18],
      [10, -4],
      [0, -10],
    ]),
    c,
    () => {
      paint(
        g,
        blob([
          [3, -12],
          [14, -6],
          [18, 40],
          [3, 40],
        ]),
        shade(c, 0.15),
      )
      if (l.outfitStyle === 'p4' || l.outfitStyle === 'p1' || l.outfitStyle === 'p3') paint(g, box(-18, 31, 36, 9, 0), shade(c, 0.2))
      if (l.outfitStyle === 'longpad')
        [6, 19].forEach((y) =>
          line(
            g,
            [
              [-14, y],
              [0, y + 3],
              [14, y],
            ],
            shade(c, 0.32),
            2.4,
          ),
        )
      if (l.outfitStyle === 'hanbok') paint(g, box(-20, 30, 40, 10, 0), l.outfitColor)
    },
  )
}

function torso(g: G, l: Look, view: View) {
  const c = l.outfitColor
  const id = l.outfitStyle
  const { hem } = outfitOf(l)
  const side = view === 'side'
  const front = view === 'front'
  // 목
  form(g, box(-11, -132, 22, 24, 6), shade(skinOf(l), 0.16), undefined, 0)
  const wTop = side ? 21 : 33
  const wBot = side ? 25 : id === 'longpad' ? 43 : id === 'hanbok' ? 42 : 39
  const body = mirror([
    [-wTop + 6, -118],
    [-wTop, -106],
    [-wBot + 2, hem - 20],
    [-wBot, hem, 1],
    [-wBot / 2, hem + 3],
  ])

  if (id === 'hanbok') {
    // 치마폭 넓은 아래옷 위에 짧은 저고리
    const skirt = l.pantsColor === 'base' ? '#D9566B' : l.pantsColor
    const w = side ? 32 : 46
    form(
      g,
      mirror([
        [-24, -92],
        [-w + 4, -60],
        [-w, -26, 1],
        [-w / 2, -21],
      ]),
      skirt,
      () => {
        for (const x of side ? [-12, 8] : [-26, -9, 9, 26])
          line(
            g,
            [
              [x * 0.6, -88],
              [x, -56],
              [x * 1.15, -20],
            ],
            shade(skirt, 0.24),
            2.6,
          )
        paint(g, box(-60, -33, 120, 5, 0), '#F6CF7A')
      },
    )
    form(
      g,
      mirror([
        [-wTop + 6, -118],
        [-wTop, -106],
        [-wTop - 3, -84, 1],
        [-14, -80],
      ]),
      light(c, 0.5),
      () => {
        if (!side) paint(g, box(-50, -88, 100, 12, 0), c)
      },
    )
    if (front) {
      line(
        g,
        [
          [-15, -119],
          [2, -98],
          [6, -84],
        ],
        '#FFFFFF',
        6,
      )
      line(
        g,
        [
          [15, -119],
          [2, -98],
        ],
        '#FFFFFF',
        6,
      )
      line(
        g,
        [
          [3, -96],
          [-6, -72],
          [-9, -52],
        ],
        INK,
        8,
      )
      line(
        g,
        [
          [3, -96],
          [12, -76],
          [12, -60],
        ],
        INK,
        8,
      )
      line(
        g,
        [
          [3, -96],
          [-6, -72],
          [-9, -52],
        ],
        '#E8616E',
        4.5,
      )
      line(
        g,
        [
          [3, -96],
          [12, -76],
          [12, -60],
        ],
        '#E8616E',
        4.5,
      )
      form(g, oval(3, -97, 6, 4.5), '#E8616E', undefined, 2.2)
    }
    return
  }

  form(g, body, c, () => {
    paint(
      g,
      blob([
        [wTop * 0.35, -122],
        [wTop + 10, -118],
        [wBot + 10, hem + 6],
        [wBot * 0.45, hem + 6],
      ]),
      shade(c, 0.14),
    )
    if (id === 'p1' || id === 'longpad') {
      const ys = id === 'p1' ? [-100, -84, -68] : [-102, -84, -66, -48]
      ys.forEach((y) =>
        line(
          g,
          [
            [-wBot - 4, y - 2],
            [-wBot / 2, y + 2],
            [0, y],
            [wBot / 2, y + 2],
            [wBot + 4, y - 2],
          ],
          shade(c, 0.36),
          2.6,
        ),
      )
      ys.forEach((y) =>
        line(
          g,
          [
            [-wBot + 9, y + 6],
            [-wBot * 0.4, y + 8],
          ],
          light(c, 0.22),
          3,
        ),
      )
    }
    if (id === 'p4') {
      const d = shade(c, 0.26)
      for (const x of side ? [-12, 12] : [-27, -16, 16, 27])
        line(
          g,
          [
            [x * 0.85, -112],
            [x, -66],
          ],
          d,
          2.4,
        )
      for (let y = -106; y < -68; y += 13) {
        line(
          g,
          [
            [-6, y],
            [6, y + 7],
            [-6, y + 13],
          ],
          d,
          2.6,
        )
        line(
          g,
          [
            [6, y],
            [-6, y + 7],
            [6, y + 13],
          ],
          d,
          2.6,
        )
      }
      paint(g, box(-60, hem - 9, 120, 14, 0), shade(c, 0.16))
      for (let x = -42; x < 46; x += 8)
        line(
          g,
          [
            [x, hem - 7],
            [x, hem + 3],
          ],
          d,
          2,
        )
    }
    if (id === 'p2' || id === 'p3') {
      const inner = id === 'p2' ? '#3C4656' : '#FBEFDC'
      if (front) {
        paint(
          g,
          blob([
            [-12, -124, 1],
            [12, -124, 1],
            [10, hem + 6, 1],
            [-10, hem + 6, 1],
          ]),
          inner,
        )
        ;[-1, 1].forEach((s) =>
          line(
            g,
            [
              [s * 13, -122],
              [s * 10, hem + 6],
            ],
            deep(c),
            2.8,
          ),
        )
      }
      if (side)
        line(
          g,
          [
            [wBot - 5, -114],
            [wBot - 4, hem + 4],
          ],
          deep(c),
          2.6,
        )
      if (front)
        [-1, 1].forEach((s) => {
          const y = id === 'p2' ? -66 : -74
          line(
            g,
            [
              [s * 17, y],
              [s * 31, y],
            ],
            deep(c),
            2.6,
          )
          if (id === 'p2')
            line(
              g,
              [
                [s * 17, y],
                [s * 17, y + 14],
                [s * 31, y + 14],
                [s * 31, y],
              ],
              deep(c),
              2,
            )
        })
      if (view === 'back')
        line(
          g,
          [
            [0, -108],
            [0, hem + 4],
          ],
          shade(c, 0.3),
          2.2,
        )
      paint(g, box(-60, hem - 5, 120, 10, 0), shade(c, 0.22))
      if (front) paint(g, box(-9, hem - 8, 18, 14, 0), inner)
    }
  })

  // 옷깃과 여밈
  if (id === 'p1') {
    const hood = '#6A6577'
    form(
      g,
      side
        ? blob([
            [-24, -122],
            [-22, -106],
            [2, -102],
            [22, -110],
            [18, -122],
            [0, -116],
          ])
        : mirror([
            [-32, -124],
            [-31, -110],
            [-14, -101],
          ]),
      hood,
      () => paint(g, box(-40, -108, 80, 10, 0), shade(hood, 0.2)),
    )
    if (front) {
      line(
        g,
        [
          [0, -101],
          [0, -55],
        ],
        INK,
        5,
      )
      line(
        g,
        [
          [0, -100],
          [0, -56],
        ],
        '#D8D2E0',
        2.2,
      )
      ;[-1, 1].forEach((s) =>
        line(
          g,
          [
            [s * 9, -104],
            [s * 10, -88],
          ],
          '#F7F1F5',
          3,
        ),
      )
    }
  }
  if (id === 'longpad') {
    form(g, side ? box(-21, -128, 42, 20, 9) : box(-28, -129, 56, 21, 10), c, () => paint(g, box(-30, -115, 60, 8, 0), shade(c, 0.2)))
    if (front)
      line(
        g,
        [
          [0, -108],
          [0, hem],
        ],
        INK,
        5,
      )
    if (front)
      line(
        g,
        [
          [0, -107],
          [0, hem - 1],
        ],
        light(c, 0.5),
        2,
      )
  }
  if (id === 'p2') {
    form(
      g,
      side
        ? blob([
            [-28, -124],
            [-26, -106],
            [-2, -102],
            [20, -112],
            [16, -122],
          ])
        : view === 'back'
          ? mirror([
              [-32, -124],
              [-30, -106],
              [-12, -94],
            ])
          : blob([
              [-31, -124],
              [-32, -108],
              [-16, -98],
              [-9, -106],
              [-15, -122],
            ]),
      c,
      () => paint(g, box(-40, -108, 80, 14, 0), shade(c, 0.18)),
    )
    if (front) {
      form(
        g,
        blob([
          [31, -124],
          [32, -108],
          [16, -98],
          [9, -106],
          [15, -122],
        ]),
        c,
        () => paint(g, box(0, -108, 40, 14, 0), shade(c, 0.18)),
      )
      ;[-88, -74, -52].forEach((y) => paint(g, oval(15, y, 2.4, 2.4), light(c, 0.6)))
    }
  }
  if (id === 'p4')
    form(g, side ? box(-17, -128, 34, 17, 8) : box(-20, -129, 40, 18, 8), c, () =>
      [-12, -4, 4, 12].forEach((x) =>
        line(
          g,
          [
            [x, -127],
            [x, -112],
          ],
          shade(c, 0.26),
          2.2,
        ),
      ),
    )
  if (id === 'p3')
    form(
      g,
      side
        ? blob([
            [-22, -120],
            [-20, -108],
            [6, -106],
            [18, -116],
          ])
        : mirror([
            [-27, -122],
            [-26, -110],
            [-13, -106],
            [-10, -120],
          ]),
      c,
      undefined,
      2.6,
    )
}

function scarf(g: G, l: Look, view: View, sway: number) {
  if (l.scarfColor === 'none') return
  const c = l.scarfColor
  const tail = (x: number, len: number, rot: number) => {
    g.save()
    g.translate(x, -108)
    g.rotate(rot)
    form(
      g,
      blob([
        [-9, -4, 1],
        [-10, len, 1],
        [10, len, 1],
        [9, -4, 1],
      ]),
      c,
      () => {
        paint(g, box(-12, len - 14, 24, 5, 0), light(c, 0.45))
        paint(g, box(3, -6, 10, len + 8, 0), shade(c, 0.14))
      },
    )
    ;[-6, 0, 6].forEach((dx) =>
      line(
        g,
        [
          [dx, len],
          [dx, len + 5],
        ],
        INK,
        2.6,
      ),
    )
    g.restore()
  }
  if (view === 'front') tail(15, 40, -0.05 + sway)
  if (view === 'side') tail(-19, 36, 0.35 + sway)
  form(g, view === 'side' ? box(-26, -131, 52, 25, 12) : box(-35, -132, 70, 26, 13), c, () => {
    paint(g, box(-40, -115, 80, 12, 0), shade(c, 0.18))
    line(
      g,
      [
        [-30, -121],
        [-6, -115],
        [28, -122],
      ],
      shade(c, 0.3),
      2.6,
    )
  })
}

// ---------- 손에 드는 소품 ----------
/** (0, 0)이 손. 물건은 손 뒤에 그려져서 쥔 것처럼 보여요 */
function heldItem(g: G, id: Look['prop']) {
  switch (id) {
    case 'lantern': {
      const glow = g.createRadialGradient(0, 34, 4, 0, 34, 40)
      glow.addColorStop(0, 'rgba(255,205,110,0.55)')
      glow.addColorStop(1, 'rgba(255,170,80,0)')
      g.fillStyle = glow
      g.fillRect(-42, -8, 84, 84)
      g.strokeStyle = INK
      g.lineWidth = 5.5
      g.stroke(oval(0, 9, 10, 11))
      g.strokeStyle = '#B5653C'
      g.lineWidth = 2.4
      g.stroke(oval(0, 9, 10, 11))
      form(g, box(-13, 23, 26, 28, 8), '#FFD777', () => {
        paint(g, oval(0, 40, 8, 11), '#FFF3C4')
        paint(
          g,
          blob([
            [-4, 44],
            [0, 30, 1],
            [4, 44],
            [0, 48],
          ]),
          '#FF9B45',
        )
      })
      for (const x of [-6, 6])
        line(
          g,
          [
            [x, 25],
            [x * 1.3, 37],
            [x, 49],
          ],
          '#9A5233',
          2.2,
        )
      form(
        g,
        blob([
          [-12, 24, 1],
          [-7, 16],
          [7, 16],
          [12, 24, 1],
        ]),
        '#B5653C',
        undefined,
        2.6,
      )
      form(g, box(-14, 49, 28, 8, 3), '#B5653C', undefined, 2.6)
      break
    }
    case 'camera':
      form(g, box(-6, -13, 17, 8, 3), '#C9BBC9', undefined, 2.6)
      form(g, box(-20, -7, 42, 27, 6), '#6B4A52', () => paint(g, box(-24, -8, 50, 9, 0), '#D9CBD3'))
      form(g, oval(1, 8, 10.5, 10.5), '#4A3A4E', () => paint(g, oval(1, 8, 6.5, 6.5), '#6FA3D8'), 2.6)
      paint(g, oval(-1.5, 5.5, 2.4, 2.4), '#FFFFFF')
      break
    case 'sparkler':
      line(
        g,
        [
          [-4, 8],
          [24, -36],
        ],
        INK,
        5,
      )
      line(
        g,
        [
          [-4, 8],
          [24, -36],
        ],
        '#B9AFC0',
        2,
      )
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 6
        const r = i % 2 ? 12 : 19
        line(
          g,
          [
            [24 + 5 * Math.cos(a), -36 + 5 * Math.sin(a)],
            [24 + r * Math.cos(a), -36 + r * Math.sin(a)],
          ],
          i % 2 ? '#FFB347' : '#FFE07A',
          2.6,
        )
      }
      paint(g, oval(24, -36, 6, 6), '#FFF8DC')
      break
    case 'cocoa':
      g.strokeStyle = INK
      g.lineWidth = 9
      g.stroke(oval(16, 2, 7, 8))
      g.strokeStyle = '#C46E4C'
      g.lineWidth = 4
      g.stroke(oval(16, 2, 7, 8))
      form(
        g,
        blob([
          [-14, -14, 1],
          [-12, 12],
          [-8, 18],
          [8, 18],
          [12, 12],
          [14, -14, 1],
        ]),
        '#C46E4C',
        () => paint(g, box(3, -16, 16, 40, 0), shade('#C46E4C', 0.18)),
      )
      form(g, oval(0, -14, 14, 5), '#6B3B2C', undefined, 2.6)
      form(g, box(-9, -21, 9, 8, 3), '#FFF7EE', undefined, 2)
      form(g, box(1, -20, 9, 8, 3), '#FFF7EE', undefined, 2)
      break
    case 'marshmallow':
      line(
        g,
        [
          [-6, 10],
          [22, -34],
        ],
        INK,
        6,
      )
      line(
        g,
        [
          [-6, 10],
          [22, -34],
        ],
        '#8F5A3C',
        3,
      )
      for (const [x, y] of [
        [13, -20],
        [22, -35],
      ]) {
        g.save()
        g.translate(x, y)
        g.rotate(-1.0)
        form(g, box(-7.5, -8.5, 15, 17, 5), '#FFF3E2', () => paint(g, box(-8, 1, 16, 10, 0), '#E9B57C'), 2.6)
        g.restore()
      }
      break
    case 'gift_small':
      form(g, box(-18, -8, 36, 30, 4), '#F7DCC4', () => {
        paint(g, box(4, -8, 16, 32, 0), shade('#F7DCC4', 0.12))
        paint(g, box(-4, -10, 8, 36, 0), '#8F6BD6')
      })
      form(g, box(-20, -12, 40, 10, 3), '#F7DCC4', () => paint(g, box(-4, -14, 8, 14, 0), '#8F6BD6'), 2.6)
      for (const k of [-1, 1]) form(g, oval(k * 8, -17, 8, 5, k * 0.4), '#8F6BD6', undefined, 2.6)
      break
    case 'lucky_bag':
      form(
        g,
        blob([
          [-9, -6],
          [-20, 10],
          [-17, 26],
          [0, 30],
          [17, 26],
          [20, 10],
          [9, -6],
        ]),
        '#D8404B',
        () =>
          paint(
            g,
            blob([
              [4, -8],
              [24, 4],
              [24, 34],
              [2, 34],
            ]),
            shade('#D8404B', 0.2),
          ),
      )
      form(
        g,
        blob([
          [-7, -5],
          [-13, -16, 1],
          [-4, -13],
          [0, -18, 1],
          [4, -13],
          [13, -16, 1],
          [7, -5],
        ]),
        '#D8404B',
        undefined,
        2.6,
      )
      line(
        g,
        [
          [-9, -5],
          [0, -3],
          [9, -5],
        ],
        INK,
        7,
      )
      line(
        g,
        [
          [-9, -5],
          [0, -3],
          [9, -5],
        ],
        '#F6BE4C',
        3.6,
      )
      form(
        g,
        oval(0, 13, 8, 8),
        '#F6BE4C',
        () => {
          line(
            g,
            [
              [0, 8],
              [0, 18],
            ],
            '#B4703A',
            2,
          )
          line(
            g,
            [
              [-5, 13],
              [5, 13],
            ],
            '#B4703A',
            2,
          )
        },
        2.2,
      )
      break
  }
}

// ---------- 전신 ----------
/** step: null이면 서 있기, 0~1이면 걷기 한 바퀴 */
export function drawCharacter(g: G, l: Look, view: View, step: number | null) {
  const go = step === null ? 0 : 1
  const ph = (step ?? 0) * Math.PI * 2
  const s = Math.sin(ph) * go
  const side = view === 'side'
  const skirt = l.outfitStyle === 'hanbok' || l.outfitStyle === 'longpad'
  const sway = Math.sin(ph - 0.7) * 0.05 * go
  /** 발을 모을 때 몸이 살짝 올라가요 */
  const bob = go * (side ? -2.6 * Math.abs(Math.cos(ph)) : -2.6 * Math.abs(s))

  const at = (x: number, y: number, rot: number, f: () => void) => {
    g.save()
    g.translate(x, y)
    g.rotate(rot)
    f()
    g.restore()
  }
  const prop = l.prop !== 'none'
  /** 팔이 흔들려도 물건은 똑바로 */
  const hold = (x: number, y: number, tilt: number) => prop && at(x, y, -tilt, () => heldItem(g, l.prop))

  if (side) {
    const swing = skirt ? 0.36 : 0.5
    at(3, -100 + bob, s * 0.55, () => arm(g, l, true))
    at(3, -56 - Math.max(0, -Math.cos(ph)) * 5 * go, s * swing, () => leg(g, l, true, true))
    at(-1, -56 - Math.max(0, Math.cos(ph)) * 5 * go, -s * swing, () => leg(g, l, true))
    at(0, bob, 0, () => {
      hairBehind(g, l, view)
      torso(g, l, view)
      const a = -s * (prop ? 0.3 : 0.55) - (prop ? 0.5 : 0)
      at(-1, -100, a, () => {
        hold(0, 47, a)
        arm(g, l)
      })
      scarf(g, l, view, sway)
      face(g, l, view)
      if (l.glasses) glasses(g, view)
      hairFront(g, l, view, sway)
      hat(g, l, view)
    })
    return
  }

  const back = view === 'back'
  const m = back ? -1 : 1
  if (!back) at(0, bob, 0, () => hairBehind(g, l, view))
  for (const k of [-1, 1]) {
    // 앞에서 보면 드는 발이 올라가며 짧아 보여요
    const up = Math.max(0, k * s)
    g.save()
    g.translate(k * 16, -56 - up * 2)
    g.scale(1, 1 - up * 0.17)
    leg(g, l, false)
    g.restore()
  }
  at(0, bob, 0, () => {
    const armAt = (k: number) => {
      const a = -k * (l.outfitStyle === 'longpad' || l.outfitStyle === 'hanbok' ? 0.32 : 0.24) + k * s * 0.05
      at(k * 35, -101, a, () => {
        g.scale(1, 1 - Math.max(0, -k * s) * 0.14)
        if (k === m) hold(0, 47, a)
        arm(g, l)
      })
    }
    armAt(-1)
    armAt(1)
    torso(g, l, view)
    scarf(g, l, view, sway)
    face(g, l, view)
    if (l.glasses && !back) glasses(g, view)
    hairFront(g, l, view, sway)
    hat(g, l, view)
  })
}
