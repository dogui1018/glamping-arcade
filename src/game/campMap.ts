import { MAP_H, MAP_W } from './constants'

/** 타일 번호 (public/game/tiles.png 순서) */
export const T = { GRASS: 0, FLOWER: 1, PATH: 2, PLAZA: 3, WATER: 4, TREE: 5, FENCE: 6, BUSH: 7 } as const
export const BLOCKING = [T.WATER, T.TREE, T.FENCE, T.BUSH]

/**
 * 글램핑장 W-01 임시 배치. 화면정의서 '맵 구성' 그림과 같은 구역이에요.
 * 배경 그림은 M5 맵 아트 작업 때 바꿔요.
 */
export function buildCampMap(): number[][] {
  const m: number[][] = Array.from({ length: MAP_H }, (_, y) =>
    Array.from({ length: MAP_W }, (_, x) => ((x * 7 + y * 13) % 17 === 0 ? T.FLOWER : T.GRASS)),
  )
  const rect = (x0: number, y0: number, x1: number, y1: number, t: number) => {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) m[y][x] = t
  }

  // 가장자리 숲
  rect(0, 0, MAP_W - 1, 0, T.TREE)
  rect(0, MAP_H - 1, MAP_W - 1, MAP_H - 1, T.TREE)
  rect(0, 0, 0, MAP_H - 1, T.TREE)
  rect(MAP_W - 1, 0, MAP_W - 1, MAP_H - 1, T.TREE)
  for (const [x, y] of [[1, 1], [2, 1], [1, 2], [38, 1], [37, 1], [38, 2], [1, 22], [2, 22], [38, 22], [14, 2], [25, 3], [15, 20], [24, 21], [13, 12], [27, 12]]) m[y][x] = T.TREE

  // 캠프파이어 광장 (가운데)
  rect(16, 9, 23, 14, T.PLAZA)
  // 산책로: 광장 → 네 구역
  rect(9, 11, 16, 11, T.PATH)
  rect(9, 8, 9, 11, T.PATH)
  rect(23, 11, 31, 11, T.PATH)
  rect(31, 8, 31, 11, T.PATH)
  rect(9, 13, 16, 13, T.PATH)
  rect(9, 13, 9, 17, T.PATH)
  rect(23, 13, 34, 13, T.PATH)
  rect(34, 13, 34, 18, T.PATH)

  // 텐트존 울타리 일부와 덤불
  for (const x of [3, 4, 5, 6, 11, 12, 13]) m[2][x] = T.FENCE
  for (const [x, y] of [[3, 9], [13, 9], [26, 9], [36, 9], [3, 15], [13, 21], [26, 21]]) m[y][x] = T.BUSH
  // 개울 (아래 가운데)
  rect(17, 19, 22, 20, T.WATER)
  return m
}

/** 추억의 길 E-02: 가로로 긴 길. 사진 수에 맞춰 길이가 늘어나요. */
export function buildRoadMap(signCount: number): { map: number[][]; width: number; height: number } {
  const width = Math.max(30, 10 + signCount * 6)
  const height = 13 // 가로 화면 높이보다 짧으면 아래가 비어 보여서 넉넉하게
  const map = Array.from({ length: height }, (_, y) =>
    Array.from({ length: width }, (_, x) => {
      if (y === 0 || y === height - 1) return T.TREE
      if (y === 6) return T.PATH
      if (x === 0) return T.TREE
      return (x * 5 + y * 3) % 11 === 0 ? T.FLOWER : T.GRASS
    }),
  )
  return { map, width, height }
}
