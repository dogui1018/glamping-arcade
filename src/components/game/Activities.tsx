'use client'

import { useEffect, useRef, useState } from 'react'
import { css } from 'styled-system/css'
import { PixelButton } from '@/components/ui'
import { gameStore } from '@/game/store'
import { sfx } from '@/game/sound'
import { shout } from '@/game/shout'

/** 창을 닫고 내 머리 위 말풍선으로 친구들에게 알려요 */
export const share = (text: string) => {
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
