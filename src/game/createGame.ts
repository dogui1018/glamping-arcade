import * as Phaser from 'phaser'
import { CampScene, type PlayerInfo } from './scenes/CampScene'
import { RoadScene } from './scenes/RoadScene'
import { gameStore } from './store'

/** GameCanvas에서만 동적 import 해요 (Phaser는 브라우저 전용). */
export function createGame(parent: HTMLElement, player: PlayerInfo) {
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    backgroundColor: '#14122B',
    render: { pixelArt: true, roundPixels: true },
    scale: { mode: Phaser.Scale.RESIZE, width: parent.clientWidth, height: parent.clientHeight },
    physics: { default: 'arcade', arcade: { debug: false } },
    input: { activePointers: 3 },
    scene: [CampScene, RoadScene],
    banner: false,
  })
  game.registry.set('player', player)
  // ?debug=1: 브라우저 콘솔과 자동 테스트에서 게임 상태를 볼 수 있게 열어둬요
  if (new URLSearchParams(location.search).has('debug')) {
    Object.assign(window, { __game: game, __store: gameStore })
  }
  return game
}
