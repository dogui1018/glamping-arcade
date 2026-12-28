'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { css } from 'styled-system/css'
import { FullscreenButton, IconButton, toast } from '@/components/ui'
import { RotateOverlay } from '@/components/game/RotateOverlay'
import {
  BAGS,
  BOTTOMS,
  EARS,
  GENDER_ID,
  GLASSES,
  HATS,
  NECKS,
  PALETTE,
  TOPS,
  defaultLook,
  isPartyId,
  normalizeLook,
  firstLook,
  genderOf,
  headsFor,
  randomLook,
  type ColorId,
  type Look,
  type Gender,
  type Slot,
} from '@/characters/look'
import type { Crop } from '@/three/portrait'
import { useSession, useSessionHydrated } from '@/stores/session'
import { QUESTS, refreshQuests } from '@/quest/quests'
import { CATCH } from '@/game/fishing'
import { dexCount, refreshFish, useFish } from '@/quest/fish'
import { useProgress } from '@/quest/useProgress'
import { askLater, choosePin, flushPin, loadPeople, needsPin, notePin, type Person } from '@/room/account'
import { NewPin } from './PinPad'
import { ResumeList } from './ResumeList'
import { PartyStage } from './PartyStage'
import { Portrait } from './Portrait'

/**
 * H-03 캐릭터 꾸미기.
 * 왼쪽 무대에 내 3D 캐릭터가 서 있어요. 남자/여자를 고르고, 오른쪽에서 머리·모자·옷·가방과 색을 바꿔요.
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

type Tab = 'head' | 'hat' | 'face' | 'top' | 'bottom' | 'bag'
const TABS: { id: Tab; label: string }[] = [
  { id: 'head', label: '머리' },
  { id: 'hat', label: '모자' },
  { id: 'face', label: '안경·귀걸이' },
  { id: 'top', label: '상의' },
  { id: 'bottom', label: '하의' },
  { id: 'bag', label: '가방·목걸이' },
]

function PartyEditor({ code }: { code: string }) {
  const router = useRouter()
  const saved = useSession((s) => s.profile)
  const setProfile = useSession((s) => s.setProfile)
  // 캠핑장에 있다가 꾸미러 온 거면 뒤로 가기는 캠핑장으로
  const joined = useSession((s) => !!s.rooms[code] && !!s.profile?.nickname && isPartyId(s.profile.character))
  const [gender, setGender] = useState<Gender>(isPartyId(saved?.character) ? genderOf(saved.character) : '남')
  // 남자와 여자 모습을 따로 기억해서, 바꿨다가 돌아와도 꾸민 게 남아 있어요
  const [looks, setLooks] = useState<Record<Gender, Look>>(() => {
    const all = { 남: firstLook('남'), 여: firstLook('여') }
    if (saved && isPartyId(saved.character)) all[genderOf(saved.character)] = normalizeLook(saved.character, saved.look)
    return all
  })
  const [nickname, setNickname] = useState(saved?.nickname ?? '')
  const [tab, setTab] = useState<Tab>('head')
  const look = looks[gender]
  const myName = nickname.trim()
  // 퀘스트 선물은 주머니를 채워야 열려요
  const progress = useProgress(code)
  const dex = useFish((s) => dexCount(s.dex))
  useEffect(() => {
    void refreshQuests(code)
    void refreshFish(code)
  }, [code])
  const locks: Record<string, string | undefined> = {
    ...Object.fromEntries(
      (
        [
          ['camera', 'photo'],
          ['crown', 'game'],
          ['ram', 'bless'],
        ] as const
      ).map(([item, id]) => [item, progress[id].done ? undefined : `퀘스트 선물이에요: ${QUESTS.find((q) => q.id === id)!.todo}`]),
    ),
    fish: dex === CATCH.length ? undefined : `낚시 도감을 다 채우면 받아요 (${dex}/${CATCH.length})`,
  }
  const update = (patch: Partial<Look>) => setLooks((l) => ({ ...l, [gender]: { ...l[gender], ...patch } }))
  const color = (slot: Slot, label: string) => <Swatches label={label} value={look.colors[slot]} onChange={(v) => update({ colors: { ...look.colors, [slot]: v } })} />

  // 이 방에 온 적 있는 친구들. 처음 온 휴대폰이면 먼저 물어봐요
  const [people, setPeople] = useState<Person[]>([])
  const [panel, setPanel] = useState<'none' | 'resume' | 'pin' | 'change'>('none')
  const myId = useSession((s) => s.rooms[code]?.memberId)
  useEffect(() => {
    let live = true
    loadPeople(code)
      .then((list) => {
        if (!live) return
        setPeople(list)
        const me = list.find((p) => p.id === useSession.getState().rooms[code]?.memberId)
        if (me) notePin(code, me.has_pin)
        if (list.length && !useSession.getState().rooms[code]) setPanel((p) => (p === 'none' ? 'resume' : p))
      })
      .catch((e) => console.warn('친구 목록을 못 불러왔어요', e))
    return () => {
      live = false
    }
  }, [code])
  const others = people.filter((p) => p.id !== myId)
  const enter = () => {
    // 이 화면은 캠핑장에 가 있는 동안에도 그대로 남아 있어요. 닫지 않으면 돌아왔을 때 창이 또 떠요
    setPanel('none')
    setProfile({ nickname: nickname.trim(), character: GENDER_ID[gender], look })
    router.push(`/r/${code}`)
  }

  const confirm = () => {
    if (!nickname.trim()) {
      toast('이름을 적어주세요!', 'danger')
      return
    }
    if (needsPin(code)) return setPanel('pin')
    enter()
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
        <IconButton icon="back" label={joined ? '캠핑장으로 돌아가기' : '처음으로'} size={34} onClick={() => router.push(joined ? `/r/${code}` : '/')} />
        <h1 className={css({ fontFamily: 'title', fontSize: '22px', lineHeight: '28px' })}>캐릭터 꾸미기</h1>
        <span className={css({ fontSize: '12px', marginLeft: '2' })} style={{ color: C.muted }}>
          ROOM {code}
        </span>
        <span className={css({ flex: 1 })} />
        {others.length > 0 && (
          <button type="button" onClick={() => setPanel('resume')} className={smallBtn} style={{ background: C.high, color: C.text, border: `1px solid ${C.outline}` }}>
            이어서 하기
          </button>
        )}
        {joined && (
          <button type="button" onClick={() => setPanel('change')} className={smallBtn} style={{ background: C.high, color: C.text, border: `1px solid ${C.outline}` }}>
            내 번호
          </button>
        )}
        <button type="button" onClick={() => update(randomLook(gender))} className={smallBtn} style={{ background: C.primary, color: C.onPrimary, border: `1px solid #D1BCFF` }}>
          ✦ 랜덤
        </button>
        <FullscreenButton style={{ height: 30 }} />
      </header>

      <div className={css({ flex: 1, minHeight: 0, display: 'grid', gridTemplateColumns: '0.8fr 1.2fr', gap: '3' })}>
        {/* 왼쪽: 고른 캐릭터 = 나 */}
        <section className={css({ display: 'flex', flexDirection: 'column', gap: '2', minHeight: 0 })}>
          <div
            className={css({ position: 'relative', flex: 1, minHeight: 0, borderRadius: '16px', overflow: 'hidden' })}
            style={{ border: `2px solid ${C.accent}`, background: 'radial-gradient(ellipse 75% 60% at 50% 60%, #6C5CA8, #2B2458 70%, #191440)' }}
          >
            <PartyStage look={look} name={myName || '내 캐릭터'} />
            <div className={css({ position: 'absolute', top: '2', left: '2', display: 'flex', alignItems: 'center', gap: '1', pointerEvents: 'none' })}>
              <span className={css({ fontFamily: 'title', fontSize: '15px', paddingInline: '2', borderRadius: '8px' })} style={{ background: C.accent, color: C.onAccent }}>
                나
              </span>
              <span className={css({ fontWeight: 700, fontSize: '15px', textShadow: '0 1px 3px #000' })}>{myName}</span>
            </div>
          </div>

          <div role="radiogroup" aria-label="남자 여자 고르기" className={css({ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' })}>
            {(['남', '여'] as const).map((g) => {
              const on = g === gender
              return (
                <button
                  key={g}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => setGender(g)}
                  className={css({
                    height: '50px',
                    borderRadius: '14px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px',
                    fontFamily: 'title',
                    fontSize: '16px',
                    transition: 'transform 120ms ease-out',
                    _active: { transform: 'scale(0.97)' },
                  })}
                  style={
                    on ? { background: C.accent, color: C.onAccent, border: `2px solid ${C.accent}` } : { background: C.box, color: C.muted, border: `2px solid ${C.outline}` }
                  }
                >
                  <Portrait look={looks[g]} crop="head" className={css({ height: '42px', width: '42px' })} />
                  {g}자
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
              placeholder="친구들에게 보일 이름"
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
            <button
              type="button"
              onClick={() => update(defaultLook(GENDER_ID[gender]))}
              className={smallBtn}
              style={{ background: C.high, border: `1px solid ${C.outline}`, color: C.text }}
            >
              초기화
            </button>
          </div>

          <div
            role="tablist"
            aria-label="꾸미기 항목"
            className={css({ display: 'grid', gridTemplateColumns: '0.8fr 0.8fr 1.5fr 0.8fr 0.8fr 1.4fr', gap: '1', padding: '1', borderRadius: '14px' })}
            style={{ background: C.low, border: `1px solid ${C.outline}` }}
          >
            {TABS.map((t) => (
              <button
                key={t.id}
                role="tab"
                type="button"
                aria-selected={tab === t.id}
                onClick={() => setTab(t.id)}
                className={css({
                  paddingBlock: '6px',
                  borderRadius: '10px',
                  whiteSpace: 'nowrap',
                  fontWeight: 700,
                  fontSize: '13px',
                  cursor: 'pointer',
                  transition: 'background 120ms ease-out',
                })}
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
                <Picks
                  label="머리 모양"
                  options={headsFor(gender)}
                  value={look.head}
                  onPick={(head) => update({ head })}
                  look={(v) => ({ ...look, head: v, hat: 'none' })}
                  crop="head"
                  cols={4}
                />
                {color('hair', '머리 색')}
              </>
            )}
            {tab === 'hat' && (
              <>
                <Picks label="모자" options={HATS} value={look.hat} onPick={(hat) => update({ hat })} look={(v) => ({ ...look, hat: v })} crop="head" cols={4} locks={locks} />
                {look.hat !== 'none' && color('hat', '모자 색')}
                {HAT2[look.hat] && color('hat2', HAT2[look.hat]!)}
              </>
            )}
            {tab === 'face' && (
              <>
                <Picks label="안경" options={GLASSES} value={look.glasses} onPick={(glasses) => update({ glasses })} look={(v) => ({ ...look, glasses: v })} crop="face" cols={4} />
                {look.glasses !== 'none' && color('frame', look.glasses === 'driver' ? '선글라스 테 색' : look.glasses === 'year' ? '안경 색' : '안경테 색')}
                {look.glasses !== 'none' && look.glasses !== 'year' && color('lens', '렌즈 색')}
                <Picks label="귀걸이" options={EARS} value={look.ear} onPick={(ear) => update({ ear })} look={(v) => ({ ...look, ear: v })} crop="ear" cols={4} />
                {look.ear !== 'none' && color('ear', '귀걸이 색')}
              </>
            )}
            {tab === 'top' && (
              <>
                <Picks label="상의" options={TOPS} value={look.top} onPick={(top) => update({ top })} look={(v) => ({ ...look, top: v, bag: 'none' })} crop="top" cols={3} />
                {color('top', TOP1[look.top] ?? '상의 색')}
                {TOP2[look.top] && color('top2', `${TOP2[look.top]} 색`)}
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
                {color('bottom', look.bottom === 'elfa' ? '양말 색' : look.bottom === 'witch' ? '스타킹 색' : '바지 색')}
                {color('shoes', '신발 색')}
              </>
            )}
            {tab === 'bag' && (
              <>
                <Picks label="가방" options={BAGS} value={look.bag} onPick={(bag) => update({ bag })} look={(v) => ({ ...look, bag: v })} crop="back" cols={4} />
                {look.bag !== 'none' && color('bag', look.bag === 'guitar' ? '기타 색' : look.bag === 'bear' ? '곰 색' : '가방 색')}
                <Picks
                  label="목도리와 목걸이"
                  options={NECKS}
                  value={look.neck}
                  onPick={(neck) => update({ neck })}
                  look={(v) => ({ ...look, neck: v })}
                  crop="top"
                  cols={4}
                  locks={locks}
                />
                {look.neck === 'scarf' && color('neck', '목도리 색')}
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
            {joined ? '이 모습으로 캠핑장 돌아가기' : '이 모습으로 입장하기'}
          </button>
        </section>
      </div>
      {panel === 'resume' && (
        <ResumeList
          code={code}
          people={others}
          first={!joined}
          onClose={() => setPanel('none')}
          onResumed={() => {
            setPanel('none')
            router.push(`/r/${code}`)
          }}
        />
      )}
      {panel === 'pin' && (
        <NewPin
          onDone={(pin) => {
            choosePin(code, pin)
            enter()
          }}
          onLater={() => {
            askLater(code)
            enter()
          }}
        />
      )}
      {panel === 'change' && (
        <NewPin
          change
          onDone={(pin) => {
            choosePin(code, pin)
            // 여기서는 방에 연결되어 있지 않아서 바로 보내 봐요. 안 되면 캠핑장에서 다시 보내요
            void flushPin(code)
            toast('내 번호를 정했어요', 'success')
            setPanel('none')
          }}
          onLater={() => setPanel('none')}
        />
      )}
      <RotateOverlay />
    </main>
  )
}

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
  locks = {},
}: {
  label: string
  options: { id: T; label: string }[]
  value: T
  onPick: (v: T) => void
  look: (id: T) => Look
  crop: Crop
  cols: number
  /** 아직 못 쓰는 것과 여는 방법 */
  locks?: Record<string, string | undefined>
}) {
  return (
    <Field label={label}>
      <div className={css({ display: 'grid', gap: '6px' })} style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
        {options.map((o) => {
          const on = o.id === value
          const lock = on ? undefined : locks[o.id]
          return (
            <button
              key={o.id}
              type="button"
              aria-pressed={on}
              onClick={() => (lock ? toast(lock, 'info') : onPick(o.id))}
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
                <span style={lock ? { filter: 'grayscale(0.9) brightness(0.55)' } : undefined}>
                  <Portrait look={look(o.id)} crop={crop} className={thumb} />
                </span>
              </span>
              {lock ? <span className={css({ opacity: 0.65 })}>{o.label} (잠김)</span> : o.label}
            </button>
          )
        })}
      </div>
    </Field>
  )
}

/** 모자마다 따로 바꿀 수 있는 부분 */
const HAT2: Partial<Record<Look['hat'], string>> = {
  jun: '챙 색',
  mina: '챙 색',
  hiker: '뒤쪽 색',
  elfa: '털 색',
  witch: '띠 색',
  beanie: '접힌 단 색',
  trapper: '털 색',
  gat: '갓끈 색',
}

/** 상의마다 따로 바꿀 수 있는 포인트 부분 */
const TOP1: Partial<Record<Look['top'], string>> = { knit: '바탕 색', hanbok: '저고리 색', durumagi: '두루마기 색' }
const TOP2: Partial<Record<Look['top'], string>> = {
  mina: '소매와 티셔츠',
  jun: '소매 띠와 밑단',
  hiker: '줄무늬',
  elfa: '깃과 소매 끝',
  witch: '치마',
  knit: '무늬',
  hanbok: '치마와 고름',
  durumagi: '깃과 고름',
}

/** 색 고르기: 원래 색과 견본. 고른 부위만 바뀌어요 */
function Swatches({ label, value, onChange }: { label: string; value: ColorId; onChange: (v: ColorId) => void }) {
  const dot = css({
    width: '30px',
    height: '30px',
    borderRadius: '50%',
    cursor: 'pointer',
    flexShrink: 0,
    transition: 'transform 120ms ease-out',
    _active: { transform: 'scale(0.9)' },
  })
  return (
    <Field label={`${label}: ${value ? PALETTE[value].label : '원래 색'}`}>
      <div role="radiogroup" aria-label={label} className={css({ display: 'flex', flexWrap: 'wrap', gap: '7px', alignItems: 'center' })}>
        <button
          type="button"
          role="radio"
          aria-checked={!value}
          onClick={() => onChange('')}
          className={css({ height: '30px', paddingInline: '10px', borderRadius: '15px', fontSize: '12px', fontWeight: 700, cursor: 'pointer' })}
          style={value ? { background: C.high, color: C.text, border: `2px solid ${C.outline}` } : { background: C.accent, color: C.onAccent, border: `2px solid #fff` }}
        >
          원래 색
        </button>
        {(Object.keys(PALETTE) as (keyof typeof PALETTE)[]).map((id) => (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={value === id}
            aria-label={PALETTE[id].label}
            title={PALETTE[id].label}
            onClick={() => onChange(id)}
            className={dot}
            style={{
              background: PALETTE[id].hex,
              border: value === id ? '3px solid #fff' : '2px solid rgba(255,255,255,0.25)',
              boxShadow: value === id ? `0 0 0 2px ${C.accent}` : 'none',
            }}
          />
        ))}
      </div>
    </Field>
  )
}
