'use client'

import { useEffect, useRef, useState } from 'react'
import { css } from 'styled-system/css'
import { frameStyle } from '@/components/ui'
import { sfx } from '@/game/sound'

type Props = {
  title: string
  note: string
  /** 새로 정할 때는 두 번 눌러서 확인해요 */
  twice?: boolean
  /** 4자리를 다 누르면 불러요. 글을 돌려주면 틀린 까닭으로 보여주고 처음부터 다시 받아요 */
  onDone: (pin: string) => Promise<string | null> | string | null
  cancel: string
  onCancel: () => void
}
const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫']

/** 숫자 4자리 숫자판. 가로 화면을 가리는 휴대폰 키보드를 띄우지 않아요 */
export function PinPad({ title, note, twice, onDone, cancel, onCancel }: Props) {
  const [pin, setPin] = useState('')
  const [first, setFirst] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const press = async (k: string) => {
    if (busy || !k) return
    sfx.tick()
    if (k === '⌫') return setPin((p) => p.slice(0, -1))
    const next = (pin + k).slice(0, 4)
    setPin(next)
    setError('')
    if (next.length < 4) return
    setBusy(true)
    await new Promise((r) => setTimeout(r, 160)) // 마지막 점이 채워지는 게 보이게
    if (twice && !first) setFirst(next)
    else if (twice && first !== next) {
      setFirst('')
      setError('두 번이 서로 달라요. 처음부터 다시 정해 주세요')
    } else {
      const why = await onDone(next)
      if (why) {
        setFirst('')
        setError(why)
      }
    }
    setPin('')
    setBusy(false)
  }
  const latest = useRef(press)
  useEffect(() => {
    latest.current = press
  })
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (/^\d$/.test(e.key)) void latest.current(e.key)
      else if (e.key === 'Backspace') void latest.current('⌫')
      else return
      e.preventDefault()
      e.stopPropagation()
    }
    window.addEventListener('keydown', key, true)
    return () => window.removeEventListener('keydown', key, true)
  }, [])
  return (
    <div className={css({ position: 'fixed', inset: 0, zIndex: 80, display: 'grid', placeItems: 'center', bg: 'rgba(10,8,30,0.78)', padding: '10px' })}>
      <section
        role="dialog"
        aria-modal="true"
        aria-label={title}
        style={frameStyle('dialog')}
        className={css({
          width: 'min(600px, 94vw)',
          maxHeight: '96dvh',
          color: 'cream',
          padding: '16px 18px',
          display: 'grid',
          gridTemplateColumns: '1.1fr 1fr',
          gap: '18px',
          '@media (orientation: portrait)': { gridTemplateColumns: '1fr' },
        })}
      >
        <div className={css({ display: 'flex', flexDirection: 'column', gap: '10px', minWidth: 0 })}>
          <h2 className={css({ fontFamily: 'title', fontSize: '20px', color: 'spark', fontWeight: 400, wordBreak: 'keep-all' })}>{title}</h2>
          <p className={css({ fontSize: '14px', lineHeight: 1.55, wordBreak: 'keep-all' })}>{twice && first ? '확인을 위해 같은 번호를 한 번 더 눌러 주세요' : note}</p>
          <div role="status" aria-label={`${pin.length}자리 입력됨`} className={css({ display: 'flex', gap: '14px', marginBlock: '6px' })}>
            {[0, 1, 2, 3].map((i) => (
              <span
                key={i}
                className={css({ width: '20px', height: '20px', borderRadius: '50%', border: '2px solid #FFB86B' })}
                style={{ background: i < pin.length ? '#FFB86B' : 'transparent' }}
              />
            ))}
          </div>
          <p role="alert" className={css({ fontSize: '13px', color: '#FFB8B0', minHeight: '20px', wordBreak: 'keep-all' })}>
            {error}
          </p>
          <button
            type="button"
            onClick={onCancel}
            className={css({
              marginTop: 'auto',
              alignSelf: 'flex-start',
              minHeight: '40px',
              paddingInline: '4px',
              fontSize: '14px',
              color: 'fg.muted',
              textDecoration: 'underline',
              textUnderlineOffset: '4px',
              cursor: 'pointer',
            })}
          >
            {cancel}
          </button>
        </div>
        <div className={css({ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' })}>
          {KEYS.map((k, i) =>
            k ? (
              <button
                key={k}
                type="button"
                aria-label={k === '⌫' ? '지우기' : k}
                disabled={busy}
                onClick={() => void press(k)}
                className={css({
                  height: 'clamp(46px, 15dvh, 60px)',
                  borderRadius: '14px',
                  fontFamily: 'title',
                  fontSize: '22px',
                  cursor: 'pointer',
                  touchAction: 'manipulation',
                  bg: 'rgba(143,116,216,0.45)',
                  border: '1px solid rgba(185,162,242,0.7)',
                  _active: { transform: 'scale(0.95)', bg: 'rgba(143,116,216,0.8)' },
                })}
              >
                {k}
              </button>
            ) : (
              <span key={i} />
            ),
          )}
        </div>
      </section>
    </div>
  )
}

/** 내 번호 정하기: 입장할 때와 캠핑장에서 같이 써요 */
export function NewPin({ change, onDone, onLater }: { change?: boolean; onDone: (pin: string) => void; onLater: () => void }) {
  return (
    <PinPad
      title={change ? '내 번호 바꾸기' : '내 번호 4자리 정하기'}
      note="다른 휴대폰이나 브라우저에서도 이 번호로 이어서 할 수 있어요. 카드 비밀번호처럼 중요한 번호는 쓰지 마세요."
      twice
      onDone={(pin) => {
        onDone(pin)
        return null
      }}
      cancel={change ? '그만두기' : '나중에 정할래요'}
      onCancel={onLater}
    />
  )
}
