import { gameStore } from '@/game/store'
import { unlockAudio } from '@/movie/music'

/** 영화 보기 버튼. 누른 순간에 소리를 풀어둬야 휴대폰에서 음악이 나와요. */
export function watchMovie() {
  unlockAudio()
  gameStore.getState().dismissStageClear()
  gameStore.getState().openSpotWindow('movie')
}
