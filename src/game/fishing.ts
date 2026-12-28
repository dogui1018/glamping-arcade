import { createStore } from 'zustand/vanilla'
import { useStore } from 'zustand'

/** 낚시 진행. 규칙은 FishingHud가, 3D 모습은 src/three/fishing.ts가 맡아요 */
export type FishStep = 'ready' | 'cast' | 'wait' | 'bite' | 'reel' | 'got' | 'missed'
export type Kind = 'crucian' | 'smelt' | 'trout' | 'carp' | 'crayfish' | 'boot' | 'sock' | 'chest' | 'sheep'
export const CATCH: { kind: Kind; name: string; weight: number; size?: [number, number] }[] = [
  { kind: 'crucian', name: '붕어', weight: 26, size: [12, 31] },
  { kind: 'smelt', name: '빙어', weight: 22, size: [6, 14] },
  { kind: 'trout', name: '송어', weight: 16, size: [25, 58] },
  { kind: 'carp', name: '커다란 잉어', weight: 8, size: [52, 91] },
  { kind: 'crayfish', name: '가재', weight: 8 },
  { kind: 'boot', name: '누가 버린 장화', weight: 9 },
  { kind: 'sock', name: '젖은 양말 한 짝', weight: 5 },
  { kind: 'chest', name: '반짝이는 보물상자', weight: 3 },
  { kind: 'sheep', name: '행운의 붉은 양 인형', weight: 3 },
]
/** 던지고 나서 찌가 물에 닿을 때까지, 끌어올리는 데 걸리는 시간 (초) */
export const CAST_TIME = 1.75
export const REEL_TIME = 1.7

/** 보물상자에서 나오는 것 */
export type Loot = 'pass' | 'duck' | 'ramen' | 'teeth' | 'gold'
export const LOOT: { id: Loot; name: string; say: string; weight: number }[] = [
  { id: 'pass', name: '벌칙 면제권', say: '미니게임에서 지면 한 번 쓸 수 있어요!', weight: 45 },
  { id: 'duck', name: '고무 오리', say: '꽥. 왜 호수 바닥에 있었을까요', weight: 18 },
  { id: 'ramen', name: '컵라면', say: '유통기한은 확인하지 않기로 해요', weight: 15 },
  { id: 'teeth', name: '누군가의 틀니', say: '지금도 찾고 계실 거예요', weight: 14 },
  { id: 'gold', name: '금덩이', say: '오늘 저녁은 네가 쏘는 걸로!', weight: 8 },
]

type State = { /** 열어 본 상자에서 나온 것 */ loot: Loot | null; step: FishStep; /** 입질까지 걸리는 시간 (초) */ wait: number; kind: Kind; cm: number }
export const fishing = createStore<State>()(() => ({ loot: null, step: 'ready', wait: 3, kind: 'crucian', cm: 20 }))
export const useFishing = <T>(pick: (s: State) => T) => useStore(fishing, pick)
