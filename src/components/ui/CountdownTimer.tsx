'use client'

import { useEffect, useRef, useState } from 'react'
import { css } from 'styled-system/css'

type Props = {
  /** 목표 시각 (ISO 문자열) */
  target: string
  /**
   * 서버 시간 - 기기 시간 (ms). 폰마다 시계가 달라서 서버 기준으로 맞춰요.
   * 서버 응답의 now와 Date.now()의 차이로 구해서 넘겨주세요.
   */
  serverOffsetMs?: number
  /** 0이 된 순간 한 번 호출 (여기서 서버에 엔딩이 열렸는지 다시 물어봐요) */
  onZero?: () => void
  label?: string
}

const pad = (n: number) => String(n).padStart(2, '0')

function remainingMs(target: string, offset: number) {
  return Math.max(0, Date.parse(target) - (Date.now() + offset))
}

export function CountdownTimer({ target, serverOffsetMs = 0, onZero, label = 'ENDING IN' }: Props) {
  // 서버 렌더와 첫 렌더를 맞추려고 처음엔 null, 마운트 후 계산해요.
  const [left, setLeft] = useState<number | null>(null)
  const fired = useRef(false)

  useEffect(() => {
    const tick = () => {
      const ms = remainingMs(target, serverOffsetMs)
      setLeft(ms)
      if (ms === 0 && !fired.current) {
        fired.current = true
        onZero?.()
      }
    }
    tick()
    const id = window.setInterval(tick, 1000)
    return () => window.clearInterval(id)
  }, [target, serverOffsetMs, onZero])

  const s = left === null ? null : Math.floor(left / 1000)
  // 하루 이상 남으면 D-n을 따로 보여줘서 숫자가 화면 밖으로 넘치지 않게 해요.
  const days = s === null ? 0 : Math.floor(s / 86400)
  const text = s === null ? '--:--:--' : `${pad(Math.floor((s % 86400) / 3600))}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`
  const urgent = s !== null && s <= 60

  return (
    <div className={css({ textAlign: 'center' })} role="timer" aria-live="off">
      <p className={css({ textStyle: 'caption', color: 'fg.muted' })}>{label}</p>
      {days > 0 && <p className={css({ textStyle: 'title', color: 'accent.spark' })}>D-{days}</p>}
      <p
        className={css({ textStyle: 'hero', fontVariantNumeric: 'tabular-nums' })}
        style={{
          color: urgent ? 'var(--colors-accent-fire)' : undefined,
          animation: urgent && s !== 0 ? 'blink 1s steps(2) infinite' : undefined,
        }}
      >
        {text}
      </p>
    </div>
  )
}
