import type { CSSProperties } from 'react'

/**
 * 캠핑 도구처럼 보이는 판과 버튼: 짙은 나무판, 나무 단추, 불씨 색 단추, 천 이름표.
 * 그림 없이 CSS로만 그려서 어떤 크기에서도 깨끗해요. 안쪽 점선은 바느질 자국이에요.
 */
const stitch = (color: string, gap = 5) => ({ outline: `1.5px dashed ${color}`, outlineOffset: -gap })
const FRAMES = {
  /** 큰 창 */
  dialog: {
    background: 'linear-gradient(180deg, rgba(74,47,30,0.97), rgba(44,27,17,0.98))',
    border: '2.5px solid #C9954F',
    borderRadius: 14,
    boxShadow: '0 12px 30px rgba(20,10,4,0.55), inset 0 0 0 1px rgba(20,10,4,0.55)',
    ...stitch('rgba(241,211,160,0.28)', 7),
  },
  /** 안내 한 줄, 작은 정보 */
  bubble: {
    background: 'linear-gradient(180deg, rgba(74,46,28,0.94), rgba(52,32,19,0.94))',
    border: '1.5px solid rgba(217,167,95,0.75)',
    borderRadius: 9,
    boxShadow: '0 3px 8px rgba(20,10,4,0.42)',
  },
  /** 보통 단추 */
  wood: {
    background: 'linear-gradient(180deg, #A06A3E, #7A4B2A)',
    border: '2px solid #D9A75F',
    borderRadius: 12,
    boxShadow: '0 4px 0 #3B2416, 0 6px 10px rgba(20,10,4,0.35), inset 0 1px 0 rgba(255,236,200,0.35)',
    ...stitch('rgba(241,211,160,0.4)'),
  },
  /** 지금 할 일 */
  ember: {
    background: 'linear-gradient(180deg, #F79A4C, #D8562A)',
    border: '2px solid #FFD9A0',
    borderRadius: 12,
    boxShadow: '0 4px 0 #7C2F16, 0 6px 10px rgba(20,10,4,0.35), inset 0 1px 0 rgba(255,244,220,0.5)',
    ...stitch('rgba(255,240,207,0.55)'),
  },
  /** 천 이름표 */
  cloth: {
    background: 'linear-gradient(180deg, #FBF0D8, #ECD9B2)',
    border: '1.5px solid #C49A63',
    borderRadius: 5,
    boxShadow: '0 3px 8px rgba(20,10,4,0.4)',
    ...stitch('rgba(150,105,60,0.75)', 4.5),
  },
} as const satisfies Record<string, CSSProperties>

export function frameStyle(kind: keyof typeof FRAMES): CSSProperties {
  return FRAMES[kind]
}
