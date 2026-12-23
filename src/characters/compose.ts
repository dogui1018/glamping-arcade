'use client'

import { BODY_HEIGHT, drawCharacter, type G, type View } from './draw'
import { lookKey, type Look } from './look'

/** 벡터 캐릭터(draw.ts)를 게임용 시트와 화면용 캔버스로 옮겨요 (브라우저 전용). */

export type Facing = 'down' | 'left' | 'right' | 'up'
export const FACINGS: readonly Facing[] = ['down', 'left', 'right', 'up']
/** 방향마다 칸 수: 서기 1 + 걷기 8 */
export const FRAMES = 9

/** 한 칸 크기 (캐릭터 좌표). 모자와 소품이 들어갈 여백 포함 */
const FW = 200
const FH = 312
const FEET = FH - 6
/** 게임 시트를 그리는 배율: 큰 화면에서도 또렷하게 */
const SCALE = 1.5

/** 발바닥 가운데가 (0, 0)인 상태에서 한 자세를 그려요. step: 0은 서기, 1~8은 걷기 */
export function drawPose(g: G, look: Look, facing: Facing, step: number) {
  const view: View = facing === 'down' ? 'front' : facing === 'up' ? 'back' : 'side'
  g.save()
  if (facing === 'left') g.scale(-1, 1)
  drawCharacter(g, look, view, step === 0 ? null : (step - 1) / (FRAMES - 1))
  g.restore()
}

export type Sheet = { canvas: HTMLCanvasElement; frameW: number; frameH: number; /** 발바닥 높이 (칸 위에서부터 비율) */ feetY: number; bodyH: number }

const sheets = new Map<string, Promise<Sheet>>()

/** 게임용 시트: 줄 = 방향(정면·왼쪽·오른쪽·뒤), 칸 = 서기 1 + 걷기 8. 같은 모습은 한 번만 그려요. */
export function composeSheet(look: Look): Promise<Sheet> {
  const key = lookKey(look)
  let p = sheets.get(key)
  if (!p) {
    p = Promise.resolve(drawSheet(look))
    sheets.set(key, p)
    if (sheets.size > 12) sheets.delete(sheets.keys().next().value!)
  }
  return p
}

function drawSheet(look: Look): Sheet {
  const frameW = FW * SCALE
  const frameH = FH * SCALE
  const canvas = document.createElement('canvas')
  canvas.width = frameW * FRAMES
  canvas.height = frameH * FACINGS.length
  const g = canvas.getContext('2d')!
  FACINGS.forEach((facing, row) => {
    for (let i = 0; i < FRAMES; i++) {
      g.save()
      g.beginPath()
      g.rect(i * frameW, row * frameH, frameW, frameH)
      g.clip()
      g.translate((i + 0.5) * frameW, row * frameH + FEET * SCALE)
      g.scale(SCALE, SCALE)
      drawPose(g, look, facing, i)
      g.restore()
    }
  })
  return { canvas, frameW, frameH, feetY: FEET / FH, bodyH: BODY_HEIGHT * SCALE }
}
