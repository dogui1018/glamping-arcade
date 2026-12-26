'use client'

import { useCallback, useEffect, useState } from 'react'
import { css } from 'styled-system/css'
import { IconButton, PixelButton, frameStyle } from '@/components/ui'
import { gameStore } from '@/game/store'
import { CAST_TIME, CATCH, REEL_TIME, fishing, useFishing } from '@/game/fishing'
import { sfx } from '@/game/sound'
import { share } from './Activities'

/** 낚시: 화면은 3D 캠프 그대로 두고, 안내 한 줄과 큰 버튼만 얹어요. 규칙(기다림, 입질, 뽑기)은 여기 있어요. */
export function FishingHud() {
  const step = useFishing((s) => s.step)
  const kind = useFishing((s) => s.kind)
  const cm = useFishing((s) => s.cm)
  const [why, setWhy] = useState('')
  const fish = CATCH.find((c) => c.kind === kind)!
  const title = `${fish.name}${fish.size ? ` ${cm}cm` : ''}`

  useEffect(() => {
    const next = (sec: number, go: () => void) => {
      const id = setTimeout(go, sec * 1000)
      return () => clearTimeout(id)
    }
    if (step === 'cast')
      return next(CAST_TIME, () => {
        sfx.splash()
        fishing.setState({ step: 'wait', wait: 2.4 + Math.random() * 4 })
      })
    if (step === 'wait')
      return next(fishing.getState().wait, () => {
        sfx.bite()
        fishing.setState({ step: 'bite' })
      })
    if (step === 'bite')
      return next(1.15, () => {
        sfx.lose()
        setWhy('앗, 미끼만 먹고 도망갔어요.')
        fishing.setState({ step: 'missed' })
      })
    if (step === 'reel')
      return next(REEL_TIME, () => {
        sfx.splash()
        setTimeout(sfx.win, 350)
        fishing.setState({ step: 'got' })
      })
  }, [step])

  const press = useCallback(() => {
    const now = fishing.getState().step
    if (now === 'cast' || now === 'reel') return
    if (now === 'wait') {
      sfx.lose()
      setWhy('너무 빨라요! 찌가 쑥 들어갈 때 당겨야 해요.')
      return fishing.setState({ step: 'missed' })
    }
    if (now === 'bite') {
      let roll = Math.random() * CATCH.reduce((n, c) => n + c.weight, 0)
      const c = CATCH.find((x) => (roll -= x.weight) < 0) ?? CATCH[0]
      sfx.splash()
      return fishing.setState({ step: 'reel', kind: c.kind, cm: c.size ? Math.round(c.size[0] + Math.random() ** 1.6 * (c.size[1] - c.size[0])) : 0 })
    }
    sfx.jump()
    fishing.setState({ step: 'cast' })
  }, [])

  // 컴퓨터: F, Space, Enter로도 던지고 당겨요
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.repeat || !['KeyF', 'Space', 'Enter'].includes(e.code)) return
      e.preventDefault()
      press()
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [press])

  const busy = step === 'cast' || step === 'reel'
  return (
    <div className={css({ position: 'absolute', inset: 0, zIndex: 40, pointerEvents: 'none', '& button': { pointerEvents: 'auto' } })}>
      <div className={css({ position: 'absolute', top: '12px' })} style={{ left: 'calc(12px + env(safe-area-inset-left))' }}>
        <IconButton icon="back" label="낚시 그만하기" size={44} onClick={() => gameStore.getState().pressB()} />
      </div>
      <p
        role="status"
        style={frameStyle('bubble')}
        className={css({
          position: 'absolute',
          top: '14px',
          left: '50%',
          transform: 'translateX(-50%)',
          fontFamily: 'title',
          fontSize: '17px',
          paddingInline: '18px',
          paddingBlock: '8px',
          whiteSpace: 'nowrap',
          maxWidth: '76vw',
        })}
      >
        <span className={css({ color: step === 'bite' || step === 'got' ? 'spark' : 'cream' })}>
          {
            {
              ready: '낚싯대를 던져 보세요',
              cast: '휙—',
              wait: '물고기 그림자가 다가와요… 찌를 잘 보세요',
              bite: '물었다! 지금 당겨요!!',
              reel: '영차, 영차!',
              got: `${title} 낚았어요!`,
              missed: why,
            }[step]
          }
        </span>
      </p>
      <div
        className={css({ position: 'absolute', bottom: '18px', display: 'flex', gap: '10px', alignItems: 'center' })}
        style={{ right: 'calc(18px + env(safe-area-inset-right))' }}
      >
        {step === 'got' && (
          <PixelButton variant="secondary" onClick={() => share(`${fish.icon} ${title} 낚았다!`)}>
            친구들에게 자랑
          </PixelButton>
        )}
        <PixelButton disabled={busy} onClick={press} className={css({ minWidth: '132px', minHeight: '64px', fontSize: '20px' })}>
          {step === 'wait' || step === 'bite' || step === 'reel' ? '당기기!' : step === 'ready' ? '던지기' : step === 'cast' ? '…' : '다시 던지기'}
        </PixelButton>
      </div>
    </div>
  )
}
