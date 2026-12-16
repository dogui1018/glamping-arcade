import type { ReactNode } from 'react'
import { css } from 'styled-system/css'
import { frameStyle } from './Frame'

/** 금색 테두리 창 (시트의 대화창 판) */
export function PixelWindow({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <section style={frameStyle('dialog')} className={css({ color: 'cream' })}>
      {title && <header className={css({ fontFamily: 'title', fontSize: '15px', color: 'spark', paddingInline: '3', paddingTop: '2' })}>{title}</header>}
      <div className={css({ padding: '3' })}>{children}</div>
    </section>
  )
}
