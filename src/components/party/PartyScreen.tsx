'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { css, cx } from 'styled-system/css'
import { IconButton, toast } from '@/components/ui'
import { RotateOverlay } from '@/components/game/RotateOverlay'
import {
  HAIR_COLORS,
  HAT_OPTIONS,
  OUTFIT_COLORS,
  PARTY_IDS,
  PROP_OPTIONS,
  SCARF_COLORS,
  defaultLook,
  isPartyId,
  normalizeLook,
  partyInfo,
  randomLook,
  type Look,
  type PartyId,
} from '@/characters/look'
import { useSession, useSessionHydrated } from '@/stores/session'
import { PartyFigure } from './PartyFigure'

/**
 * H-03 파티 커스터마이징 (Stitch '4인 파티 커스터마이징' 시안을 가로 화면에 맞춘 것).
 * 4명 중 내 자리를 고르고, 이름과 머리·옷·스카프·모자·안경·볼터치·소품을 꾸며요.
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

type Tab = 'hair' | 'outfit' | 'props'
const TABS: { id: Tab; label: string }[] = [
  { id: 'hair', label: '헤어 · 모자' },
  { id: 'outfit', label: '의상 · 스카프' },
  { id: 'props', label: '소품 · 장식' },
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
  const [tab, setTab] = useState<Tab>('hair')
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
      className={css({ height: '100dvh', display: 'flex', flexDirection: 'column', gap: '2', paddingBlock: '2', maxWidth: '1100px', marginInline: 'auto', color: C.text, fontFamily: 'body' })}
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

      <div className={css({ flex: 1, minHeight: 0, display: 'grid', gridTemplateColumns: '1.05fr 1fr', gap: '3' })}>
        {/* 왼쪽: 2027 스테이지 미리보기 + 대사 */}
        <section className={css({ display: 'flex', flexDirection: 'column', gap: '2', minHeight: 0 })}>
          <div className={css({ position: 'relative', flex: 1, minHeight: 0, borderRadius: '16px', overflow: 'hidden' })} style={{ border: `2px solid ${C.outline}`, background: '#0E082A' }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/game/ref/camp_bg.jpg" alt="" className={css({ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', opacity: 0.85 })} />
            <div className={css({ position: 'absolute', inset: 0 })} style={{ background: 'linear-gradient(to top, #0E082A 5%, transparent 60%)' }} />
            <span className={cx(pill, css({ position: 'absolute', top: '2', left: '2' }))} style={{ background: C.box, border: `1px solid ${C.accent}` }}>
              🎉 2027 새해 스테이지
            </span>
            <div role="radiogroup" aria-label="내 자리" className={css({ position: 'absolute', left: '2', right: '2', bottom: '2', display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '1', alignItems: 'end' })}>
              {PARTY_IDS.map((id) => {
                const on = id === active
                return (
                  <button
                    key={id}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => setActive(id)}
                    className={css({ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1', padding: '1', borderRadius: '12px', cursor: 'pointer', transition: 'transform 120ms ease-out' })}
                    style={on ? { background: 'rgba(32,27,61,0.8)', border: `1px solid ${C.accent}`, transform: 'scale(1.05)' } : { border: '1px solid transparent', opacity: 0.9 }}
                  >
                    <PartyFigure id={id} look={looks[id]} height={118} bob={on} label={`${partyInfo(id).name} 캐릭터`} />
                    <span className={pill} style={on ? { background: C.accent, color: C.onAccent } : { background: C.box, color: C.text }}>
                      {on ? myName : partyInfo(id).name}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* 대사 미리보기 */}
          <div className={css({ display: 'flex', alignItems: 'center', gap: '2', padding: '2', borderRadius: '16px' })} style={{ background: C.box, border: `1px solid ${C.accent}` }}>
            <div className={css({ width: '44px', height: '44px', flexShrink: 0, borderRadius: '12px', overflow: 'hidden', display: 'flex', justifyContent: 'center' })} style={{ background: C.high, border: `1px solid ${C.outline}` }}>
              <PartyFigure id={active} look={look} height={110} className={css({ marginTop: '-4px' })} />
            </div>
            <div className={css({ flex: 1, minWidth: 0 })}>
              <div className={css({ display: 'flex', justifyContent: 'space-between', gap: '1' })}>
                <span className={css({ fontWeight: 700, fontSize: '14px' })} style={{ color: C.accent }}>
                  {myName}
                </span>
                <span className={css({ fontSize: '12px' })} style={{ color: C.muted }}>
                  {info.gender === '남' ? '남자' : '여자'} {PARTY_IDS.filter((p) => partyInfo(p).gender === info.gender).indexOf(active) + 1}
                </span>
              </div>
              <p className={css({ fontSize: '12px', lineHeight: '16px', lineClamp: 2 })}>&quot;{info.line}&quot;</p>
            </div>
          </div>
        </section>

        {/* 오른쪽: 꾸미기 */}
        <section className={css({ display: 'flex', flexDirection: 'column', gap: '2', minHeight: 0 })}>
          <div className={css({ flex: 1, minHeight: 0, overflowY: 'auto', borderRadius: '16px', padding: '3', display: 'flex', flexDirection: 'column', gap: '3' })} style={{ background: C.box, border: `2px solid ${C.outline}` }}>
            <div className={css({ display: 'flex', alignItems: 'center', gap: '2' })}>
              <span className={css({ fontFamily: 'mono', fontWeight: 600, fontSize: '13px', paddingInline: '2', paddingBlock: '1', borderRadius: '6px' })} style={{ background: C.highest, color: C.accent }}>
                P{PARTY_IDS.indexOf(active) + 1}
              </span>
              <input
                aria-label="내 이름 (닉네임)"
                placeholder={`친구들에게 보일 이름 (예: ${info.name})`}
                maxLength={10}
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                className={css({ flex: 1, minWidth: 0, borderRadius: '10px', paddingInline: '2', paddingBlock: '1', fontSize: '16px', outline: 'none', _focus: { borderColor: '#FFB86B !important' } })}
                style={{ background: C.low, border: `1px solid ${C.outline}`, color: C.text }}
              />
              <button type="button" onClick={() => update(defaultLook(active))} className={smallBtn} style={{ background: C.high, border: `1px solid ${C.outline}`, color: C.text }}>
                초기화
              </button>
            </div>

            <div role="tablist" aria-label="커스터마이징 카테고리" className={css({ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1', padding: '1', borderRadius: '16px' })} style={{ background: C.low, border: `1px solid ${C.outline}` }}>
              {TABS.map((t) => (
                <button
                  key={t.id}
                  role="tab"
                  type="button"
                  aria-selected={tab === t.id}
                  onClick={() => setTab(t.id)}
                  className={css({ paddingBlock: '2', borderRadius: '12px', fontWeight: 700, fontSize: '13px', cursor: 'pointer', transition: 'background 120ms ease-out' })}
                  style={tab === t.id ? { background: C.accent, color: C.onAccent } : { color: C.muted }}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {tab === 'hair' && (
              <>
                <Field label="헤어 색상">
                  <Swatches colors={HAIR_COLORS} value={look.hairColor} onPick={(hex) => update({ hairColor: hex })} />
                </Field>
                <Field label="모자 선택">
                  <Options options={HAT_OPTIONS} value={look.hat} onPick={(hat) => update({ hat })} />
                </Field>
              </>
            )}
            {tab === 'outfit' && (
              <>
                <Field label="아우터 · 스웨터 색상">
                  <Swatches colors={OUTFIT_COLORS} value={look.outfitColor} onPick={(hex) => update({ outfitColor: hex })} />
                </Field>
                <Field label="스카프 색상">
                  <Swatches colors={SCARF_COLORS} value={look.scarfColor} onPick={(hex) => update({ scarfColor: hex })} />
                </Field>
              </>
            )}
            {tab === 'props' && (
              <>
                <Field label="얼굴 액세서리">
                  <div className={css({ display: 'flex', gap: '2', flexWrap: 'wrap' })}>
                    <Chip on={look.glasses} onClick={() => update({ glasses: !look.glasses })}>
                      안경 착용
                    </Chip>
                    <Chip on={look.blush} onClick={() => update({ blush: !look.blush })}>
                      볼터치
                    </Chip>
                  </div>
                </Field>
                <Field label="캠핑 소품">
                  <Options options={PROP_OPTIONS} value={look.prop} onPick={(prop) => update({ prop })} />
                </Field>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={confirm}
            className={css({ width: '100%', borderRadius: '12px', paddingBlock: '3', fontWeight: 700, fontSize: '15px', cursor: 'pointer', transition: 'transform 120ms ease-out', _active: { transform: 'scale(0.97)' } })}
            style={{ background: C.accent, color: C.onAccent, border: `2px solid ${C.accent}` }}
          >
            {myName}(으)로 2027 스테이지 입장
          </button>
        </section>
      </div>
      <RotateOverlay />
    </main>
  )
}

const pill = css({ paddingInline: '2', paddingBlock: '0.5', borderRadius: '9999px', fontSize: '12px', fontWeight: 600, whiteSpace: 'nowrap' })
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

function Swatches({ colors, value, onPick }: { colors: readonly { id: string; name: string; hex: string }[]; value: string; onPick: (hex: string) => void }) {
  return (
    <div className={css({ display: 'flex', gap: '2', flexWrap: 'wrap' })}>
      {colors.map((c) => {
        const on = c.hex === value
        return (
          <button
            key={c.id}
            type="button"
            title={c.name}
            aria-label={c.name}
            aria-pressed={on}
            onClick={() => onPick(c.hex)}
            className={css({ width: '40px', height: '40px', borderRadius: '12px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '16px', transition: 'transform 120ms ease-out' })}
            style={{ background: c.hex === 'none' ? C.box : c.hex, border: `2px solid ${on ? C.accent : C.outline}`, transform: on ? 'scale(1.1)' : undefined, color: C.muted }}
          >
            {c.hex === 'none' ? '⊘' : ''}
          </button>
        )
      })}
    </div>
  )
}

function Options<T extends string>({ options, value, onPick }: { options: { id: T; label: string }[]; value: T; onPick: (v: T) => void }) {
  return (
    <div className={css({ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '2' })}>
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          aria-pressed={o.id === value}
          onClick={() => onPick(o.id)}
          className={css({ paddingBlock: '2', borderRadius: '12px', fontSize: '13px', fontWeight: 700, cursor: 'pointer' })}
          style={o.id === value ? { background: C.accent, color: C.onAccent, border: `1px solid ${C.accent}` } : { background: C.low, color: C.text, border: `1px solid ${C.outline}` }}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={css({ paddingInline: '4', paddingBlock: '1', borderRadius: '9999px', fontSize: '13px', fontWeight: 700, cursor: 'pointer' })}
      style={on ? { background: C.accent, color: C.onAccent, border: `1px solid ${C.accent}` } : { background: C.low, color: C.text, border: `1px solid ${C.outline}` }}
    >
      {children}
    </button>
  )
}
