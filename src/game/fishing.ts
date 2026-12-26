import { createStore } from 'zustand/vanilla'
import { useStore } from 'zustand'

/** 낚시 진행. 규칙은 FishingHud가, 3D 모습은 src/three/fishing.ts가 맡아요 */
export type FishStep = 'ready' | 'cast' | 'wait' | 'bite' | 'reel' | 'got' | 'missed'
export type Kind = 'crucian' | 'smelt' | 'trout' | 'carp' | 'crayfish' | 'boot' | 'sock' | 'chest' | 'sheep'
export const CATCH: { kind: Kind; name: string; icon: string; weight: number; size?: [number, number] }[] = [
  { kind: 'crucian', name: '붕어', icon: '🐟', weight: 26, size: [12, 31] },
  { kind: 'smelt', name: '빙어', icon: '🐟', weight: 22, size: [6, 14] },
  { kind: 'trout', name: '송어', icon: '🐠', weight: 16, size: [25, 58] },
  { kind: 'carp', name: '커다란 잉어', icon: '🎏', weight: 8, size: [52, 91] },
  { kind: 'crayfish', name: '가재', icon: '🦞', weight: 8 },
  { kind: 'boot', name: '누가 버린 장화', icon: '🥾', weight: 9 },
  { kind: 'sock', name: '젖은 양말 한 짝', icon: '🧦', weight: 5 },
  { kind: 'chest', name: '반짝이는 보물상자', icon: '🎁', weight: 3 },
  { kind: 'sheep', name: '행운의 붉은 양 인형', icon: '🐏', weight: 3 },
]
/** 던지고 나서 찌가 물에 닿을 때까지, 끌어올리는 데 걸리는 시간 (초) */
export const CAST_TIME = 1.75
export const REEL_TIME = 1.7

type State = { step: FishStep; /** 입질까지 걸리는 시간 (초) */ wait: number; kind: Kind; cm: number }
export const fishing = createStore<State>()(() => ({ step: 'ready', wait: 3, kind: 'crucian', cm: 20 }))
export const useFishing = <T>(pick: (s: State) => T) => useStore(fishing, pick)
