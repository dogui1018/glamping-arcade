/** 맵 스팟 (화면정의서 S-01~S-05). 위치는 월드 px (맵 그림 640×360 기준)예요. */
export type SpotId = 'info' | 'photo' | 'tent' | 'arcade' | 'gate'

export type Spot = {
  id: SpotId
  screenId: string
  title: string
  /** A 버튼 옆에 뜨는 짧은 안내 */
  prompt: string
  x: number
  y: number
}

export const SPOTS: Spot[] = [
  { id: 'info', screenId: 'S-01', title: '캠프파이어 정보판', prompt: '정보판 보기', x: 356, y: 168 },
  { id: 'photo', screenId: 'S-02', title: '포토존', prompt: '사진 남기기', x: 490, y: 122 },
  { id: 'tent', screenId: 'S-03', title: '내 텐트', prompt: '내 추억 보기', x: 118, y: 120 },
  { id: 'arcade', screenId: 'S-04', title: '오락기', prompt: '미니게임', x: 132, y: 276 },
  { id: 'gate', screenId: 'S-05', title: '출구 게이트', prompt: '게이트 살펴보기', x: 556, y: 292 },
]
