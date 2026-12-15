/**
 * 캠프 맵 배치표. 좌표는 월드 px (맵 그림 640×360 기준), 소품은 바닥 가운데가 기준점이에요.
 * body: 발밑 충돌 상자 [너비, 높이] — 없으면 지나갈 수 있어요.
 * light: 밤에 켜지는 불빛 [반지름, 색, 세기, 바닥에서 높이]
 */
export type Placement = {
  key: string
  x: number
  y: number
  body?: [number, number]
  flip?: boolean
  light?: [number, number, number, number]
  /** 스팟 연결 (게이트처럼 상태를 바꿀 물체) */
  ref?: 'gate'
}

const TREE_BODY: [number, number] = [14, 8]

/** 맵 가장자리 숲. 그림의 워터마크 자리(왼쪽 위, 오른쪽 아래)도 나무와 덤불로 가려요. */
function forest(): Placement[] {
  const out: Placement[] = []
  // 위쪽 줄
  for (let x = 12; x <= 640; x += 34) out.push({ key: x % 68 === 12 ? 'pineTall' : 'pineSmall', x, y: x % 68 === 12 ? 34 : 28, body: TREE_BODY })
  // 왼쪽, 오른쪽
  for (let y = 80; y <= 340; y += 46) {
    out.push({ key: 'pineTall', x: 10, y, body: TREE_BODY })
    out.push({ key: 'pineTall', x: 630, y: y + 20, body: TREE_BODY })
  }
  // 아래쪽 줄 (오른쪽 아래 워터마크를 덮는 덤불 포함)
  for (let x = 30; x <= 460; x += 40) out.push({ key: x % 80 === 30 ? 'pineSmall' : 'bush', x, y: 362, body: TREE_BODY })
  for (let x = 470; x <= 640; x += 28) out.push({ key: 'bush', x, y: 356 })
  for (let x = 480; x <= 640; x += 40) out.push({ key: 'pineSmall', x: x + 14, y: 372 })
  return out
}

export const CAMP_LAYOUT: Placement[] = [
  ...forest(),

  // S-03 텐트 구역 (왼쪽 위 공터)
  { key: 'bellTent', x: 118, y: 112, body: [100, 22], light: [80, 0xffd890, 1.1, 40] },
  { key: 'aTent', x: 204, y: 150, body: [70, 14], light: [50, 0xffd890, 0.7, 20] },
  { key: 'lantern', x: 178, y: 126, body: [8, 4], light: [40, 0xffc060, 1.2, 10] },
  { key: 'logs', x: 76, y: 140, body: [26, 8] },

  // S-01 가운데 광장: 캠프파이어와 정보판
  { key: 'campfire', x: 320, y: 196, body: [36, 12] },
  { key: 'chair', x: 290, y: 200, body: [12, 6] },
  { key: 'chair2', x: 350, y: 200, body: [12, 6] },
  { key: 'board', x: 362, y: 160, body: [22, 6] },
  { key: 'lightPole', x: 270, y: 160, body: [6, 4], light: [50, 0xffd15c, 1.0, 46] },

  // S-02 포토존 (오른쪽 위 공터) + 봉인 상자
  { key: 'photoBooth', x: 490, y: 112, body: [46, 14], light: [60, 0xffd15c, 1.2, 40] },
  { key: 'lightPole', x: 446, y: 118, body: [6, 4], light: [44, 0xffd15c, 0.9, 46] },
  { key: 'lightPole', x: 534, y: 118, body: [6, 4], flip: true, light: [44, 0xffd15c, 0.9, 46] },
  { key: 'chest', x: 530, y: 140, body: [24, 10] },
  { key: 'flowers', x: 440, y: 140 },

  // S-04 오락기 (왼쪽 아래 공터)
  { key: 'arcade', x: 112, y: 262, body: [26, 10], light: [40, 0x5cc8ff, 1.0, 30] },
  { key: 'arcade', x: 144, y: 262, body: [26, 10], light: [40, 0xb48cff, 1.0, 30] },
  { key: 'table', x: 150, y: 314, body: [66, 16] },

  // S-05 출구 게이트 (오른쪽 아래 공터)
  { key: 'fence', x: 522, y: 284, body: [38, 6] },
  { key: 'gate', x: 556, y: 286, body: [34, 8], ref: 'gate', light: [44, 0xffd15c, 0.8, 34] },
  { key: 'fence', x: 590, y: 284, body: [38, 6] },
  { key: 'signpost', x: 470, y: 256, body: [10, 6] },

  // 장식
  { key: 'rocks', x: 400, y: 330, body: [24, 8] },
  { key: 'flowers', x: 236, y: 290 },
  { key: 'flowers', x: 410, y: 210 },
  { key: 'bush', x: 250, y: 330, body: [24, 8] },
]

/** 연못 (부딪히는 영역) */
export const POND = { x: 320, y: 289, w: 92, h: 62 }

/** 캠프파이어 불빛 위치 */
export const FIRE = { x: 320, y: 186 }

/** 처음 나타나는 곳, 게이트에서 돌아올 때 나타나는 곳 */
export const SPAWN = { x: 320, y: 222 }
export const SPAWN_GATE = { x: 540, y: 310 }
