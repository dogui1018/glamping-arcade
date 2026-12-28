'use client'

import { useEffect, useRef, type ReactNode } from 'react'
import { css } from 'styled-system/css'
import { IconButton, frameStyle } from '@/components/ui'
import { gameStore } from '@/game/store'

/** 엄지로 누르는 큰 버튼 */
export const BIG = css({ minWidth: '116px', minHeight: '54px', fontSize: '17px' })

type Props = {
  /** 위쪽 안내 한 줄 */
  status: string
  /** 안내를 노랗게 */
  hot?: boolean
  /** 컴퓨터에서 F, Space, Enter를 눌렀을 때 */
  onPress?: () => void
  onBack?: () => void
  /** 오른쪽 아래 버튼들 */
  children?: ReactNode
  /** 가운데나 옆에 얹을 내용 */
  body?: ReactNode
}

/** 3D 장면을 가리지 않는 화면: 뒤로 가기, 안내 한 줄, 오른쪽 아래 버튼 */
export function PlaceHud({ status, hot, onPress, onBack = () => gameStore.getState().pressB(), children, body }: Props) {
  const press = useRef(onPress)
  useEffect(() => {
    press.current = onPress
  })
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.repeat || !press.current || !['KeyF', 'Space', 'Enter'].includes(e.code) || /INPUT|TEXTAREA/.test((e.target as HTMLElement)?.tagName ?? '')) return
      e.preventDefault()
      press.current()
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [])
  return (
    <div className={css({ position: 'absolute', inset: 0, zIndex: 40, pointerEvents: 'none', '& button, & label, & ul, & textarea, & input': { pointerEvents: 'auto' } })}>
      <div className={css({ position: 'absolute', top: '12px', zIndex: 2 })} style={{ left: 'calc(12px + env(safe-area-inset-left))' }}>
        <IconButton icon="back" label="뒤로 (B)" size={44} onClick={onBack} />
      </div>
      {status && (
        <p
          role="status"
          style={frameStyle('bubble')}
          className={css({
            position: 'absolute',
            top: '14px',
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 2,
            fontFamily: 'title',
            fontSize: '15px',
            paddingInline: '15px',
            paddingBlock: '6px',
            whiteSpace: 'nowrap',
            maxWidth: '78vw',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            color: 'cream',
            '&[data-hot=true]': { color: 'spark' },
          })}
          data-hot={!!hot}
        >
          {status}
        </p>
      )}
      {body}
      <div
        className={css({ position: 'absolute', bottom: 'calc(18px + env(safe-area-inset-bottom))', zIndex: 2, display: 'flex', gap: '10px', alignItems: 'center' })}
        style={{ right: 'calc(18px + env(safe-area-inset-right))' }}
      >
        {children}
      </div>
    </div>
  )
}
