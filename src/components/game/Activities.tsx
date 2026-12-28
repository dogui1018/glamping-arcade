'use client'

import { useEffect, useState } from 'react'
import { css } from 'styled-system/css'
import { PixelButton } from '@/components/ui'
import { gameStore } from '@/game/store'
import { scene3d, useScene3d } from '@/game/scene3d'
import { sfx } from '@/game/sound'
import { FORTUNES, LUCKY, packBrag, type Brag } from '@/game/brag'
import { heatAt } from '@/game/together'
import { shout } from '@/game/shout'
import { BIG, PlaceHud } from './PlaceHud'

/** 자리에서 일어나 내 머리 위에 자랑 카드를 띄워요. 친구들에게도 보여요 */
export const share = (b: Brag) => {
  gameStore.getState().pressB()
  shout(packBrag(b))
}

// ---------- 마시멜로 ----------
const ROAST = [
  { until: 0.32, color: '#fff7ea', name: '아직 말랑한', line: '조금 더 구워볼까요?' },
  { until: 0.55, color: '#f8dfb4', name: '살짝 구운', line: '겉이 따뜻해졌어요.' },
  { until: 0.8, color: '#dc9a4e', name: '노릇노릇 완벽한', line: '최고예요! 겉바속촉!' },
  { until: 1.01, color: '#3c2a26', name: '새까맣게 탄', line: '앗, 숯이 됐어요…' },
]
const stage = (v: number) => ROAST.find((s) => v < s.until) ?? ROAST[3]

const TOAST = ['#fff8ec', '#f8dfb0', '#e0a054', '#b06a30', '#2e211f'].map((h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)))
/** 익은 정도의 색 (3D 마시멜로와 같은 색이에요) */
const toast = (heat: number, dark = 1) => {
  const v = Math.min(3.999, heat * 4)
  const i = Math.floor(v)
  return `rgb(${TOAST[i].map((c, k) => Math.round((c + (TOAST[i + 1][k] - c) * (v - i)) * dark)).join(',')})`
}
/** 색이 변하는 걸 크게 보여주는 돋보기 */
function Magnifier({ heat }: { heat: number }) {
  return (
    <div
      aria-hidden
      style={{ left: 'calc(20px + env(safe-area-inset-left))' }}
      className={css({
        position: 'absolute',
        bottom: 'calc(20px + env(safe-area-inset-bottom))',
        width: 'clamp(112px, 34dvh, 170px)',
        aspectRatio: '1',
        borderRadius: '50%',
        border: '5px solid #FFE3B0',
        overflow: 'hidden',
        display: 'grid',
        placeItems: 'center',
        background: 'radial-gradient(circle at 50% 108%, #FFB347 0%, #8A3B2A 42%, #3A2416 78%)',
        boxShadow: '0 8px 24px rgba(20,10,4,0.5)',
      })}
    >
      <svg viewBox="0 0 100 100" width="84%" height="84%">
        <rect x="47" y="60" width="6" height="46" rx="3" fill="#9A6A42" transform="rotate(-24 50 60)" />
        <g transform="rotate(-24 50 48)">
          <rect x="25" y="20" width="50" height="54" rx="19" fill={toast(heat, 0.82)} />
          <rect x="25" y="17" width="50" height="52" rx="19" fill={toast(heat)} />
          <ellipse cx="50" cy="28" rx="18" ry="7" fill="#fff" opacity={0.42 * (1 - heat)} />
        </g>
      </svg>
    </div>
  )
}

/** 모닥불: 3D 꼬치를 불에 대고 있다가 노릇할 때 꺼내요 */
export function RoastHud() {
  const heat = useScene3d((s) => s.heat)
  const state = useScene3d((s) => s.roast)
  useEffect(() => {
    if (state !== 'roasting') return
    const from = performance.now()
    const id = setInterval(() => {
      const v = heatAt((performance.now() - from) / 1000, scene3d.getState().speed)
      scene3d.setState({ heat: v, ...(v >= 1 && { roast: 'done' as const }) })
      if (v >= 1) sfx.lose()
    }, 50)
    return () => clearInterval(id)
  }, [state])
  const s = stage(heat)
  const press = () => {
    if (state === 'roasting') {
      scene3d.setState({ roast: 'done' })
      if (heat >= 0.55 && heat < 0.8) sfx.win()
      else sfx.pop()
      return
    }
    // 불의 세기는 매번 달라요
    scene3d.setState({ heat: 0, roast: 'roasting', speed: 0.8 + Math.random() * 0.6 })
  }
  return (
    <PlaceHud
      hot={state === 'done'}
      status={state === 'ready' ? '노릇노릇해지면 꺼내세요. 너무 늦으면 타요!' : state === 'roasting' ? '굽는 중… 색을 잘 보세요' : `${s.name} 마시멜로! ${s.line}`}
      onPress={press}
      body={state !== 'ready' && <Magnifier heat={heat} />}
    >
      {state === 'done' && (
        <PixelButton variant="secondary" onClick={() => share({ type: 'roast', level: ROAST.indexOf(s) })}>
          자랑하기
        </PixelButton>
      )}
      <PixelButton className={BIG} onClick={press}>
        {state === 'roasting' ? '꺼내기!' : state === 'done' ? '하나 더 굽기' : '굽기 시작'}
      </PixelButton>
    </PlaceHud>
  )
}

/** 붉은 양 동상: 쓰다듬으면 양이 통통 튀고 3D 두루마리가 펼쳐져요 */
export function FortuneHud({ seed, onBack }: { seed: string; onBack: () => void }) {
  const open = useScene3d((s) => !!s.fortune)
  useEffect(() => () => scene3d.setState({ fortune: null }), [])
  // 같은 날에는 같은 운세가 나와요
  const [pick] = useState(() => {
    const day = new Date(Date.now() + 9 * 3600_000).toISOString().slice(0, 10)
    let h = 7
    for (const c of `${seed}${day}`) h = (h * 31 + c.charCodeAt(0)) >>> 0
    const at = { fortune: h % FORTUNES.length, item: (h >>> 5) % LUCKY.length }
    const [title, line] = FORTUNES[at.fortune]
    return { title, line, item: LUCKY[at.item], at }
  })
  const pet = () => {
    if (open) return
    sfx.seal()
    scene3d.setState({ fortune: pick })
  }
  return (
    <PlaceHud hot={open} status={open ? '오늘의 새해 운세예요. 하루에 한 번 바뀌어요' : '쓰다듬으면 오늘의 운세를 알려줘요'} onPress={pet} onBack={onBack}>
      {open ? (
        <PixelButton onClick={() => share({ type: 'luck', ...pick.at })}>자랑하기</PixelButton>
      ) : (
        <PixelButton className={BIG} onClick={pet}>
          쓰다듬기
        </PixelButton>
      )}
    </PlaceHud>
  )
}
