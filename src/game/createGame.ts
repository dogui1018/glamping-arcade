import * as Phaser from 'phaser'
import { CampScene } from './scenes/CampScene'
import { RoadScene } from './scenes/RoadScene'
import { gameStore } from './store'
import { setCharMeta } from './actor'
import { composeSheet } from '@/characters/compose'
import { PARTY_IDS, defaultLook, isPartyId, lookKey, normalizeLook, partyInfo, type Look, type PartyId } from '@/characters/look'

/** key: 꾸미기 설정으로 만든 텍스처 이름, sheet: 브라우저에서 그린 캐릭터 시트 */
export type Actor = { key: string; nickname: string; sheet: HTMLCanvasElement; effect: string }
export type GameActors = { me: Actor; bots: Actor[] }

async function prepare(look: Look, nickname: string): Promise<Actor> {
  const key = lookKey(look)
  const sheet = await composeSheet(look)
  setCharMeta(key, sheet)
  return { key, nickname, sheet: sheet.canvas, effect: look.effect }
}

/** GameCanvas에서만 동적 import 해요 (Phaser는 브라우저 전용). 캐릭터 그림을 먼저 그린 뒤 게임을 켜요. */
export async function createGame(parent: HTMLElement, me: { nickname: string; character?: string; look?: unknown }) {
  const myId: PartyId = isPartyId(me.character) ? me.character : 'p1'
  // 프로토타입 가짜 친구: 남은 자리 중 두 명 (M2에서 실시간 접속자로 바뀌어요)
  const others = PARTY_IDS.filter((p) => p !== myId).slice(0, 2)
  const actors: GameActors = {
    me: await prepare(normalizeLook(myId, me.look), me.nickname),
    bots: await Promise.all(others.map((id) => prepare(defaultLook(id), partyInfo(id).name))),
  }
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    backgroundColor: '#130E30',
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
