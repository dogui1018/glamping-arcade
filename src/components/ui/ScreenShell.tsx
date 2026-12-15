import type { ReactNode } from 'react'
import { css } from 'styled-system/css'

/** 화면 공통 틀. screenId는 화면정의서의 ID(H-01 등)예요. */
export function ScreenShell({ screenId, title, children }: { screenId: string; title: string; children: ReactNode }) {
  return (
    <main
      data-screen={screenId}
      className={css({ maxWidth: 'screen', marginInline: 'auto', minHeight: '100dvh', padding: '4', display: 'flex', flexDirection: 'column', gap: '6' })}
    >
      <header className={css({ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' })}>
        <h1 className={css({ textStyle: 'title' })}>{title}</h1>
        <span className={css({ textStyle: 'caption', color: 'fg.muted' })}>{screenId}</span>
      </header>
      {children}
    </main>
  )
}
