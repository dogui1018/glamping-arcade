'use client'

import { useEffect, useState } from 'react'
import { css } from 'styled-system/css'
import { frameStyle } from './Frame'

const TYPING_MS = 40

/** RPG 대화창. 글자가 하나씩 나오고, 탭하면 끝까지 보여준 뒤 다음으로 넘어가요. */
type Props = { speaker?: string; text: string; onNext?: () => void; /** 부모 칸을 꽉 채워요 (화면 목업 위) */ fill?: boolean }

export function DialogBox(props: Props) {
  // 글이 바뀌면 key로 새로 그려서 타자 연출을 처음부터 다시 시작해요.
  return <TypingDialog key={props.text} {...props} />
}

function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function TypingDialog({ speaker, text, onNext, fill }: Props) {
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
      style={frameStyle('dialog', fill ? 0.4 : 0.5)}
      className={css({
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        width: '100%',
        height: fill ? '100%' : 'auto',
        minHeight: fill ? 0 : '80px',
        textAlign: 'center',
        color: 'cream',
        paddingInline: '3',
        paddingBlock: '1',
        position: 'relative',
        cursor: 'pointer',
      })}
    >
      {speaker && <span className={css({ textStyle: 'caption', color: 'spark' })}>{speaker}</span>}
      <p className={css({ fontFamily: 'title', lineHeight: '1.35', whiteSpace: 'pre-line' })} style={{ fontSize: fill ? 'min(17px, 23cqh, 3.6cqw)' : '16px' }}>
        {text.slice(0, count)}
      </p>
      {done && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src="/game/ui/arrow_gold.png"
          alt=""
          aria-hidden
          className={css({ position: 'absolute', right: '1', bottom: '0', width: '12px', animation: 'blink 1s steps(2) infinite' })}
        />
      )}
    </button>
  )
}
