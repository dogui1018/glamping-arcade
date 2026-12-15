import type { ButtonHTMLAttributes } from 'react'
import { pixelButton, type PixelButtonVariantProps } from 'styled-system/recipes'
import { cx } from 'styled-system/css'

type Props = ButtonHTMLAttributes<HTMLButtonElement> & PixelButtonVariantProps

export function PixelButton({ variant, block, className, ...rest }: Props) {
  return <button className={cx(pixelButton({ variant, block }), className)} {...rest} />
}
