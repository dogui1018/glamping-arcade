import type { ButtonHTMLAttributes, CSSProperties } from 'react'
import { css, cx } from 'styled-system/css'
import { frameStyle } from './Frame'
import { Icon, type Glyph } from './icons'

type Props = ButtonHTMLAttributes<HTMLButtonElement> & { icon: Glyph; label: string; size?: number; hot?: boolean }

/** 나무를 동그랗게 깎은 단추. hot이면 불씨 색이에요 */
export function Coin({ icon, label, size = 40, hot, className, style, ...rest }: Props) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cx(
        css({
          display: 'grid',
          placeItems: 'center',
          padding: 0,
          color: '#FFF4DC',
          cursor: 'pointer',
          flexShrink: 0,
          pointerEvents: 'auto',
          touchAction: 'none',
          userSelect: 'none',
          transitionDuration: 'tap',
          _active: { transform: 'translateY(3px)', filter: 'brightness(0.9)' },
          _focusVisible: { outline: '2.5px solid token(colors.spark) !important', outlineOffset: '2px !important' },
        }),
        className,
      )}
      style={{ ...frameStyle(hot ? 'ember' : 'wood'), outlineOffset: size > 60 ? -9 : -5, borderRadius: '50%', width: size, height: size, ...style }}
      {...rest}
    >
      <Icon name={icon} size={size * (icon === 'hand' ? 0.66 : 0.56)} />
    </button>
  )
}

/** 오른쪽 아래 큰 손 버튼을 가운데로 두고, 거기서 (dx, dy)만큼 떨어진 자리 */
export const aroundHand = (dx: number, dy: number, size: number): CSSProperties => ({
  position: 'absolute',
  right: `calc(${62 - dx - size / 2}px + env(safe-area-inset-right))`,
  bottom: `calc(${66 - dy - size / 2}px + env(safe-area-inset-bottom))`,
})
