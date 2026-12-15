import type { ReactNode } from 'react'
import { css } from 'styled-system/css'

export function PixelWindow({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <section
      className={css({
        bg: 'bg.panel',
        borderWidth: 'thick',
        borderStyle: 'solid',
        borderColor: 'fg.default',
        boxShadow: 'pixel',
      })}
    >
      {title && (
        <header
          className={css({
            textStyle: 'caption',
            bg: 'fg.default',
            color: 'bg.night',
            paddingInline: '2',
            paddingBlock: '1',
          })}
        >
          {title}
        </header>
      )}
      <div className={css({ padding: '4' })}>{children}</div>
    </section>
  )
}
