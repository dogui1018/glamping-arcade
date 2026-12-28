import type { Glyph } from '@/components/ui/icons'

/** 레트로 TV에서 같이 하는 게임들 */
export type GameId = 'bomb' | 'croc' | 'bottle' | 'nunchi' | 'race' | 'ten'
export const GAMES: { id: GameId; name: string; icon: Glyph; how: string }[] = [
  { id: 'bomb', name: '폭탄 돌리기', icon: 'bomb', how: '폭탄이 오면 얼른 친구에게 던지세요. 터질 때 들고 있으면 벌칙!' },
  { id: 'croc', name: '악어 이빨', icon: 'croc', how: '차례대로 이빨을 하나씩 눌러요. 악어가 콱 물면 벌칙!' },
  { id: 'bottle', name: '빈 병 돌리기', icon: 'bottle', how: '병을 돌려서 병 입구가 가리킨 사람이 벌칙!' },
  { id: 'nunchi', name: '눈치게임', icon: 'nunchi', how: '1부터 차례로 누르세요. 동시에 누르거나 끝까지 못 누르면 벌칙!' },
  { id: 'race', name: '붉은 양 달리기', icon: 'race', how: '버튼을 마구 눌러 양을 달리게 하세요. 꼴찌가 벌칙!' },
  { id: 'ten', name: '초 맞추기', icon: 'timer', how: '시계가 가려져요. 속으로 세다가 딱 맞춰 멈추세요. 가장 많이 틀리면 벌칙!' },
]
/** 받침에 맞춰 을/를 */
export const eul = (w: string) => `${w}${(w.charCodeAt(w.length - 1) - 0xac00) % 28 ? '을' : '를'}`
export const gameInfo = (id: GameId) => GAMES.find((g) => g.id === id)!

/** 벌칙 룰렛. 술을 안 마시는 친구도 할 수 있게 섞었어요 */
export const PENALTIES = ['한 잔 마시기', '노래 한 소절', '10초 댄스', '설거지 당번', '물 한 잔 원샷', '성대모사', '벌칙 지목권', '이번엔 통과!']

export const TEETH = 12
export const RACE_GOAL = 50
/** 병과 룰렛이 도는 시간, 시작 전 셋 세는 시간 (초) */
export const SPIN_TIME = 4.2
export const COUNT_TIME = 3
/** 초 맞추기에서 시계가 보이는 시간 (초) */
export const PEEK_TIME = 3
export const MAX_PLAYERS = 7
