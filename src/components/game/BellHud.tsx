'use client'

import { useEffect, useRef, useState } from 'react'
import { css, cx } from 'styled-system/css'
import { PixelButton, PixelTextarea, frameStyle, toast } from '@/components/ui'
import { gameStore } from '@/game/store'
import { scene3d } from '@/game/scene3d'
import { sfx } from '@/game/sound'
import { WISH_MAX, refreshWishes, useWishes, writeWish } from '@/quest/wishes'
import { useSession } from '@/stores/session'
import { BIG, PlaceHud } from './PlaceHud'

/** 제야의 종: 종을 치면 친구들에게도 들리고, 소원은 옆 줄에 걸려요 */
export function BellHud({ code }: { code: string }) {
  const [mode, setMode] = useState<'bell' | 'wish'>('bell')
  const [rung, setRung] = useState(0)
  const last = useRef(0)
  useEffect(() => void refreshWishes(code), [code])
  useEffect(() => {
    scene3d.setState({ wishing: mode === 'wish' })
    return () => scene3d.setState({ wishing: false })
  }, [mode])
  if (mode === 'wish') return <WishPanel code={code} onBack={() => setMode('bell')} />
  const ring = () => {
    if (Date.now() - last.current < 1500) return // 울림이 겹치지 않게
    last.current = Date.now()
    setRung((n) => n + 1)
    gameStore.setState((s) => ({ bellTick: s.bellTick + 1 }))
  }
  return (
    <PlaceHud
      hot={rung > 0}
      status={rung ? ['뎅— 새해 복 많이 받으세요!', '뎅— 나쁜 일은 멀리멀리!', '뎅— 올해도 건강하게!'][(rung - 1) % 3] : '종을 치면 친구들에게도 들려요'}
      onPress={ring}
    >
      <PixelButton
        variant="secondary"
        onClick={() => {
          gameStore.getState().pressB()
          gameStore.setState((s) => ({ sparkTick: s.sparkTick + 1 }))
        }}
      >
        손폭죽 들기
      </PixelButton>
      <PixelButton
        variant="secondary"
        onClick={() => {
          sfx.open()
          setMode('wish')
        }}
      >
        소원 적기
      </PixelButton>
      <PixelButton className={BIG} onClick={ring}>
        종 치기
      </PixelButton>
    </PlaceHud>
  )
}

function WishPanel({ code, onBack }: { code: string; onBack: () => void }) {
  const myId = useSession((s) => s.rooms[code]?.memberId)
  const list = useWishes((s) => s.list)
  const mine = list.find((w) => w.id === myId)
  const [text, setText] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const body = text ?? mine?.body ?? ''
  const hang = async () => {
    if (!body.trim() || busy) return
    setBusy(true)
    try {
      await writeWish(code, body)
      gameStore.setState((s) => ({ questTick: s.questTick + 1 }))
      sfx.seal()
      toast('소원을 걸었어요. 꼭 이루어질 거예요!', 'success')
      setText(null)
    } catch (e) {
      console.error(e)
      toast('걸지 못했어요. 연결을 확인하고 다시 해주세요', 'danger')
    }
    setBusy(false)
  }
  return (
    <PlaceHud
      status="소원은 종 옆 줄에 걸려서 모두가 볼 수 있어요"
      onBack={onBack}
      body={
        <section
          aria-label="새해 소원"
          style={{ ...frameStyle('dialog'), right: 'calc(14px + env(safe-area-inset-right))' }}
          className={cx(
            'typing-top',
            css({
              position: 'absolute',
              top: '62px',
              bottom: 'calc(14px + env(safe-area-inset-bottom))',
              width: 'min(400px, 48vw)',
              maxHeight: '460px',
              marginBlock: 'auto',
              pointerEvents: 'auto',
              padding: '12px',
              display: 'flex',
              flexDirection: 'column',
              gap: '9px',
              color: 'cream',
            }),
          )}
        >
          <div className={css({ flexShrink: 0, '& textarea': { fontFamily: 'hand', fontSize: '22px !important', lineHeight: 1.3 } })}>
            <PixelTextarea label="내 새해 소원" placeholder="올해는 꼭 취뽀!" maxLength={WISH_MAX} rows={2} value={body} onChange={(e) => setText(e.target.value)} />
          </div>
          <PixelButton disabled={!body.trim() || busy || body.trim() === mine?.body} onClick={hang}>
            {busy ? '거는 중…' : mine ? '고쳐서 다시 걸기' : '소원 걸기'}
          </PixelButton>
          <ul
            aria-label="걸린 소원"
            className={cx(
              'typing-hide',
              css({ flex: 1, minHeight: 0, overflowY: 'auto', touchAction: 'pan-y', display: 'flex', flexDirection: 'column', gap: '6px', listStyle: 'none' }),
            )}
          >
            {!list.length && <li className={css({ margin: 'auto', color: 'fg.muted', fontSize: '14px' })}>아직 걸린 소원이 없어요</li>}
            {list.map((w) => (
              <li key={w.id} className={css({ bg: '#FFF6E0', color: '#46281a', borderRadius: '10px', padding: '6px 12px' })}>
                <strong className={css({ fontSize: '13px', color: '#A5503C' })}>{w.nickname}</strong>
                <p className={css({ fontFamily: 'hand', fontSize: '20px', lineHeight: 1.25, wordBreak: 'keep-all', overflowWrap: 'anywhere' })}>{w.body}</p>
              </li>
            ))}
          </ul>
        </section>
      }
    />
  )
}
