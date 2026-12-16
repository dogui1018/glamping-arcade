import { REF_CAMP } from './refCamp'

/** 맵 스팟 (화면정의서 S-01~S-05). 위치는 배경 배치표(art/ref_camp/layout.py)에서 와요 (월드 px). */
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

const at = (id: SpotId) => ({ x: REF_CAMP.spots[id][0], y: REF_CAMP.spots[id][1] })

export const SPOTS: Spot[] = [
  { id: 'info', screenId: 'S-01', title: '캠프 표지판', prompt: '표지판 보기', ...at('info') },
  { id: 'photo', screenId: 'S-02', title: '텐트 포토존', prompt: '사진 남기기', ...at('photo') },
  { id: 'tent', screenId: 'S-03', title: '내 카라반', prompt: '내 추억 보기', ...at('tent') },
  { id: 'arcade', screenId: 'S-04', title: '레트로 TV', prompt: '미니게임', ...at('arcade') },
  { id: 'gate', screenId: 'S-05', title: '호숫가 울타리', prompt: '울타리 살펴보기', ...at('gate') },
]
