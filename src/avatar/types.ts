/**
 * 아바타 설정 (치비 파츠 번호). 친구들끼리는 이 JSON만 주고받고, 그림은 각자 기기에서 합쳐요.
 * 파츠 번호는 src/avatar/chibiManifest.ts 목록 안에서 골라요.
 */
export type AvatarConfig = {
  skin: number
  /** 뒷머리 + 앞쪽 머리 (같은 번호) */
  hair: number
  bangs: number
  /** 0이면 없음 (땋은 머리, 포니테일 등) */
  bonus: number
  /** 머리색 접미사: '' b c d e f g h */
  hairColor: string
  pupil: number
  lash: number
  brow: number
  mouth: number
  /** 원피스를 고르면 상의·하의 대신 그려요. 0이면 상의+하의 */
  dress: number
  top: number
  bottom: number
  shoes: number
}

export type Facing = 'down' | 'left' | 'right' | 'up'
