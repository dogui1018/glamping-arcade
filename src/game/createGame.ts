import * as Phaser from 'phaser'
import { CampScene } from './scenes/CampScene'
import { RoadScene } from './scenes/RoadScene'
import { gameStore } from './store'
import { CHAR_IDS } from './actor'

/** key: 캐릭터 그림 id (public/game/dm/char_<id>.png) */
export type Actor = { key: string; nickname: string }
export type GameActors = { me: Actor; bots: Actor[] }

/** GameCanvas에서만 동적 import 해요 (Phaser는 브라우저 전용). */
export async function createGame(parent: HTMLElement, me: { nickname: string; character?: string }) {
  const pick = (i: number) => CHAR_IDS[i % CHAR_IDS.length]
  const actors: GameActors = {
    me: { key: me.character && CHAR_IDS.includes(me.character as never) ? me.character : pick(0), nickname: me.nickname },
    // 프로토타입 가짜 친구 (M2에서 실시간 접속자로 바뀌어요). 친구 그림이 오면 각자 다른 캐릭터가 돼요.
    bots: [
      { key: pick(1), nickname: '마시멜로' },
      { key: pick(2), nickname: '눈사람' },
    ],
  }
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    backgroundColor: '#14122B',
    render: { pixelArt: false, antialias: true, roundPixels: true },
    scale: { mode: Phaser.Scale.RESIZE, width: parent.clientWidth, height: parent.clientHeight },
    physics: { default: 'arcade', arcade: { debug: false } },
    input: { activePointers: 3 },
    scene: [CampScene, RoadScene],
    banner: false,
    callbacks: { preBoot: (g) => g.registry.set('actors', actors) },
  })
  // ?debug=1: 브라우저 콘솔과 자동 테스트에서 게임 상태를 볼 수 있게 열어둬요
  if (new URLSearchParams(location.search).has('debug')) {
    Object.assign(window, { __game: game, __store: gameStore })
  }
  return game
}
