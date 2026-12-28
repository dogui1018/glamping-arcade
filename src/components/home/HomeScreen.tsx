'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { css } from 'styled-system/css'
import { FullscreenButton, PixelButton } from '@/components/ui'

/** 헷갈리는 글자(0/O, 1/I)는 뺐어요 */
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => LETTERS[b % LETTERS.length]).join('')

export function HomeScreen() {
  const router = useRouter()
  const [code, setCode] = useState('')
  const ok = /^[A-Z0-9]{4,12}$/.test(code)
  return (
    <main
      data-screen="H-01"
      className={css({
        position: 'relative',
        minHeight: '100dvh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '20px',
        padding: '20px',
        textAlign: 'center',
      })}
      style={{ background: 'linear-gradient(180deg, rgba(18,13,48,0.35), rgba(18,13,48,0.75)), url(/game3d/scenes/newyear.jpg) center / cover' }}
    >
      <FullscreenButton style={{ position: 'absolute', top: 12, right: 'calc(12px + env(safe-area-inset-right))' }} />
      <div className={css({ textShadow: '0 3px 14px rgba(10,6,34,0.8)' })}>
        <p className={css({ fontFamily: 'title', fontSize: '16px', color: 'spark' })}>2027 새해</p>
        <h1 className={css({ fontFamily: 'title', fontSize: 'clamp(40px, 11dvh, 76px)', lineHeight: '1.1', color: 'white' })}>글램핑 오락실</h1>
      </div>
      <form
        className={css({ display: 'flex', gap: '2', width: 'min(100%, 420px)' })}
        onSubmit={(e) => {
          e.preventDefault()
          if (ok) router.push(`/r/${code}/join`)
        }}
      >
        <input
          aria-label="방 코드"
          placeholder="방 코드"
          autoCapitalize="characters"
          autoComplete="off"
          maxLength={12}
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
          className={css({
            flex: 1,
            minWidth: 0,
            fontSize: '20px',
            fontWeight: 700,
            letterSpacing: '0.12em',
            textAlign: 'center',
            color: 'white',
            bg: 'rgba(30,25,64,0.85)',
            border: '2px solid rgba(255,255,255,0.35)',
            borderRadius: '16px',
            paddingBlock: '2',
            _focus: { outline: 'none', borderColor: '#FFC98A' },
            _placeholder: { letterSpacing: 'normal', color: 'rgba(255,255,255,0.65)' },
          })}
        />
        <PixelButton type="submit" disabled={!ok}>
          입장
        </PixelButton>
      </form>
      <PixelButton variant="secondary" onClick={() => router.push(`/r/${newCode()}/join`)}>
        새 방 만들기
      </PixelButton>
    </main>
  )
}
