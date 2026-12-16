'use client'

import { useState } from 'react'
import { css } from 'styled-system/css'
import { frameStyle } from './Frame'

type Props = { options: string[]; onChoose: (index: number) => void; initial?: number }

/** 시트의 '예 / 아니요' 선택 메뉴. 고른 줄에 ▶ 표시가 있어요 (눌러서 고르거나, 위아래 키). */
export function ChoiceMenu({ options, onChoose, initial = 0 }: Props) {
  const [sel, setSel] = useState(initial)
  return (
    <div
      role="menu"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'ArrowDown') setSel((s) => (s + 1) % options.length)
        else if (e.key === 'ArrowUp') setSel((s) => (s - 1 + options.length) % options.length)
        else if (e.key === 'Enter' || e.key === ' ') onChoose(sel)
        else return
        e.preventDefault()
      }}
      className={css({ display: 'flex', flexDirection: 'column', gap: '1', padding: '2', bg: 'rgba(20,18,43,0.85)', borderRadius: '6px', outline: 'none' })}
    >
      {options.map((o, i) => (
        <button
          key={o}
          role="menuitem"
          type="button"
          onPointerEnter={() => setSel(i)}
          onClick={() => onChoose(i)}
          style={frameStyle(i === sel ? 'rowSelected' : 'row', 0.45)}
          className={css({
            minWidth: '150px',
            minHeight: '40px',
            fontFamily: 'title',
            fontSize: '16px',
            color: 'cream',
            textShadow: '0 2px 0 #14122B',
            cursor: 'pointer',
          })}
        >
          {o}
        </button>
      ))}
    </div>
  )
}
