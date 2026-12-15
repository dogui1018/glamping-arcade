import { Suspense } from 'react'
import { css } from 'styled-system/css'

/** 방 안의 화면들은 방 코드(params)에 따라 달라져서 Suspense로 감싸요. */
export default function RoomLayout({ children }: LayoutProps<'/r/[code]'>) {
  return (
    <Suspense
      fallback={
        <p className={css({ textStyle: 'title', textAlign: 'center', paddingTop: '12', animation: 'blink 1s steps(2) infinite' })}>
          LOADING...
        </p>
      }
    >
      {children}
    </Suspense>
  )
}
