import type { CSSProperties, HTMLAttributes, ReactNode } from 'react'

/**
 * UI 디자인 시트에서 오린 판을 9-slice(border-image)로 늘려 써요.
 * slice: 원본 그림에서 모서리로 남길 px [위, 오른쪽, 아래, 왼쪽]
 */
export const FRAMES = {
  dialog: { img: 'dialog_gold', slice: [24, 24, 24, 24] },
  bubble: { img: 'bubble', slice: [16, 16, 16, 16] },
  purple: { img: 'btn_purple', slice: [18, 18, 18, 18] },
  gold: { img: 'btn_gold', slice: [20, 20, 20, 20] },
  rowSelected: { img: 'row_selected', slice: [14, 12, 14, 40] },
  row: { img: 'row_normal', slice: [14, 14, 14, 14] },
} as const

export type FrameKind = keyof typeof FRAMES

export function frameStyle(kind: FrameKind, scale = 0.5): CSSProperties {
  const { img, slice } = FRAMES[kind]
  const w = slice.map((s) => `${Math.round(s * scale)}px`).join(' ')
  return {
    borderStyle: 'solid',
    borderWidth: w,
    borderImage: `url(/game/ui/${img}.png) ${slice.join(' ')} fill / ${w} stretch`,
    background: 'transparent',
  }
}

type Props = HTMLAttributes<HTMLDivElement> & { kind: FrameKind; scale?: number; children?: ReactNode }

export function Frame({ kind, scale, style, ...rest }: Props) {
  return <div style={{ ...frameStyle(kind, scale), ...style }} {...rest} />
}
