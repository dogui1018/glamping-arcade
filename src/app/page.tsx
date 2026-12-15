import Link from 'next/link'
import { css } from 'styled-system/css'
import { pixelButton } from 'styled-system/recipes'
import { PixelButton } from '@/components/ui'

/** H-01 시작 (타이틀) */
export default function Home() {
  return (
    <main
      data-screen="H-01"
      className={css({
        maxWidth: 'screen',
        marginInline: 'auto',
        minHeight: '100dvh',
        padding: '6',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        gap: '8',
        textAlign: 'center',
      })}
    >
      <div>
        <p className={css({ textStyle: 'caption', color: 'accent.spark' })}>NEW YEAR 2027</p>
        <h1 className={css({ textStyle: 'hero', color: 'accent.fire' })}>
          글램핑
          <br />
          오락실
        </h1>
      </div>
      <p className={css({ textStyle: 'title', animation: 'blink 1s steps(2) infinite' })}>PRESS START</p>
      <div className={css({ display: 'flex', flexDirection: 'column', gap: '4', width: '100%' })}>
        <PixelButton block>방 코드로 입장</PixelButton>
        <Link href="/new" className={pixelButton({ variant: 'secondary', block: true })}>
          방 만들기
        </Link>
      </div>
    </main>
  )
}
