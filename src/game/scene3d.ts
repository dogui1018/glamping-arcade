import { createStore } from 'zustand/vanilla'
import { useStore } from 'zustand'
import type { Lamp } from './together'

/** 가까이 다가간 장면에서 화면(React)이 3D에 알려주는 것들. 3D 모습은 src/three/places.ts */
type State = {
  /** 마시멜로: 익은 정도 0~1, 굽는 중인지, 꺼냈는지 */
  heat: number
  roast: 'ready' | 'roasting' | 'done'
  /** 이번 불의 세기 */
  speed: number
  /** 운세 두루마리에 적힐 글. 없으면 말려 있어요 */
  fortune: { title: string; line: string; item: string } | null
  /** 소원을 적는 중이면 소원 줄을 가까이 봐요 */
  wishing: boolean
  /** 들고 있는 풍등 */
  lamp: Lamp
  /** 지금 손에 풍등이 있는지. 날리면 비고, 새로 들어야 생겨요 */
  holding: boolean
  /** 지금 상자에 봉인하는 사진 */
  sealing: string | null
}
export const scene3d = createStore<State>()(() => ({
  heat: 0,
  roast: 'ready',
  speed: 1,
  fortune: null,
  wishing: false,
  lamp: { color: 0, text: '' },
  holding: true,
  sealing: null,
}))
export const useScene3d = <T>(pick: (s: State) => T) => useStore(scene3d, pick)
/** 사진이 상자로 날아가 뚜껑이 닫힐 때까지 (초) */
export const SEAL_TIME = 2.7
