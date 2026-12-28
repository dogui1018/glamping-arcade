'use client'

import { useRef, useState } from 'react'
import { css, cx } from 'styled-system/css'
import { PixelButton, PixelInput, frameStyle } from '@/components/ui'
import { sfx } from '@/game/sound'
import { changePenalties } from '@/party/engine'
import { PASS, PENALTY_LEN, PENALTY_MAX, usePenalties } from '@/party/penalties'

/** 벌칙 룰렛에 들어갈 벌칙을 직접 적어요. 누가 고치든 모두의 룰렛이 바뀌어요 */
export function PenaltyPanel({ onClose }: { onClose: () => void }) {
  const list = usePenalties((s) => s.list)
  const [text, setText] = useState('')
  const box = useRef<HTMLFormElement>(null)
  const own = list.filter((x) => x !== PASS)
  const full = own.length >= PENALTY_MAX
  const word = text.trim()
  const twice = own.includes(word)
  return (
    <section
      role="dialog"
      aria-label="벌칙 정하기"
      style={frameStyle('dialog')}
      className={cx(
        'typing-top',
        css({
          position: 'absolute',
          zIndex: 4,
          left: 0,
          right: 0,
          marginInline: 'auto',
          top: '8px',
          bottom: 'calc(8px + env(safe-area-inset-bottom))',
          marginBlock: 'auto',
          height: 'fit-content',
          maxHeight: 'min(440px, calc(100% - 16px))',
          width: 'min(600px, 80vw)',
          padding: '14px 18px 18px',
          color: 'cream',
          pointerEvents: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: '10px',
        }),
      )}
    >
      <h2 className={css({ fontFamily: 'title', fontSize: '18px', lineHeight: '24px', color: 'spark', fontWeight: 400 })}>벌칙 정하기</h2>
      <form
        ref={box}
        onSubmit={(e) => {
          e.preventDefault()
          if (!word || full || twice) return
          changePenalties({ add: word })
          sfx.pop()
          setText('')
          box.current?.querySelector('input')?.focus()
        }}
        className={css({ display: 'flex', alignItems: 'flex-end', gap: '10px' })}
      >
        <div className={css({ flex: 1, minWidth: 0 })}>
          <PixelInput
            label={full ? `벌칙은 ${PENALTY_MAX}개까지 넣을 수 있어요` : twice ? '이미 있는 벌칙이에요' : '새 벌칙 적기'}
            placeholder="예: 애교 3종 세트"
            maxLength={PENALTY_LEN}
            enterKeyHint="done"
            disabled={full}
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
        </div>
        <PixelButton type="submit" disabled={!word || full || twice} className={css({ fontSize: '16px', height: '44px', marginBottom: '1px' })}>
          추가
        </PixelButton>
      </form>
      <ul
        aria-label="룰렛에 들어간 벌칙"
        className={css({
          flex: 1,
          minHeight: 0,
          overflowY: 'auto',
          touchAction: 'pan-y',
          display: 'flex',
          flexWrap: 'wrap',
          alignContent: 'flex-start',
          gap: '7px',
          listStyle: 'none',
        })}
      >
        {own.map((x) => (
          <li
            key={x}
            className={css({
              display: 'flex',
              alignItems: 'center',
              height: '36px',
              borderRadius: '8px',
              paddingLeft: '12px',
              bg: '#FBF0D8',
              color: '#46281A',
              fontSize: '14px',
              fontWeight: 700,
            })}
          >
            {x}
            {own.length > 1 ? (
              <button
                type="button"
                aria-label={`${x} 빼기`}
                onClick={() => changePenalties({ cut: x })}
                className={css({ width: '36px', height: '36px', cursor: 'pointer', color: '#A5503C', fontSize: '14px' })}
              >
                ✕
              </button>
            ) : (
              <span className={css({ width: '12px' })} />
            )}
          </li>
        ))}
        <li
          className={css({
            display: 'flex',
            alignItems: 'center',
            height: '36px',
            borderRadius: '8px',
            paddingInline: '12px',
            border: '1.5px dashed rgba(241,211,160,0.6)',
            fontSize: '14px',
          })}
        >
          {PASS}
        </li>
      </ul>
      <div className={cx('typing-hide', css({ display: 'flex', gap: '10px', justifyContent: 'flex-end' }))}>
        <PixelButton variant="secondary" className={css({ fontSize: '15px' })} onClick={() => changePenalties({ reset: true })}>
          처음 목록으로
        </PixelButton>
        <PixelButton className={css({ fontSize: '15px' })} onClick={onClose}>
          다 됐어요
        </PixelButton>
      </div>
    </section>
  )
}
