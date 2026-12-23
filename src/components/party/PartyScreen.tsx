'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { css } from 'styled-system/css'
import { IconButton, toast } from '@/components/ui'
import { RotateOverlay } from '@/components/game/RotateOverlay'
import {
  BAGS,
  BOTTOMS,
  CAPPED,
  GLASSES,
  HATS,
  HEADS,
  PARTY_IDS,
  TOPS,
  defaultLook,
  isPartyId,
  normalizeLook,
  partyInfo,
  randomLook,
  type Look,
  type PartyId,
} from '@/characters/look'
import type { Crop } from '@/three/portrait'
import { useSession, useSessionHydrated } from '@/stores/session'
import { PartyStage } from './PartyStage'
import { Portrait } from './Portrait'

/**
 * H-03 파티 커스터마이징 (Stitch '4인 파티 커스터마이징' 시안을 가로 화면에 맞춘 것).
 * 왼쪽 무대에 내 3D 캐릭터가 서 있고, 오른쪽에서 머리·모자·옷·가방과 색을 바꿔요.
 */
export function PartyScreen({ code }: { code: string }) {
  const hydrated = useSessionHydrated()
  if (!hydrated) return null
  return <PartyEditor code={code} />
}

// 시안의 색 (dark 테마)
const C = {
  surface: '#130E30',
  low: '#1C1738',
  box: '#201B3D',
  high: '#2A2548',
  highest: '#353053',
  outline: '#494550',
  accent: '#FFB86B',
  onAccent: '#492900',
  primary: '#6C52A6',
  onPrimary: '#E5D7FF',
  tertiary: '#A53E4C',
  onTertiary: '#FFD2D4',
  text: '#E5DEFF',
  muted: '#CBC4D2',
}

type Tab = 'head' | 'hat' | 'top' | 'bottom' | 'bag'
const TABS: { id: Tab; label: string }[] = [
  { id: 'head', label: '머리' },
  { id: 'hat', label: '모자·안경' },
  { id: 'top', label: '상의' },
  { id: 'bottom', label: '하의' },
  { id: 'bag', label: '가방' },
]

function PartyEditor({ code }: { code: string }) {
  const router = useRouter()
  const saved = useSession((s) => s.profile)
  const setProfile = useSession((s) => s.setProfile)
  const [active, setActive] = useState<PartyId>(isPartyId(saved?.character) ? saved.character : 'p1')
  const [looks, setLooks] = useState<Record<PartyId, Look>>(() => {
    const all = Object.fromEntries(PARTY_IDS.map((id) => [id, defaultLook(id)])) as Record<PartyId, Look>
    if (saved && isPartyId(saved.character)) all[saved.character] = normalizeLook(saved.character, saved.look)
    return all
  })
  const [nickname, setNickname] = useState(saved?.nickname ?? '')
  const [tab, setTab] = useState<Tab>('head')
  const look = looks[active]
  const info = partyInfo(active)
  const myName = nickname.trim() || info.name
  const update = (patch: Partial<Look>) => setLooks((l) => ({ ...l, [active]: { ...l[active], ...patch } }))

  const confirm = () => {
    if (!nickname.trim()) {
      toast('이름을 적어주세요!', 'danger')
      return
    }
    setProfile({ nickname: nickname.trim(), character: active, look })
    router.push(`/r/${code}`)
  }

  return (
    <main
      data-screen="H-03"
      className={css({
        height: '100dvh',
        display: 'flex',
        flexDirection: 'column',
        gap: '2',
        paddingBlock: '2',
        maxWidth: '1100px',
        marginInline: 'auto',
        color: C.text,
        fontFamily: 'body',
      })}
      style={{ paddingLeft: 'max(12px, env(safe-area-inset-left))', paddingRight: 'max(12px, env(safe-area-inset-right))', background: C.surface }}
    >
      {/* 위쪽 줄 */}
      <header className={css({ display: 'flex', alignItems: 'center', gap: '2', paddingBottom: '1' })} style={{ borderBottom: `1px solid ${C.outline}` }}>
        <IconButton icon="back" label="처음으로" size={34} onClick={() => router.push('/')} />
        <h1 className={css({ fontFamily: 'title', fontSize: '22px', lineHeight: '28px' })}>파티 커스터마이징</h1>
        <span className={pill} style={{ background: C.primary, color: C.onPrimary }}>
          남2·여2
        </span>
        <span className={css({ fontSize: '12px', marginLeft: '2' })} style={{ color: C.muted }}>
          ROOM {code}
        </span>
        <span className={css({ flex: 1 })} />
        <button type="button" onClick={() => update(randomLook())} className={smallBtn} style={{ background: C.primary, color: C.onPrimary, border: `1px solid #D1BCFF` }}>
          ✦ 랜덤
        </button>
      </header>

      <div className={css({ flex: 1, minHeight: 0, display: 'grid', gridTemplateColumns: '0.8fr 1.2fr', gap: '3' })}>
        {/* 왼쪽: 고른 캐릭터 = 나 */}
        <section className={css({ display: 'flex', flexDirection: 'column', gap: '2', minHeight: 0 })}>
          <div
            className={css({ position: 'relative', flex: 1, minHeight: 0, borderRadius: '16px', overflow: 'hidden' })}
            style={{ border: `2px solid ${C.accent}`, background: 'radial-gradient(ellipse 75% 60% at 50% 60%, #6C5CA8, #2B2458 70%, #191440)' }}
          >
            <PartyStage look={look} name={myName} />
            <div className={css({ position: 'absolute', top: '2', left: '2', display: 'flex', alignItems: 'center', gap: '1', pointerEvents: 'none' })}>
              <span className={css({ fontFamily: 'title', fontSize: '15px', paddingInline: '2', borderRadius: '8px' })} style={{ background: C.accent, color: C.onAccent }}>
                나
              </span>
              <span className={css({ fontWeight: 700, fontSize: '15px', textShadow: '0 1px 3px #000' })}>{myName}</span>
            </div>
          </div>

          {/* 자리 고르기 */}
          <div role="radiogroup" aria-label="캐릭터 고르기" className={css({ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '6px' })}>
            {PARTY_IDS.map((id) => {
              const on = id === active
              return (
                <button
                  key={id}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  aria-label={`${partyInfo(id).name} (${partyInfo(id).gender})`}
                  onClick={() => setActive(id)}
                  className={css({ position: 'relative', height: '58px', borderRadius: '12px', overflow: 'hidden', cursor: 'pointer', display: 'flex', justifyContent: 'center' })}
                  style={on ? { background: '#7A6FA8', border: `2px solid ${C.accent}` } : { background: '#4A4272', border: `2px solid ${C.outline}`, opacity: 0.85 }}
                >
                  <Portrait look={looks[id]} crop="head" className={css({ height: '46px', width: '46px' })} />
                  <span
                    className={css({ position: 'absolute', insetInline: 0, bottom: 0, fontSize: '11px', fontWeight: 700, lineHeight: '15px' })}
                    style={on ? { background: C.accent, color: C.onAccent } : { background: 'rgba(19,14,48,0.8)' }}
                  >
                    {on ? '나' : partyInfo(id).name}
                  </span>
                </button>
              )
            })}
          </div>
        </section>

        {/* 오른쪽: 꾸미기 */}
        <section className={css({ display: 'flex', flexDirection: 'column', gap: '2', minHeight: 0 })}>
          <div className={css({ display: 'flex', alignItems: 'center', gap: '2' })}>
            <input
              aria-label="내 이름 (닉네임)"
              placeholder={`친구들에게 보일 이름 (예: ${info.name})`}
              maxLength={10}
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              className={css({
                flex: 1,
                minWidth: 0,
                borderRadius: '10px',
                paddingInline: '3',
                paddingBlock: '1',
                fontSize: '16px',
                outline: 'none',
                _focus: { borderColor: '#FFB86B !important' },
              })}
              style={{ background: C.low, border: `1px solid ${C.outline}`, color: C.text }}
            />
            <button type="button" onClick={() => update(defaultLook(active))} className={smallBtn} style={{ background: C.high, border: `1px solid ${C.outline}`, color: C.text }}>
              초기화
            </button>
          </div>

          <div
            role="tablist"
            aria-label="꾸미기 항목"
            className={css({ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '1', padding: '1', borderRadius: '14px' })}
            style={{ background: C.low, border: `1px solid ${C.outline}` }}
          >
            {TABS.map((t) => (
              <button
                key={t.id}
                role="tab"
                type="button"
                aria-selected={tab === t.id}
                onClick={() => setTab(t.id)}
                className={css({ paddingBlock: '6px', borderRadius: '10px', fontWeight: 700, fontSize: '14px', cursor: 'pointer', transition: 'background 120ms ease-out' })}
                style={tab === t.id ? { background: C.accent, color: C.onAccent } : { color: C.muted }}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div
            role="tabpanel"
            className={css({ flex: 1, minHeight: 0, overflowY: 'auto', borderRadius: '16px', padding: '3', display: 'flex', flexDirection: 'column', gap: '3' })}
            style={{ background: C.box, border: `2px solid ${C.outline}` }}
          >
            {tab === 'head' && (
              <>
                <Picks label="머리 모양" options={HEADS} value={look.head} onPick={(head) => update({ head })} look={(v) => ({ ...look, head: v })} crop="head" cols={4} />
                <Hue label="머리 색" value={look.headHue} onChange={(headHue) => update({ headHue })} />
              </>
            )}
            {tab === 'hat' && (
              <>
                {CAPPED.includes(look.head) ? (
                  <Field label="모자">
                    <p className={css({ fontSize: '13px' })}>지금 머리는 캡을 쓰고 있어요. 다른 모자를 쓰려면 머리 모양을 바꿔 주세요.</p>
                  </Field>
                ) : (
                  <>
                    <Picks label="모자" options={HATS} value={look.hat} onPick={(hat) => update({ hat })} look={(v) => ({ ...look, hat: v })} crop="head" cols={4} />
                    {look.hat !== 'none' && <Hue label="모자 색" value={look.hatHue} onChange={(hatHue) => update({ hatHue })} />}
                  </>
                )}
                <Picks label="안경" options={GLASSES} value={look.glasses} onPick={(glasses) => update({ glasses })} look={(v) => ({ ...look, glasses: v })} crop="face" cols={4} />
              </>
            )}
            {tab === 'top' && (
              <>
                <Picks label="상의" options={TOPS} value={look.top} onPick={(top) => update({ top })} look={(v) => ({ ...look, top: v, bag: 'none' })} crop="top" cols={3} />
                <Hue label="상의 색" value={look.topHue} onChange={(topHue) => update({ topHue })} />
              </>
            )}
            {tab === 'bottom' && (
              <>
                <Picks
                  label="하의와 신발"
                  options={BOTTOMS}
                  value={look.bottom}
                  onPick={(bottom) => update({ bottom })}
                  look={(v) => ({ ...look, bottom: v })}
                  crop="bottom"
                  cols={3}
                />
                <Hue label="하의와 신발 색" value={look.bottomHue} onChange={(bottomHue) => update({ bottomHue })} />
              </>
            )}
            {tab === 'bag' && (
              <>
                <Picks label="가방" options={BAGS} value={look.bag} onPick={(bag) => update({ bag })} look={(v) => ({ ...look, bag: v })} crop="back" cols={4} />
                {look.bag !== 'none' && <Hue label="가방 색" value={look.bagHue} onChange={(bagHue) => update({ bagHue })} />}
              </>
            )}
          </div>

          <button
            type="button"
            onClick={confirm}
            className={css({
              width: '100%',
              borderRadius: '12px',
              paddingBlock: '2',
              fontWeight: 700,
              fontSize: '15px',
              cursor: 'pointer',
              transition: 'transform 120ms ease-out',
              _active: { transform: 'scale(0.97)' },
            })}
            style={{ background: C.accent, color: C.onAccent, border: `2px solid ${C.accent}` }}
          >
            이 모습으로 입장하기
          </button>
        </section>
      </div>
      <RotateOverlay />
    </main>
  )
}

const pill = css({ paddingInline: '2', paddingBlock: '2px', borderRadius: '9999px', fontSize: '12px', fontWeight: 600, whiteSpace: 'nowrap' })
const smallBtn = css({ paddingInline: '3', paddingBlock: '1', borderRadius: '10px', fontSize: '12px', fontWeight: 600, cursor: 'pointer', flexShrink: 0 })

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className={css({ display: 'flex', flexDirection: 'column', gap: '1' })}>
      <span className={css({ fontSize: '12px', fontWeight: 600 })} style={{ color: C.muted }}>
        {label}
      </span>
      {children}
    </div>
  )
}

/** 고르는 칸의 그림. PC처럼 세로가 넉넉하면 커져요 */
const thumb = css({ display: 'block', height: 'clamp(50px, 12dvh, 104px)', aspectRatio: '1' })

/** 내 캐릭터에 입혀 본 그림으로 고르는 칸 */
function Picks<T extends string>({
  label,
  options,
  value,
  onPick,
  look,
  crop,
  cols,
}: {
  label: string
  options: { id: T; label: string }[]
  value: T
  onPick: (v: T) => void
  look: (id: T) => Look
  crop: Crop
  cols: number
}) {
  return (
    <Field label={label}>
      <div className={css({ display: 'grid', gap: '6px' })} style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
        {options.map((o) => {
          const on = o.id === value
          return (
            <button
              key={o.id}
              type="button"
              aria-pressed={on}
              onClick={() => onPick(o.id)}
              className={css({
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '2px',
                padding: '1',
                borderRadius: '12px',
                fontSize: '12px',
                lineHeight: '15px',
                fontWeight: 700,
                cursor: 'pointer',
                wordBreak: 'keep-all',
              })}
              style={on ? { background: C.highest, color: C.accent, border: `2px solid ${C.accent}` } : { background: C.low, color: C.text, border: `2px solid ${C.outline}` }}
            >
              <span
                className={css({
                  width: '100%',
                  display: 'flex',
                  justifyContent: 'center',
                  borderRadius: '8px',
                  background: 'radial-gradient(circle at 50% 45%, #8A7FB8, #4A4272)',
                })}
              >
                <Portrait look={look(o.id)} crop={crop} className={thumb} />
              </span>
              {o.label}
            </button>
          )
        })}
      </div>
    </Field>
  )
}

/** 색 돌리기: 원래 색에서 무지개 순서로 바뀌어요. 피부색은 그대로예요 */
function Hue({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  return (
    <Field label={label}>
      <div className={css({ display: 'flex', alignItems: 'center', gap: '3' })}>
        <input
          type="range"
          aria-label={label}
          min={0}
          max={345}
          step={15}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          className={css({
            flex: 1,
            height: '22px',
            borderRadius: '11px',
            appearance: 'none',
            cursor: 'pointer',
            '&::-webkit-slider-thumb': { appearance: 'none', width: '26px', height: '26px', borderRadius: '50%', background: '#fff', border: '4px solid #FFB86B' },
            '&::-moz-range-thumb': { width: '20px', height: '20px', borderRadius: '50%', background: '#fff', border: '4px solid #FFB86B' },
          })}
          style={{ background: 'linear-gradient(90deg, #e86a5e, #e8b64e, #a5cf56, #4fc08a, #49b8d6, #5b7fe0, #a067dc, #e066a8, #e86a5e)' }}
        />
        <button type="button" onClick={() => onChange(0)} className={smallBtn} style={{ background: C.high, border: `1px solid ${C.outline}`, color: C.text }}>
          원래 색
        </button>
      </div>
    </Field>
  )
}
