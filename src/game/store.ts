import { createStore } from 'zustand/vanilla'
import { useStore } from 'zustand'
import type { SpotId } from './spots'

/**
 * Phaser 씬과 React UI가 같이 쓰는 스토어.
 * Phaser는 getState()/subscribe로, React는 useGameStore로 읽어요.
 */
export type Dialog = { speaker: string; text: string } | null
export type SceneName = 'camp' | 'road'

type Input = 'up' | 'down' | 'left' | 'right' | 'A' | 'B'
const KONAMI: Input[] = ['up', 'up', 'down', 'down', 'left', 'right', 'left', 'right', 'B', 'A']

type GameState = {
  /** 조이스틱 방향 (-1..1). 세기는 길이로 */
  stick: { x: number; y: number }
  /** A를 누를 때마다 1씩 올라가요. 씬은 값이 바뀐 걸 보고 반응해요 */
  actionTick: number
  nearSpot: SpotId | null
  openSpot: SpotId | 'admin' | null
  scene: SceneName
  endingOpen: boolean
  stageClear: boolean
  dialog: Dialog
  inputs: Input[]
  setStick: (x: number, y: number) => void
  pressA: () => void
  pressB: () => void
  pushDirection: (d: Input) => void
  setNearSpot: (s: SpotId | null) => void
  openSpotWindow: (s: SpotId | 'admin' | null) => void
  setScene: (s: SceneName) => void
  openEnding: () => void
  dismissStageClear: () => void
  setDialog: (d: Dialog) => void
}

function withKonami(inputs: Input[], next: Input) {
  const list = [...inputs, next].slice(-KONAMI.length)
  return { inputs: list, hit: list.length === KONAMI.length && list.every((v, i) => v === KONAMI[i]) }
}

export const gameStore = createStore<GameState>()((set, get) => ({
  stick: { x: 0, y: 0 },
  actionTick: 0,
  nearSpot: null,
  openSpot: null,
  scene: 'camp',
  endingOpen: false,
  stageClear: false,
  dialog: null,
  inputs: [],
  setStick: (x, y) => set({ stick: { x, y } }),
  pressA: () => {
    const { inputs, hit } = withKonami(get().inputs, 'A')
    if (hit) return set({ inputs: [], openSpot: 'admin' })
    const s = get()
    // 창이 닫혀 있고 스팟 근처면 창을 열어요. 길 위 대화창은 씬이 처리해요.
    if (!s.openSpot && s.nearSpot) return set({ inputs, openSpot: s.nearSpot })
    set({ inputs, actionTick: s.actionTick + 1 })
  },
  pressB: () => {
    const { inputs } = withKonami(get().inputs, 'B')
    set({ inputs, openSpot: null, dialog: null })
  },
  pushDirection: (d) => set({ inputs: withKonami(get().inputs, d).inputs }),
  setNearSpot: (s) => get().nearSpot !== s && set({ nearSpot: s }),
  openSpotWindow: (s) => set({ openSpot: s }),
  setScene: (scene) => set({ scene, nearSpot: null, dialog: null }),
  openEnding: () => set({ endingOpen: true, stageClear: true, openSpot: null }),
  dismissStageClear: () => set({ stageClear: false }),
  setDialog: (dialog) => {
    const cur = get().dialog
    if (cur?.text !== dialog?.text) set({ dialog })
  },
}))

export function useGameStore<T>(selector: (s: GameState) => T) {
  return useStore(gameStore, selector)
}
