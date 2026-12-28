/** 맵 스팟 (화면정의서 S-01~S-05). 좌표는 3D 캠프 바닥 (x: 오른쪽, z: 화면 앞쪽) */
export type SpotId = 'info' | 'photo' | 'tent' | 'arcade' | 'gate' | 'fire' | 'sheep' | 'fish' | 'bell'
export type Spot = {
  id: SpotId
  screenId: string
  title: string
  /** A 버튼 옆에 뜨는 짧은 안내 */
  prompt: string
  x: number
  z: number
}

export const SPOTS: Spot[] = [
  { id: 'info', screenId: 'S-01', title: '2027 새해 광장', prompt: '카운트다운 보기', x: 0.6, z: 12.2 },
  { id: 'photo', screenId: 'S-02', title: '텐트 포토존', prompt: '사진 남기기', x: -8.2, z: -1.6 },
  { id: 'tent', screenId: 'S-03', title: '내 카라반', prompt: '내 추억 보기', x: 1.2, z: -6.1 },
  { id: 'arcade', screenId: 'S-04', title: '레트로 TV', prompt: '미니게임', x: 8, z: -2.6 },
  { id: 'gate', screenId: 'S-05', title: '호숫가 선착장', prompt: '선착장 살펴보기', x: 23.2, z: 6 },
  { id: 'fire', screenId: 'S-06', title: '모닥불', prompt: '마시멜로 굽기', x: 0, z: 2.7 },
  { id: 'sheep', screenId: 'S-07', title: '붉은 양 동상', prompt: '복순이와 이야기하기', x: -3.4, z: 14.6 },
  { id: 'fish', screenId: 'S-08', title: '낚시터', prompt: '낚시하기', x: 18.2, z: 6 },
  { id: 'bell', screenId: 'S-09', title: '제야의 종', prompt: '종 치고 소원 적기', x: 5.6, z: 13.9 },
]
