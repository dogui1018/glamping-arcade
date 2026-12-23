'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { css } from 'styled-system/css'
import { IconButton, toast } from '@/components/ui'
import { RotateOverlay } from '@/components/game/RotateOverlay'
import {
  COLORS,
  EFFECT_OPTIONS,
  FACE_OPTIONS,
  HAIR_STYLES,
  HAT_OPTIONS,
  OUTFIT_STYLES,
  PARTY_IDS,
  PROP_OPTIONS,
  TINTABLE_HATS,
  defaultLook,
  isPartyId,
  normalizeLook,
  partyInfo,
  randomLook,
  type Look,
  type PartyId,
} from '@/characters/look'
import type { Facing } from '@/characters/compose'
import { useSession, useSessionHydrated } from '@/stores/session'
import { PartyFigure } from './PartyFigure'
import { WalkingFigure } from './WalkingFigure'

/**
 * H-03 파티 커스터마이징 (Stitch '4인 파티 커스터마이징' 시안을 가로 화면에 맞춘 것).
 * 왼쪽에는 고른 캐릭터(나)가 크게 서서 걷고, 오른쪽에서 머리·얼굴·옷·모자·소품을 꾸며요.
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

type Tab = 'hair' | 'face' | 'outfit' | 'hat' | 'props'
const TABS: { id: Tab; label: string }[] = [
  { id: 'hair', label: '머리' },
  { id: 'face', label: '얼굴' },
  { id: 'outfit', label: '옷' },
  { id: 'hat', label: '모자' },
  { id: 'props', label: '소품' },
]
/** 돌려 보기 순서 */
const TURN: Facing[] = ['down', 'right', 'up', 'left']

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
  const [turn, setTurn] = useState(0)
  const [walking, setWalking] = useState(true)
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
            style={{ border: `2px solid ${C.accent}`, background: '#0E082A' }}
          >
            <div
              aria-hidden
              className={css({ position: 'absolute', inset: 0, backgroundSize: '330%', backgroundPosition: '49% 61%', opacity: 0.75 })}
              style={{ backgroundImage: 'url(/game/ref/camp_bg.jpg)' }}
            />
            <div
              aria-hidden
              className={css({ position: 'absolute', inset: 0 })}
              style={{ background: 'radial-gradient(ellipse 60% 55% at 50% 62%, rgba(255,184,107,0.30), rgba(14,8,42,0.55))' }}
            />
            {/* 발밑 무대 */}
            <div
              aria-hidden
              className={css({ position: 'absolute', left: '50%', bottom: '4%', width: '46%', height: '13%', transform: 'translateX(-50%)', borderRadius: '50%' })}
              style={{ background: 'rgba(255,184,107,0.28)', border: `2px solid ${C.accent}` }}
            />
            <div className={css({ position: 'absolute', insetInline: 0, top: '1%', bottom: '8%', display: 'flex', justifyContent: 'center' })}>
              <WalkingFigure look={look} facing={TURN[turn]} walking={walking} label={`내 캐릭터 ${myName}`} />
            </div>
            {look.effect !== 'none' && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={`/game/ui/fx_${look.effect}.png`}
                alt=""
                className={css({
                  position: 'absolute',
                  left: '50%',
                  top: '18%',
                  height: '58%',
                  width: 'auto',
                  transform: 'translateX(-50%)',
                  pointerEvents: 'none',
                  animation: 'partyBob 1.4s ease-in-out infinite',
                })}
              />
            )}
            <div className={css({ position: 'absolute', top: '2', left: '2', display: 'flex', alignItems: 'center', gap: '1' })}>
              <span className={css({ fontFamily: 'title', fontSize: '15px', paddingInline: '2', borderRadius: '8px' })} style={{ background: C.accent, color: C.onAccent }}>
                나
              </span>
              <span className={css({ fontWeight: 700, fontSize: '15px', textShadow: '0 1px 3px #000' })}>{myName}</span>
            </div>
            <div className={css({ position: 'absolute', top: '2', right: '2', display: 'flex', flexDirection: 'column', gap: '1' })}>
              <button type="button" onClick={() => setTurn((t) => (t + 1) % 4)} className={smallBtn} style={{ background: C.box, border: `1px solid ${C.outline}`, color: C.text }}>
                ↻ 돌리기
              </button>
              <button type="button" onClick={() => setWalking((w) => !w)} className={smallBtn} style={{ background: C.box, border: `1px solid ${C.outline}`, color: C.text }}>
                {walking ? '멈추기' : '걷기'}
              </button>
            </div>
          </div>

          {/* 자리 고르기 */}
          <div role="radiogroup" aria-label="캐릭터 고르기" className={css({ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '1.5' })}>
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
                  style={on ? { background: C.highest, border: `2px solid ${C.accent}` } : { background: C.box, border: `2px solid ${C.outline}`, opacity: 0.75 }}
                >
                  <PartyFigure look={looks[id]} height={118} className={css({ marginTop: '-23px' })} />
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
                className={css({ paddingBlock: '1.5', borderRadius: '10px', fontWeight: 700, fontSize: '14px', cursor: 'pointer', transition: 'background 120ms ease-out' })}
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
            {tab === 'hair' && (
              <>
                <Field label="머리 모양">
                  <Picks
                    options={HAIR_STYLES}
                    value={look.hairStyle}
                    onPick={(hairStyle) => update({ hairStyle })}
                    img={(id) => `/game/chars/${id}_head.png`}
                    cols={4}
                    crop={(id) => partyInfo(id).headTop - 2}
                  />
                </Field>
                <Field label="머리 색">
                  <Swatches colors={COLORS.hair} value={look.hairColor} onPick={(hairColor) => update({ hairColor })} />
                </Field>
              </>
            )}
            {tab === 'face' && (
              <>
                <Field label="표정">
                  <Picks options={FACE_OPTIONS} value={look.face} onPick={(face) => update({ face })} cols={3} />
                </Field>
                <Field label="피부 톤">
                  <Swatches colors={COLORS.skin} value={look.skinColor} onPick={(skinColor) => update({ skinColor })} />
                </Field>
                <Field label="얼굴 장식">
                  <div className={css({ display: 'flex', gap: '2', flexWrap: 'wrap' })}>
                    <Chip on={look.glasses} onClick={() => update({ glasses: !look.glasses })}>
                      안경
                    </Chip>
                    <Chip on={look.blush} onClick={() => update({ blush: !look.blush })}>
                      볼터치
                    </Chip>
                  </div>
                </Field>
              </>
            )}
            {tab === 'outfit' && (
              <>
                <Field label="옷 종류">
                  <Picks
                    options={OUTFIT_STYLES}
                    value={look.outfitStyle}
                    onPick={(outfitStyle) => update({ outfitStyle })}
                    img={(id) => `/game/chars/${id}_body.png`}
                    cols={4}
                    crop={(id) => partyInfo(id).neckY - 16}
                  />
                </Field>
                <Field label="옷 색">
                  <Swatches colors={COLORS.outfit} value={look.outfitColor} onPick={(outfitColor) => update({ outfitColor })} />
                </Field>
                <Field label={look.outfitStyle === 'p3' ? '목도리 색' : '스카프'}>
                  <Swatches
                    colors={look.outfitStyle === 'p3' ? COLORS.scarf.filter((c) => c.hex !== 'none') : COLORS.scarf}
                    value={look.scarfColor}
                    onPick={(scarfColor) => update({ scarfColor })}
                  />
                </Field>
                <Field label="바지 색">
                  <Swatches colors={COLORS.pants} value={look.pantsColor} onPick={(pantsColor) => update({ pantsColor })} />
                </Field>
                <Field label="신발 색">
                  <Swatches colors={COLORS.shoes} value={look.shoesColor} onPick={(shoesColor) => update({ shoesColor })} />
                </Field>
              </>
            )}
            {tab === 'hat' && (
              <>
                <Field label="모자와 머리 장식">
                  <Picks
                    options={HAT_OPTIONS}
                    value={look.hat}
                    onPick={(hat) => update({ hat })}
                    img={(id) => (id === 'none' ? undefined : id === 'party' ? '/game/chars/acc_party_hat.png' : `/game/chars/hat_${id}.png`)}
                    cols={5}
                  />
                </Field>
                {TINTABLE_HATS.includes(look.hat) && (
                  <Field label="모자 색">
                    <Swatches colors={COLORS.hat} value={look.hatColor} onPick={(hatColor) => update({ hatColor })} />
                  </Field>
                )}
              </>
            )}
            {tab === 'props' && (
              <>
                <Field label="손에 든 소품">
                  <Picks
                    options={PROP_OPTIONS}
                    value={look.prop}
                    onPick={(prop) => update({ prop })}
                    img={(id) => (id === 'none' ? undefined : `/game/ui/item_${id}.png`)}
                    cols={4}
                  />
                </Field>
                <Field label="나를 감싸는 효과">
                  <Picks
                    options={EFFECT_OPTIONS}
                    value={look.effect}
                    onPick={(effect) => update({ effect })}
                    img={(id) => (id === 'none' ? undefined : `/game/ui/fx_${id}.png`)}
                    cols={5}
                  />
                </Field>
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
            className={css({
              width: 'clamp(36px, 6dvh, 52px)',
              height: 'clamp(36px, 6dvh, 52px)',
              borderRadius: '10px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '16px',
              transition: 'transform 120ms ease-out',
            })}
            style={{
              background: c.hex.startsWith('#') ? c.hex : C.box,
              border: `2px solid ${on ? C.accent : C.outline}`,
              transform: on ? 'scale(1.1)' : undefined,
              color: C.muted,
            }}
          >
            {c.hex === 'none' ? '⊘' : c.hex === 'base' ? <span className={css({ fontSize: '11px', fontWeight: 700 })}>기본</span> : ''}
          </button>
        )
      })}
    </div>
  )
}

/** 고르는 칸의 그림. PC처럼 세로가 넉넉하면 커져요 */
const thumb = css({ height: 'clamp(44px, 11dvh, 96px)', maxWidth: '100%', objectFit: 'contain', fontSize: '22px' })

/** 그림(있으면)과 이름으로 고르는 칸 */
function Picks<T extends string>({
  options,
  value,
  onPick,
  img,
  cols,
  crop,
}: {
  options: { id: T; label: string }[]
  value: T
  onPick: (v: T) => void
  img?: (id: T) => string | undefined
  cols: number
  /** 그림에서 보여줄 부분의 위쪽 (원본 px). 세로 112px만큼 보여요 */
  crop?: (id: T) => number
}) {
  return (
    <div className={css({ display: 'grid', gap: '1.5' })} style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
      {options.map((o) => {
        const on = o.id === value
        const src = img?.(o.id)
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
              justifyContent: 'center',
              gap: '0.5',
              minHeight: '38px',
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
            {img &&
              (src && crop ? (
                <span
                  aria-hidden
                  className={thumb}
                  style={{
                    aspectRatio: '1.15',
                    backgroundImage: `url(${src})`,
                    backgroundRepeat: 'no-repeat',
                    backgroundSize: 'auto 236%',
                    backgroundPosition: `50% ${(crop(o.id) / (264 - 112)) * 100}%`,
                  }}
                />
              ) : src ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={src} alt="" className={thumb} />
              ) : (
                <span aria-hidden className={thumb} style={{ color: C.muted, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  ⊘
                </span>
              ))}
            {o.label}
          </button>
        )
      })}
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
