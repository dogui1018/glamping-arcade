/** 화면정의서 '게임 화면' 토큰과 같은 값이에요. */
export const TILE = 16
export const MAP_W = 40
export const MAP_H = 24
/** 캠프 맵 크기 (월드 px). art/ref_camp/world.py 의 WORLD와 같아요 */
export const WORLD_W = 680
export const WORLD_H = 400
/** 화면에 세로로 보이는 월드 크기. 작을수록 캐릭터가 크게 보여요 (폰은 화면이 작아서 더 가까이) */
export const VIEW_H = { phone: 150, desktop: 190 }
export const SPEED = 62 // 월드 px/s
/** 상호작용 범위 (바닥에 그려지는 타원과 똑같아요, 월드 px) */
export const SPOT_RX = 17
export const SPOT_RY = 11
export const NET_RATE_HZ = 10

/** 캐릭터가 맵에서 보이는 키 (월드 px). 카라반 앞면이 약 1.6배 */
export const CHAR_H = 26
