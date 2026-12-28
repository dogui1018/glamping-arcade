import { createStore } from 'zustand/vanilla'
import { useStore } from 'zustand'
import type { SpotId } from './spots'

/**
 * 3D 캠프(three.js)와 React UI가 같이 쓰는 스토어.
 * 3D 쪽은 getState()로, React는 useGameStore로 읽어요.
 */

type Input = 'up' | 'down' | 'left' | 'right' | 'A' | 'B'
const KONAMI: Input[] = ['up', 'up', 'down', 'down', 'left', 'right', 'left', 'right', 'B', 'A']

/** 스팟 말고도 뜨는 창: 관리자, 엔딩 영화, 엔딩 앨범 */
export type WindowId = SpotId | 'admin' | 'album' | 'movie'

type GameState = {
  /** 조이스틱 방향 (-1..1). 세기는 길이로 */
  stick: { x: number; y: number }
  /** 점프할 때마다 1씩 올라가요 (스팟 밖에서 A를 눌러도 점프) */
  actionTick: number
  /** 퀘스트를 모두 끝낸 축하 폭죽. 터질 때마다 1씩 올라가요 */
  boomTick: number
  /** 제야의 종을 칠 때, 손폭죽을 들 때마다 1씩 */
  bellTick: number
  sparkTick: number
  /** 풍등을 날릴 때마다 1씩 */
  lampTick: number
  /** 덕담을 쓰거나 게임을 끝낼 때 1씩. 친구들 진행을 새로 받게 해요 */
  questTick: number
  nearSpot: SpotId | null
  openSpot: WindowId | null
  endingOpen: boolean
  stageClear: boolean
  /** 달리기를 켰는지. 끄면 걸어요 */
  running: boolean
  /** 동작 원판이 펼쳐져 있는지 */
  wheel: boolean
  inputs: Input[]
  setStick: (x: number, y: number) => void
  pressA: () => void
  pressB: () => void
  jump: () => void
  pushDirection: (d: Input) => void
  setNearSpot: (s: SpotId | null) => void
  openSpotWindow: (s: WindowId | null) => void
  /** 엔딩이 열렸어요. celebrate면 새해 화면부터 보여줘요 */
  openEnding: (celebrate: boolean) => void
  dismissStageClear: () => void
}

function withKonami(inputs: Input[], next: Input) {
  const list = [...inputs, next].slice(-KONAMI.length)
  return { inputs: list, hit: list.length === KONAMI.length && list.every((v, i) => v === KONAMI[i]) }
}

export const gameStore = createStore<GameState>()((set, get) => ({
  stick: { x: 0, y: 0 },
  actionTick: 0,
  boomTick: 0,
  bellTick: 0,
  sparkTick: 0,
  lampTick: 0,
  questTick: 0,
  nearSpot: null,
  openSpot: null,
  endingOpen: false,
  stageClear: false,
  running: false,
  wheel: false,
  inputs: [],
  setStick: (x, y) => set({ stick: { x, y } }),
  pressA: () => {
    const { inputs, hit } = withKonami(get().inputs, 'A')
    if (hit) return set({ inputs: [], openSpot: 'admin' })
    const s = get()
    // 창이 닫혀 있고 스팟 근처면 창을 열어요.
    if (!s.openSpot && s.nearSpot) return set({ inputs, openSpot: s.nearSpot })
    set({ inputs })
    get().jump()
  },
  jump: () => {
    const s = get()
    if (!s.openSpot && !s.stageClear) set({ actionTick: s.actionTick + 1 })
  },
  pressB: () => {
    const { inputs } = withKonami(get().inputs, 'B')
    set({ inputs, openSpot: null })
  },
  pushDirection: (d) => set({ inputs: withKonami(get().inputs, d).inputs }),
  setNearSpot: (s) => get().nearSpot !== s && set({ nearSpot: s }),
  openSpotWindow: (s) => set({ openSpot: s }),
  openEnding: (celebrate) => set(celebrate ? { endingOpen: true, stageClear: true, openSpot: null } : { endingOpen: true }),
  dismissStageClear: () => set({ stageClear: false }),
}))

export function useGameStore<T>(selector: (s: GameState) => T) {
  return useStore(gameStore, selector)
}
