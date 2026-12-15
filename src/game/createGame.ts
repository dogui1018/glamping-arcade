import * as Phaser from 'phaser'
import { CampScene } from './scenes/CampScene'
import { RoadScene } from './scenes/RoadScene'
import { gameStore } from './store'
import { avatarKey, randomAvatar } from '@/avatar/options'
import { avatarSheetImage } from '@/avatar/compose'
import type { AvatarConfig } from '@/avatar/types'

export type Actor = { key: string; nickname: string; image: HTMLImageElement }
export type GameActors = { me: Actor; bots: Actor[] }

async function prepare(nickname: string, avatar: AvatarConfig): Promise<Actor> {
  return { key: avatarKey(avatar), nickname, image: await avatarSheetImage(avatar) }
}

/** GameCanvas에서만 동적 import 해요 (Phaser는 브라우저 전용). 아바타 그림을 먼저 만든 뒤 게임을 켜요. */
export async function createGame(parent: HTMLElement, me: { nickname: string; avatar: AvatarConfig }) {
  const actors: GameActors = {
    me: await prepare(me.nickname, me.avatar),
    // 프로토타입 가짜 친구 (M2에서 실시간 접속자로 바뀌어요)
    bots: await Promise.all([prepare('마시멜로', randomAvatar(7)), prepare('눈사람', randomAvatar(2027))]),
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
