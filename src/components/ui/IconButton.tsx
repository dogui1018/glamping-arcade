import type { ButtonHTMLAttributes } from 'react'
import { css, cx } from 'styled-system/css'

export type IconName = 'back' | 'settings' | 'sound_on' | 'sound_off' | 'bag' | 'backpack' | 'map' | 'camera' | 'sleep' | 'tent' | 'gamepad' | 'zzz'

type Props = ButtonHTMLAttributes<HTMLButtonElement> & { icon: IconName; label: string; size?: number }

/** 시트의 '아이콘 & 시스템 버튼' (테두리 있는 정사각 버튼) */
export function IconButton({ icon, label, size = 44, className, style, ...rest }: Props) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cx(
        css({
          padding: 0,
          border: 0,
          bg: 'transparent',
          cursor: 'pointer',
          flexShrink: 0,
          transitionDuration: 'tap',
          _active: { transform: 'translateY(2px)', filter: 'brightness(0.9)' },
          _focusVisible: { outline: '2px solid token(colors.spark)', outlineOffset: '2px' },
        }),
        className,
      )}
      style={{ width: size, height: size, ...style }}
      {...rest}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/game/ui/icon_${icon}.png`} alt="" draggable={false} className={css({ width: '100%', height: '100%', objectFit: 'contain', imageRendering: 'auto' })} />
    </button>
  )
}
