/** 아바타 설정. 친구들끼리는 이 JSON만 주고받고, 그림은 각자 기기에서 그려요. */
export type Skin = 'porcelain' | 'light' | 'medium' | 'tan' | 'deep'
export type HairStyle = 'short' | 'part' | 'twoblock' | 'bob' | 'long' | 'ponytail' | 'bun' | 'curly'
export type Eyes = 'round' | 'sharp' | 'sleepy' | 'smile'
export type Brows = 'soft' | 'straight' | 'raised'
export type Mouth = 'smile' | 'laugh' | 'grin' | 'cat' | 'o'
export type Hat = 'none' | 'beanie' | 'cap' | 'bearHood' | 'bunnyHood'
export type Accessory = 'none' | 'glasses' | 'sunglasses' | 'earmuffs'
export type Top = 'puffer' | 'hoodie' | 'knit' | 'coat'

export type AvatarConfig = {
  skin: Skin
  hairStyle: HairStyle
  hairColor: string
  eyes: Eyes
  eyeColor: string
  brows: Brows
  mouth: Mouth
  hat: Hat
  hatColor: string
  accessory: Accessory
  accessoryColor: string
  top: Top
  topColor: string
  pantsColor: string
  shoesColor: string
  /** 빈 문자열이면 목도리 없음 */
  scarfColor: string
}

export type Facing = 'down' | 'left' | 'right' | 'up'
