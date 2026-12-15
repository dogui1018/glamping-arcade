'use client'

import { useEffect, useState } from 'react'
import { css } from 'styled-system/css'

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
      className={css({
        display: 'block',
        width: '100%',
        textAlign: 'left',
        bg: 'bg.panel',
        color: 'fg.default',
        borderWidth: 'thick',
        borderStyle: 'solid',
        borderColor: 'fg.default',
        padding: '4',
        minHeight: '96px',
        position: 'relative',
        cursor: 'pointer',
      })}
    >
      {speaker && <span className={css({ textStyle: 'caption', color: 'accent.spark' })}>{speaker}</span>}
      <p className={css({ textStyle: 'body' })}>{text.slice(0, count)}</p>
      {done && (
        <span
          aria-hidden
          className={css({ position: 'absolute', right: '3', bottom: '2', animation: 'blink 1s steps(2) infinite' })}
        >
          ▼
        </span>
      )}
    </button>
  )
}
