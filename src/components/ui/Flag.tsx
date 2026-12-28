import type { ButtonHTMLAttributes } from 'react'
import { css, cx } from 'styled-system/css'
import { Icon, type Glyph } from './icons'

type Props = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'color'> & { icon: Glyph; text: string; label?: string; color: string }

/** 줄에 매단 천 깃발 메뉴 */
export function Flag({ icon, text, label, color, className, ...rest }: Props) {
  return (
    <button
      type="button"
      aria-label={label ?? text}
      title={label ?? text}
      className={cx(
        css({
          position: 'relative',
          width: '52px',
          height: '58px',
          color: '#FFF4DC',
          cursor: 'pointer',
          pointerEvents: 'auto',
          flexShrink: 0,
          transformOrigin: '50% 0',
          transition: 'transform 120ms ease-out',
          filter: 'drop-shadow(0 3px 4px rgba(20,10,4,0.45))',
          _active: { transform: 'rotate(4deg) scale(0.96)' },
          _focusVisible: { outline: '2.5px solid token(colors.spark)' },
        }),
        className,
      )}
      {...rest}
    >
      <svg viewBox="0 0 52 58" width="52" height="58" aria-hidden className={css({ position: 'absolute', inset: 0 })}>
        <path d="M1 0h50v55L26 46 1 55z" fill={color} />
        <path d="M1 0h50v6H1z" fill="#000" opacity="0.18" />
        <path d="M5 9.5v39.5l21-7.6 21 7.6V9.5z" fill="none" stroke="#FFF4DC" strokeOpacity="0.55" strokeWidth="1.3" strokeDasharray="3 2.6" />
      </svg>
      <span className={css({ position: 'absolute', insetInline: 0, top: '11px', display: 'grid', justifyItems: 'center', gap: '1px' })}>
        <Icon name={icon} size={19} />
        <span className={css({ fontFamily: 'title', fontSize: '11px', lineHeight: '13px', textShadow: '0 1px 1px rgba(50,20,6,0.5)' })}>{text}</span>
      </span>
    </button>
  )
}
