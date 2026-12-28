'use client'

import { useEffect, useRef, useState } from 'react'
import { css, cx } from 'styled-system/css'
import { PixelInput, PixelButton, frameStyle } from '@/components/ui'
import { gameStore } from '@/game/store'
import { scene3d, useScene3d } from '@/game/scene3d'
import { LAMP_COLORS, LAMP_MAX } from '@/game/together'
import { BIG, PlaceHud } from './PlaceHud'

const NAMES = ['주황', '빨강', '분홍', '하늘']

/** 호숫가 선착장: 짧은 글을 적은 풍등을 밤하늘로 날려요. 친구들 화면에서도 같이 떠올라요 */
export function LampHud() {
  const lamp = useScene3d((s) => s.lamp)
  const holding = useScene3d((s) => s.holding)
  useEffect(() => scene3d.setState({ holding: true }), [])
  const [count, setCount] = useState(0)
  const last = useRef(0)
  /** 들고 있으면 날리고, 빈손이면 새 풍등을 들어요 */
  const fly = () => {
    if (Date.now() - last.current < 700) return // 두 번 눌리지 않게
    last.current = Date.now()
    if (!holding) return scene3d.setState({ holding: true })
    setCount((n) => n + 1)
    ;(document.activeElement as HTMLElement | null)?.blur()
    gameStore.setState((s) => ({ lampTick: s.lampTick + 1 }))
  }
  const set = (patch: Partial<typeof lamp>) => scene3d.setState({ lamp: { ...lamp, ...patch } })
  return (
    <PlaceHud
      hot={!holding}
      status={
        count && holding
          ? '이번에는 뭐라고 적을까요?'
          : count
            ? ['두둥실… 소원이 하늘로 올라가요', '높이높이 날아라!', '하늘이 점점 밝아져요'][(count - 1) % 3]
            : '풍등에 한마디 적어서 날려 보세요'
      }
      onPress={fly}
      body={
        <section
          aria-label="풍등 꾸미기"
          style={{ ...frameStyle('bubble'), left: 'calc(18px + env(safe-area-inset-left))' }}
          className={cx(
            'typing-top',
            css({
              position: 'absolute',
              bottom: 'calc(18px + env(safe-area-inset-bottom))',
              width: 'min(290px, 38vw)',
              padding: '10px 14px 12px',
              borderRadius: '18px !important',
              color: 'cream',
              pointerEvents: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: '9px',
            }),
          )}
        >
          <PixelInput label="풍등에 적을 말" placeholder="2027" maxLength={LAMP_MAX} value={lamp.text} onChange={(e) => set({ text: e.target.value })} />
          <div role="radiogroup" aria-label="풍등 색" className={css({ display: 'flex', gap: '10px' })}>
            {LAMP_COLORS.map(([top, low], i) => (
              <button
                key={top}
                type="button"
                role="radio"
                aria-checked={lamp.color === i}
                aria-label={NAMES[i]}
                onClick={() => set({ color: i })}
                className={css({ width: '36px', height: '36px', borderRadius: '50%', cursor: 'pointer' })}
                style={{ background: `linear-gradient(${top}, ${low})`, border: lamp.color === i ? '3px solid #fff' : '2px solid rgba(255,255,255,0.3)' }}
              />
            ))}
          </div>
        </section>
      }
    >
      <PixelButton className={BIG} onClick={fly}>
        {holding ? '풍등 날리기' : '하나 더 들기'}
      </PixelButton>
    </PlaceHud>
  )
}
