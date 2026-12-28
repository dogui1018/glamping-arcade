import type { Glyph } from '@/components/ui/icons'

/** 캠핑장에서 하는 동작. id는 친구에게 보내는 이름이라 바꾸면 안 돼요. 손폭죽 빼고는 엔딩 영화에도 나와요 */
export type Emote = 'Waving' | 'Cheering' | 'Dance' | 'Skeletons_Taunt' | 'Melee_2H_Attack_Spin' | 'Push_Ups' | 'Lie_Idle' | 'Sit_Floor_Idle' | 'Sparkler'
/** 달리기는 이모트가 아니라 켜고 끄는 상태예요. 켜 두면 걷는 대신 달려요 */
export type Choice = Emote | 'Run'
type Info = {
  id: Choice
  icon: Glyph
  /** 단추에 적는 짧은 이름 */
  text: string
  label: string
  /** 시작할 때 몸을 돌리는 방향. 0이면 화면을 봐요. 없으면 보던 쪽 그대로 */
  turn?: number
  /** 이름표를 띄울 높이 (서 있을 때 2.95) */
  tag?: number
}
/** 맨 위에서 시계 방향으로 놓여요 */
export const EMOTES: Info[] = [
  { id: 'Waving', icon: 'wave', text: '인사', label: '인사하기' },
  { id: 'Cheering', icon: 'cheer', text: '환호', label: '환호하기' },
  { id: 'Dance', icon: 'dance', text: '춤추기', label: '춤추기', turn: 0 },
  { id: 'Skeletons_Taunt', icon: 'joy', text: '폴짝', label: '신나서 폴짝 뛰기', turn: 0 },
  { id: 'Melee_2H_Attack_Spin', icon: 'spin', text: '빙글', label: '빙글 돌기', turn: 0 },
  { id: 'Run', icon: 'run', text: '달리기', label: '달리기' },
  { id: 'Push_Ups', icon: 'push', text: '푸시업', label: '팔굽혀펴기', turn: 1.1, tag: 2.2 },
  { id: 'Lie_Idle', icon: 'sleep', text: '눕기', label: '눕기', turn: 1.1, tag: 1.7 },
  { id: 'Sit_Floor_Idle', icon: 'sit', text: '앉기', label: '앉기', tag: 2.2 },
  { id: 'Sparkler', icon: 'spark', text: '손폭죽', label: '손폭죽 들기' },
]
export const emoteInfo = (id?: string | null) => EMOTES.find((e) => e.id === id)
