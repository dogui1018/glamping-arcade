'use client'

import { useCallback, useEffect, useState } from 'react'
import { css } from 'styled-system/css'
import { PixelButton } from '@/components/ui'
import { gameStore } from '@/game/store'
import { CAST_TIME, CATCH, LOOT, REEL_TIME, fishing, useFishing } from '@/game/fishing'
import { sfx } from '@/game/sound'
import { eul } from '@/party/games'
import { dexCount, gainPass, recordCatch, useFish } from '@/quest/fish'
import { share } from './Activities'
import { BIG, PlaceHud } from './PlaceHud'

/** 낚시: 화면은 3D 캠프 그대로 두고, 안내 한 줄과 큰 버튼만 얹어요. 규칙(기다림, 입질, 뽑기)은 여기 있어요. */
export function FishingHud({ code }: { code: string }) {
  const step = useFishing((s) => s.step)
  const kind = useFishing((s) => s.kind)
  const cm = useFishing((s) => s.cm)
  const loot = useFishing((s) => s.loot)
  const dex = useFish((s) => s.dex)
  const [why, setWhy] = useState('')
  const [note, setNote] = useState('')
  const [book, setBook] = useState(false)
  const fish = CATCH.find((c) => c.kind === kind)!
  const title = `${fish.name}${fish.size ? ` ${cm}cm` : ''}`

  useEffect(() => {
    const next = (sec: number, go: () => void) => {
      const id = setTimeout(go, sec * 1000)
      return () => clearTimeout(id)
    }
    if (step === 'cast')
      return next(CAST_TIME, () => {
        sfx.plop()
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
        fishing.setState({ step: 'got' })
        const { kind, cm } = fishing.getState()
        if (kind === 'boot' || kind === 'sock') sfx.junk()
        else sfx.caught()
        const { fresh, record, saved } = recordCatch(code, kind, cm)
        setNote(record ? ' 오늘의 월척!' : fresh ? ' 도감에 새로 담았어요!' : '')
        // 간판이 바뀌었으니 친구들도 새로 받게 해요
        if (record) void saved.then(() => gameStore.setState((s) => ({ questTick: s.questTick + 1 })))
      })
  }, [step, code])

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
      sfx.reel(REEL_TIME)
      return fishing.setState({ step: 'reel', kind: c.kind, cm: c.size ? Math.round(c.size[0] + Math.random() ** 1.6 * (c.size[1] - c.size[0])) : 0 })
    }
    sfx.jump()
    fishing.setState({ step: 'cast', loot: null })
  }, [])

  const openChest = () => {
    let roll = Math.random() * LOOT.reduce((n, l) => n + l.weight, 0)
    const got = LOOT.find((l) => (roll -= l.weight) < 0) ?? LOOT[0]
    sfx.drum()
    setTimeout(sfx.win, 350)
    fishing.setState({ loot: got.id })
    if (got.id === 'pass') gainPass(code)
  }
  const item = LOOT.find((l) => l.id === loot)
  const closed = step === 'got' && kind === 'chest' && !loot

  const busy = step === 'cast' || step === 'reel'
  const status = {
    ready: '낚싯대를 던져 보세요',
    cast: '휙—',
    wait: '물고기 그림자가 다가와요… 찌를 잘 보세요',
    bite: '물었다! 지금 당겨요!!',
    reel: '영차, 영차!',
    got: item ? `${item.name}! ${item.say}` : `${eul(title)} 낚았어요!${note}`,
    missed: why,
  }[step]
  return (
    <PlaceHud
      status={status}
      hot={step === 'bite' || step === 'got'}
      onPress={book ? undefined : closed ? openChest : press}
      body={book && <DexBook onClose={() => setBook(false)} />}
    >
      {!busy && step !== 'wait' && step !== 'bite' && (
        <PixelButton variant="secondary" onClick={() => setBook(!book)}>
          도감 {dexCount(dex)}/{CATCH.length}
        </PixelButton>
      )}
      {step === 'got' && !closed && (
        <PixelButton variant="secondary" onClick={() => share(loot ? { type: 'loot', loot } : { type: 'fish', kind, cm })}>
          자랑하기
        </PixelButton>
      )}
      <PixelButton disabled={busy} onClick={closed ? openChest : press} className={BIG}>
        {closed ? '상자 열기' : step === 'wait' || step === 'bite' || step === 'reel' ? '당기기!' : step === 'ready' ? '던지기' : step === 'cast' ? '…' : '다시 던지기'}
      </PixelButton>
    </PlaceHud>
  )
}

/** 낚시 도감: 아직 못 잡은 것은 그림자로 보여요 */
function DexBook({ onClose }: { onClose: () => void }) {
  const dex = useFish((s) => s.dex)
  const passes = useFish((s) => s.passes)
  const [icons, setIcons] = useState<Record<string, string>>({})
  useEffect(() => {
    let live = true
    import('@/three/icons')
      .then((m) => m.catchIcons())
      .then((i) => live && setIcons(i))
      .catch((e) => console.warn('도감 그림을 못 만들었어요', e))
    return () => {
      live = false
    }
  }, [])
  const n = dexCount(dex)
  return (
    <section
      role="dialog"
      aria-label="낚시 도감"
      onClick={onClose}
      className={css({
        position: 'absolute',
        left: '50%',
        top: '54px',
        bottom: 'calc(84px + env(safe-area-inset-bottom))',
        transform: 'translateX(-50%)',
        width: 'min(620px, 82vw)',
        maxHeight: '520px',
        pointerEvents: 'auto',
        cursor: 'pointer',
        bg: '#F7E7C6',
        color: '#4A2F22',
        borderRadius: '18px',
        border: '6px solid #A5643A',
        boxShadow: '0 12px 34px rgba(20,10,4,0.55)',
        padding: '8px 14px 10px',
        display: 'flex',
        flexDirection: 'column',
        gap: '6px',
      })}
    >
      <header className={css({ display: 'flex', alignItems: 'baseline', gap: '10px' })}>
        <strong className={css({ fontFamily: 'title', fontSize: '18px' })}>낚시 도감</strong>
        <span className={css({ fontSize: '13px' })}>{n === CATCH.length ? '모두 모았어요! 물고기 모자를 받았어요' : `${CATCH.length - n}개 더 모으면 물고기 모자를 받아요`}</span>
        {passes > 0 && <span className={css({ marginLeft: 'auto', fontSize: '13px', fontWeight: 700, color: '#B0403A' })}>벌칙 면제권 {passes}장</span>}
      </header>
      <ul
        className={css({
          flex: 1,
          minHeight: 0,
          display: 'grid',
          gridTemplateColumns: 'repeat(5, 1fr)',
          gridAutoRows: '1fr',
          gap: '6px',
          listStyle: 'none',
          '@media (min-height: 560px)': { gridTemplateColumns: 'repeat(3, 1fr)' },
        })}
      >
        {CATCH.map((c) => {
          const best = dex[c.kind]
          const has = best !== undefined
          return (
            <li
              key={c.kind}
              className={css({ minHeight: 0, borderRadius: '10px', display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '3px', textAlign: 'center' })}
              style={{ background: has ? '#FFF8E6' : 'rgba(120,80,50,0.16)' }}
            >
              <span className={css({ flex: 1, minHeight: 0, width: '100%', display: 'block' })}>
                {icons[c.kind] && (
                  // 방금 그린 3D 그림
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={icons[c.kind]}
                    alt=""
                    className={css({ width: '100%', height: '100%', objectFit: 'contain' })}
                    style={has ? undefined : { filter: 'brightness(0)', opacity: 0.28 }}
                  />
                )}
              </span>
              <span className={css({ fontSize: '12px', fontWeight: 700, lineHeight: '15px', wordBreak: 'keep-all' })}>{has ? c.name : '???'}</span>
              <span className={css({ fontSize: '12px', lineHeight: '15px', opacity: 0.85 })}>{has ? (best ? `최고 ${best}cm` : '잡음') : '아직'}</span>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
