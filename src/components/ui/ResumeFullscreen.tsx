'use client'

import { useEffect } from 'react'
import { css } from 'styled-system/css'
import { useFullscreen, useResume } from './FullscreenButton'
import { PixelButton } from './PixelButton'

/** 사진을 고르고 돌아왔는데 전체 화면이 꺼져 있을 때. 화면 아무 데나 누르면 전체 화면으로 돌아가 이어서 해요 */
export function ResumeFullscreen() {
  const ask = useResume((s) => s.ask)
  const { mode, toggle } = useFullscreen()
  const close = () => useResume.setState({ ask: false })
  useEffect(() => {
    if (mode === 'full') close()
  }, [mode])
  if (!ask || mode !== 'window') return null
  return (
    <div
      role="dialog"
      aria-label="이어서 하기"
      onClick={() => void toggle().finally(close)}
      className={css({
        position: 'fixed',
        inset: 0,
        zIndex: 2100, // 폰을 돌려 달라는 화면보다 위에
        bg: 'rgb(31,20,12)',
        color: 'cream',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '14px',
        padding: '20px',
        textAlign: 'center',
        cursor: 'pointer',
      })}
    >
      <p className={css({ fontFamily: 'title', fontSize: '22px', lineHeight: '30px', color: 'spark' })}>이어서 추억을 남겨 볼까요?</p>
      <p className={css({ fontSize: '15px', lineHeight: '23px', wordBreak: 'keep-all' })}>
        사진첩을 여는 동안 전체 화면이 꺼졌어요.
        <br />
        하던 곳에서 그대로 이어져요.
      </p>
      <PixelButton className={css({ fontSize: '18px', minWidth: '220px', minHeight: '54px', marginTop: '4px' })}>이어서 하기</PixelButton>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation()
          close()
        }}
        className={css({
          minHeight: '44px',
          paddingInline: '12px',
          fontSize: '14px',
          color: 'fg.muted',
          textDecoration: 'underline',
          textUnderlineOffset: '4px',
          cursor: 'pointer',
        })}
      >
        전체 화면 없이 할래요
      </button>
    </div>
  )
}
