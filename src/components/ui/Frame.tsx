import type { CSSProperties } from 'react'

/** 화면 위에 뜨는 판과 버튼 모양. 그림 없이 CSS로만 그려서 어떤 크기에서도 깨끗해요. */
const FRAMES = {
  dialog: {
    background: 'linear-gradient(180deg, rgba(52,44,98,0.97), rgba(33,27,70,0.97))',
    border: '2px solid #FFC98A',
    borderRadius: 20,
    boxShadow: '0 12px 32px rgba(8,5,30,0.5), inset 0 1px 0 rgba(255,255,255,0.14)',
  },
  bubble: { background: 'rgba(30,25,64,0.86)', border: '1.5px solid rgba(255,255,255,0.26)', borderRadius: 999, boxShadow: '0 3px 10px rgba(8,5,30,0.35)' },
  purple: {
    background: 'linear-gradient(180deg, #8F74D8, #6B51B0)',
    border: '2px solid #B9A2F2',
    borderRadius: 16,
    boxShadow: '0 4px 0 #44327A, inset 0 2px 0 rgba(255,255,255,0.28)',
  },
  gold: {
    background: 'linear-gradient(180deg, #FFCB7D, #F39A45)',
    border: '2px solid #FFE3B0',
    borderRadius: 16,
    boxShadow: '0 4px 0 #A85E1E, inset 0 2px 0 rgba(255,255,255,0.45)',
  },
} as const satisfies Record<string, CSSProperties>

export function frameStyle(kind: keyof typeof FRAMES): CSSProperties {
  return FRAMES[kind]
}
