'use client'

import { useEffect, useRef, useState } from 'react'
import { css } from 'styled-system/css'
import { PixelButton } from '@/components/ui'
import { gameStore } from '@/game/store'
import { sfx } from '@/game/sound'
import { shout } from '@/game/shout'

/** 창을 닫고 내 머리 위 말풍선으로 친구들에게 알려요 */
const share = (text: string) => {
  gameStore.getState().pressB()
  shout(text)
}
const note = css({ textStyle: 'body', color: 'fg.muted', textAlign: 'center' })
const col = css({ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px' })
const row = css({ display: 'flex', gap: '10px', flexWrap: 'wrap', justifyContent: 'center' })

// ---------- 마시멜로 ----------
const ROAST = [
  { until: 0.32, color: '#fff7ea', name: '아직 말랑한', line: '조금 더 구워볼까요?' },
  { until: 0.55, color: '#f8dfb4', name: '살짝 구운', line: '겉이 따뜻해졌어요.' },
  { until: 0.8, color: '#dc9a4e', name: '노릇노릇 완벽한', line: '최고예요! 겉바속촉!' },
  { until: 1.01, color: '#3c2a26', name: '새까맣게 탄', line: '앗, 숯이 됐어요…' },
]
const stage = (v: number) => ROAST.find((s) => v < s.until) ?? ROAST[3]

export function MarshmallowBody() {
  const [heat, setHeat] = useState(0)
  const [state, setState] = useState<'ready' | 'roasting' | 'done'>('ready')
  const speed = useRef(1)
  useEffect(() => {
    if (state !== 'roasting') return
    const from = performance.now()
    const id = setInterval(() => {
      // 처음엔 천천히, 나중엔 확 익어요
      const v = Math.min(1, (((performance.now() - from) / 5200) * speed.current) ** 1.35)
      setHeat(v)
      if (v >= 1) {
        setState('done')
        sfx.lose()
      }
    }, 60)
    return () => clearInterval(id)
  }, [state])
  const s = stage(heat)
  const start = () => {
    speed.current = 0.8 + Math.random() * 0.6 // 불의 세기는 매번 달라요
    setHeat(0)
    setState('roasting')
  }
  return (
    <div className={col}>
      <div className={css({ position: 'relative', width: '220px', height: '120px' })} aria-hidden>
        <div
          className={css({ position: 'absolute', inset: '30px 20px -10px', borderRadius: '50%', animation: 'none' })}
          style={{ background: 'radial-gradient(ellipse at 50% 100%, #ffd27a, #ff8a3c 45%, transparent 72%)', opacity: state === 'roasting' ? 1 : 0.45 }}
        />
        <div className={css({ position: 'absolute', left: '8px', top: '52px', width: '128px', height: '6px', borderRadius: '3px', bg: '#8a5b40' })} />
        <div
          className={css({
            position: 'absolute',
            left: '92px',
            top: '30px',
            width: '58px',
            height: '48px',
            borderRadius: '14px',
            transition: 'background 0.3s',
            boxShadow: 'inset -6px -8px 12px rgba(90,40,10,0.25)',
          })}
          style={{ background: s.color }}
        />
      </div>
      <p role="status" className={note}>
        {state === 'ready' ? '불에 굽다가 노릇노릇해지면 꺼내세요. 너무 늦으면 타요!' : state === 'roasting' ? '굽는 중…' : `${s.name} 마시멜로! ${s.line}`}
      </p>
      <div className={row}>
        {state === 'roasting' ? (
          <PixelButton
            onClick={() => {
              setState('done')
              if (heat >= 0.55 && heat < 0.8) sfx.win()
              else sfx.pop()
            }}
          >
            지금 꺼내기!
          </PixelButton>
        ) : (
          <PixelButton variant={state === 'done' ? 'secondary' : undefined} onClick={start}>
            {state === 'done' ? '하나 더 굽기' : '굽기 시작'}
          </PixelButton>
        )}
        {state === 'done' && <PixelButton onClick={() => share(`🍡 ${s.name} 마시멜로!`)}>친구들에게 자랑</PixelButton>}
      </div>
    </div>
  )
}

// ---------- 낚시 ----------
const CATCH: { name: string; icon: string; weight: number; size?: [number, number] }[] = [
  { name: '붕어', icon: '🐟', weight: 26, size: [12, 31] },
  { name: '빙어', icon: '🐟', weight: 22, size: [6, 14] },
  { name: '송어', icon: '🐠', weight: 16, size: [25, 58] },
  { name: '커다란 잉어', icon: '🐡', weight: 8, size: [52, 91] },
  { name: '가재', icon: '🦞', weight: 8 },
  { name: '누가 버린 장화', icon: '🥾', weight: 9 },
  { name: '젖은 양말 한 짝', icon: '🧦', weight: 5 },
  { name: '반짝이는 보물상자', icon: '🎁', weight: 3 },
  { name: '행운의 붉은 양 인형', icon: '🐏', weight: 3 },
]
export function FishingBody() {
  const [state, setState] = useState<'ready' | 'waiting' | 'bite' | 'got' | 'missed'>('ready')
  const [got, setGot] = useState('')
  const [why, setWhy] = useState('')
  useEffect(() => {
    if (state === 'waiting') {
      const id = setTimeout(
        () => {
          sfx.bite()
          setState('bite')
        },
        1600 + Math.random() * 4200,
      )
      return () => clearTimeout(id)
    }
    if (state === 'bite') {
      const id = setTimeout(() => {
        sfx.lose()
        setWhy('앗, 놓쳤어요. 물고기가 미끼만 먹고 갔어요.')
        setState('missed')
      }, 950)
      return () => clearTimeout(id)
    }
  }, [state])
  const pull = () => {
    if (state === 'waiting') {
      sfx.lose()
      setWhy('너무 빨라요! 찌가 쑥 들어갈 때 당겨야 해요.')
      return setState('missed')
    }
    let roll = Math.random() * CATCH.reduce((n, c) => n + c.weight, 0)
    const c = CATCH.find((x) => (roll -= x.weight) < 0) ?? CATCH[0]
    const cm = c.size ? ` ${Math.round(c.size[0] + Math.random() ** 1.6 * (c.size[1] - c.size[0]))}cm` : ''
    sfx.splash()
    setTimeout(sfx.win, 250)
    setGot(`${c.icon} ${c.name}${cm}`)
    setState('got')
  }
  const busy = state === 'waiting' || state === 'bite'
  return (
    <div className={col}>
      <div className={css({ position: 'relative', width: '240px', height: '110px', borderRadius: '16px', overflow: 'hidden', bg: '#2f6fa8' })} aria-hidden>
        <div className={css({ position: 'absolute', inset: '40px 0 0', background: 'linear-gradient(#4fa3cf, #23507f)' })} />
        {busy && (
          <div
            className={css({ position: 'absolute', left: '110px', width: '20px', height: '30px', borderRadius: '10px', transition: 'top 0.12s' })}
            style={{ top: state === 'bite' ? 46 : 24, background: 'linear-gradient(#e8483f 50%, #fff 50%)' }}
          />
        )}
        <span className={css({ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', fontSize: '46px' })}>{state === 'got' ? got.split(' ')[0] : ''}</span>
      </div>
      <p role="status" className={note} style={state === 'bite' ? { color: '#FFC55C', fontWeight: 700 } : undefined}>
        {
          {
            ready: '낚싯대를 던지고, 찌가 쑥 들어가면 바로 당기세요!',
            waiting: '조용히 기다리는 중…',
            bite: '물었다! 지금 당겨요!!',
            got: `${got.slice(got.indexOf(' ') + 1)} 낚았어요!`,
            missed: why,
          }[state]
        }
      </p>
      <div className={row}>
        {busy ? (
          <PixelButton onClick={pull}>당기기!</PixelButton>
        ) : (
          <PixelButton
            variant={state === 'got' ? 'secondary' : undefined}
            onClick={() => {
              sfx.splash()
              setState('waiting')
            }}
          >
            {state === 'ready' ? '던지기' : '다시 던지기'}
          </PixelButton>
        )}
        {state === 'got' && <PixelButton onClick={() => share(`${got} 낚았다!`)}>친구들에게 자랑</PixelButton>}
      </div>
    </div>
  )
}

// ---------- 붉은 양 운세 ----------
const FORTUNES: [string, string][] = [
  ['대길', '올해는 가는 곳마다 좋은 사람을 만나요.'],
  ['대길', '미뤄둔 일이 거짓말처럼 술술 풀려요.'],
  ['대길', '마음먹은 일은 봄이 오기 전에 이루어져요.'],
  ['중길', '맛있는 걸 나눠 먹을수록 복이 커져요.'],
  ['중길', '오래 연락 못 한 친구에게 반가운 소식이 와요.'],
  ['중길', '작은 도전이 큰 자신감으로 돌아와요.'],
  ['중길', '새로운 취미가 새로운 길을 열어줘요.'],
  ['소길', '서두르지 않으면 딱 좋은 때가 와요.'],
  ['소길', '잠을 푹 자면 운도 같이 푹 쉬고 와요.'],
  ['소길', '지갑은 가볍지만 웃을 일은 많아요.'],
  ['소길', '잃어버린 물건을 뜻밖의 곳에서 찾아요.'],
  ['반전', '오늘 설거지를 하면 올해 운이 두 배예요.'],
]
const LUCKY = ['빨간 양말', '따뜻한 코코아', '마지막 고기 한 점', '카라반 창가 자리', '친구의 농담', '구운 마시멜로', '새 칫솔', '호숫가 산책', '단체 사진', '귤 한 봉지']

export function FortuneBody({ seed }: { seed: string }) {
  const [open, setOpen] = useState(false)
  // 같은 날에는 같은 운세가 나와요
  const [pick] = useState(() => {
    const day = new Date(Date.now() + 9 * 3600_000).toISOString().slice(0, 10)
    let h = 7
    for (const c of `${seed}${day}`) h = (h * 31 + c.charCodeAt(0)) >>> 0
    return { fortune: FORTUNES[h % FORTUNES.length], item: LUCKY[(h >>> 5) % LUCKY.length] }
  })
  if (!open)
    return (
      <div className={col}>
        <span className={css({ fontSize: '56px' })} aria-hidden>
          🐏
        </span>
        <p className={note}>2027년은 붉은 양의 해예요. 동상을 쓰다듬으면 오늘의 새해 운세를 알려줘요.</p>
        <PixelButton
          onClick={() => {
            sfx.seal()
            setOpen(true)
          }}
        >
          쓰다듬기
        </PixelButton>
      </div>
    )
  return (
    <div className={col}>
      <div className={css({ bg: '#fff6e2', color: '#4a2a22', borderRadius: '14px', padding: '14px 22px', textAlign: 'center', border: '3px solid #c94148', maxWidth: '380px' })}>
        <strong className={css({ fontFamily: 'title', fontSize: '30px', color: '#c4343a', display: 'block' })}>{pick.fortune[0]}</strong>
        <p className={css({ fontSize: '16px', lineHeight: 1.6 })}>{pick.fortune[1]}</p>
        <p className={css({ fontSize: '14px', marginTop: '4px', color: '#8a5a48' })}>행운의 물건: {pick.item}</p>
      </div>
      <p className={css({ textStyle: 'caption', color: 'fg.muted' })}>운세는 하루에 한 번 바뀌어요.</p>
      <PixelButton onClick={() => share(`🐏 내 운세는 ${pick.fortune[0]}! 행운은 ${pick.item}`)}>친구들에게 자랑</PixelButton>
    </div>
  )
}
