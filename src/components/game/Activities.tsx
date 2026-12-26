'use client'

import { useEffect, useRef, useState } from 'react'
import { PixelButton } from '@/components/ui'
import { gameStore } from '@/game/store'
import { scene3d, useScene3d } from '@/game/scene3d'
import { sfx } from '@/game/sound'
import { shout } from '@/game/shout'
import { BIG, PlaceHud } from './PlaceHud'

/** 자리에서 일어나 내 머리 위 말풍선으로 친구들에게 알려요 */
export const share = (text: string) => {
  gameStore.getState().pressB()
  shout(text)
}

// ---------- 마시멜로 ----------
const ROAST = [
  { until: 0.32, color: '#fff7ea', name: '아직 말랑한', line: '조금 더 구워볼까요?' },
  { until: 0.55, color: '#f8dfb4', name: '살짝 구운', line: '겉이 따뜻해졌어요.' },
  { until: 0.8, color: '#dc9a4e', name: '노릇노릇 완벽한', line: '최고예요! 겉바속촉!' },
  { until: 1.01, color: '#3c2a26', name: '새까맣게 탄', line: '앗, 숯이 됐어요…' },
]
const stage = (v: number) => ROAST.find((s) => v < s.until) ?? ROAST[3]

/** 모닥불: 3D 꼬치를 불에 대고 있다가 노릇할 때 꺼내요 */
export function RoastHud() {
  const heat = useScene3d((s) => s.heat)
  const state = useScene3d((s) => s.roast)
  const speed = useRef(1)
  useEffect(() => {
    if (state !== 'roasting') return
    const from = performance.now()
    const id = setInterval(() => {
      // 처음엔 천천히, 나중엔 확 익어요
      const v = Math.min(1, (((performance.now() - from) / 5200) * speed.current) ** 1.35)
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
    speed.current = 0.8 + Math.random() * 0.6 // 불의 세기는 매번 달라요
    scene3d.setState({ heat: 0, roast: 'roasting' })
  }
  return (
    <PlaceHud
      hot={state === 'done'}
      status={state === 'ready' ? '노릇노릇해지면 꺼내세요. 너무 늦으면 타요!' : state === 'roasting' ? '굽는 중… 색을 잘 보세요' : `${s.name} 마시멜로! ${s.line}`}
      onPress={press}
    >
      {state === 'done' && (
        <PixelButton variant="secondary" onClick={() => share(`🍡 ${s.name} 마시멜로!`)}>
          친구들에게 자랑
        </PixelButton>
      )}
      <PixelButton className={BIG} onClick={press}>
        {state === 'roasting' ? '꺼내기!' : state === 'done' ? '하나 더 굽기' : '굽기 시작'}
      </PixelButton>
    </PlaceHud>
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

/** 붉은 양 동상: 쓰다듬으면 양이 통통 튀고 3D 두루마리가 펼쳐져요 */
export function FortuneHud({ seed }: { seed: string }) {
  const open = useScene3d((s) => !!s.fortune)
  useEffect(() => () => scene3d.setState({ fortune: null }), [])
  // 같은 날에는 같은 운세가 나와요
  const [pick] = useState(() => {
    const day = new Date(Date.now() + 9 * 3600_000).toISOString().slice(0, 10)
    let h = 7
    for (const c of `${seed}${day}`) h = (h * 31 + c.charCodeAt(0)) >>> 0
    const [title, line] = FORTUNES[h % FORTUNES.length]
    return { title, line, item: LUCKY[(h >>> 5) % LUCKY.length] }
  })
  const pet = () => {
    if (open) return
    sfx.seal()
    scene3d.setState({ fortune: pick })
  }
  return (
    <PlaceHud hot={open} status={open ? '오늘의 새해 운세예요. 하루에 한 번 바뀌어요' : '2027년은 붉은 양의 해! 쓰다듬으면 운세를 알려줘요'} onPress={pet}>
      {open ? (
        <PixelButton onClick={() => share(`🐏 내 운세는 ${pick.title}! 행운은 ${pick.item}`)}>친구들에게 자랑</PixelButton>
      ) : (
        <PixelButton className={BIG} onClick={pet}>
          쓰다듬기
        </PixelButton>
      )}
    </PlaceHud>
  )
}
