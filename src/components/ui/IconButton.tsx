import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { css, cx } from 'styled-system/css'
import { frameStyle } from './Frame'

const speaker = <path d="M4 9.5v5h3.6L13 19V5L7.6 9.5H4z" fill="currentColor" />
const ICONS = {
  back: <path d="M14.5 5 7.5 12l7 7" />,
  sound_on: (
    <>
      {speaker}
      <path d="M16.2 9a4.2 4.2 0 0 1 0 6M18.6 6.6a7.6 7.6 0 0 1 0 10.8" />
    </>
  ),
  sound_off: (
    <>
      {speaker}
      <path d="m16.5 9.5 5 5m0-5-5 5" />
    </>
  ),
} satisfies Record<string, ReactNode>
export type IconName = keyof typeof ICONS

type Props = ButtonHTMLAttributes<HTMLButtonElement> & { icon: IconName; label: string; size?: number }

/** 정사각 아이콘 버튼 */
export function IconButton({ icon, label, size = 44, className, style, ...rest }: Props) {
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
          color: 'white',
          cursor: 'pointer',
          flexShrink: 0,
          transitionDuration: 'tap',
          _active: { transform: 'translateY(2px)', filter: 'brightness(0.9)' },
          _focusVisible: { outline: '2px solid token(colors.spark)', outlineOffset: '2px' },
        }),
        className,
      )}
      style={{ ...frameStyle('purple'), borderRadius: size * 0.3, width: size, height: size, ...style }}
      {...rest}
    >
      <svg viewBox="0 0 24 24" width="62%" height="62%" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        {ICONS[icon]}
      </svg>
    </button>
  )
}
