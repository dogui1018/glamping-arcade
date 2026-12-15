/** 화면정의서 '게임 화면' 토큰과 같은 값이에요. */
export const TILE = 16
export const MAP_W = 40
export const MAP_H = 24
export const SPEED = 64 // px/s, 초당 4칸
export const INTERACT_RADIUS = TILE * 1.5
export const NET_RATE_HZ = 10

export const CHARACTERS = ['캠퍼', '숲지기', '밤하늘', '마시멜로', '불꽃', '별똥별', '눈사람', '장작'] as const
export const FRAMES_PER_CHAR = 12 // 아래/왼/오른/위 x 서기, 걸음A, 걸음B
