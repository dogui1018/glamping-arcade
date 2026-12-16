import { PC_CAMP } from './pcCamp'

/** 맵 스팟 (화면정의서 S-01~S-05). 위치는 pixelcore 장면을 그린 배치표에서 와요 (월드 px). */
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

const at = (id: SpotId) => ({ x: PC_CAMP.spots[id][0], y: PC_CAMP.spots[id][1] })

export const SPOTS: Spot[] = [
  { id: 'info', screenId: 'S-01', title: '캠프 게시판', prompt: '게시판 보기', ...at('info') },
  { id: 'photo', screenId: 'S-02', title: '포토 스팟', prompt: '사진 남기기', ...at('photo') },
  { id: 'tent', screenId: 'S-03', title: '내 카라반', prompt: '내 추억 보기', ...at('tent') },
  { id: 'arcade', screenId: 'S-04', title: '오락기', prompt: '미니게임', ...at('arcade') },
  { id: 'gate', screenId: 'S-05', title: '출구 게이트', prompt: '게이트 살펴보기', ...at('gate') },
]
