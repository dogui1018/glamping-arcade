'use client'

import { useEffect, useState } from 'react'
import { css } from 'styled-system/css'
import { frameStyle } from './Frame'

const TYPING_MS = 40

/** RPG 대화창. 글자가 하나씩 나오고, 탭하면 끝까지 보여준 뒤 다음으로 넘어가요. */
type Props = { speaker?: string; text: string; onNext?: () => void }

export function DialogBox(props: Props) {
  // 글이 바뀌면 key로 새로 그려서 타자 연출을 처음부터 다시 시작해요.
  return <TypingDialog key={props.text} {...props} />
}

function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function TypingDialog({ speaker, text, onNext }: Props) {
  const [count, setCount] = useState(() => (prefersReducedMotion() ? text.length : 0))
  const done = count >= text.length

  useEffect(() => {
    if (prefersReducedMotion()) return
    const id = window.setInterval(() => {
      setCount((c) => {
        if (c >= text.length) window.clearInterval(id)
        return Math.min(c + 1, text.length)
      })
    }, TYPING_MS)
    return () => window.clearInterval(id)
  }, [text])

  return (
    <button
      type="button"
      onClick={() => (done ? onNext?.() : setCount(text.length))}
      style={frameStyle('dialog')}
      className={css({
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        width: '100%',
        minHeight: '64px',
        textAlign: 'center',
        color: 'cream',
        paddingInline: '3',
        paddingBlock: '2',
        position: 'relative',
        cursor: 'pointer',
      })}
    >
      {speaker && <span className={css({ textStyle: 'caption', color: 'spark' })}>{speaker}</span>}
      <p className={css({ fontFamily: 'title', lineHeight: '1.35', whiteSpace: 'pre-line' })} style={{ fontSize: 'clamp(15px, 2.6dvh, 20px)' }}>
        {text.slice(0, count)}
      </p>
      {done && onNext && (
        <span aria-hidden className={css({ position: 'absolute', right: '4', bottom: '2', color: 'spark', animation: 'blink 1s steps(2) infinite' })}>
          ▼
        </span>
      )}
    </button>
  )
}
