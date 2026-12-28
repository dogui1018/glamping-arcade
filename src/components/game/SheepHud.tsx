'use client'

import { useEffect, useState } from 'react'
import { css, cx } from 'styled-system/css'
import { isPartyId, normalizeLook } from '@/characters/look'
import { Portrait } from '@/components/party/Portrait'
import { PixelButton, PixelTextarea, frameStyle, toast } from '@/components/ui'
import { gameStore } from '@/game/store'
import { sfx } from '@/game/sound'
import { FULL, INTRO, QUESTS, SHEEP, allDone, useQuest, writeBlessing } from '@/quest/quests'
import { useProgress } from '@/quest/useProgress'
import { useRoom } from '@/room/room'
import { useSession } from '@/stores/session'
import { FortuneHud } from './Activities'
import { PlaceHud } from './PlaceHud'

const introKey = (code: string) => `glamping-intro-${code}`
export const sawIntro = (code: string) => {
  try {
    return !!localStorage.getItem(introKey(code))
  } catch {
    return true
  }
}

/** 붉은 양 동상: 복순이와 이야기하고, 퀘스트를 보고, 덕담을 쓰고, 운세를 봐요 */
export function SheepHud({ code, seed }: { code: string; seed: string }) {
  const [mode, setMode] = useState<'intro' | 'talk' | 'bless' | 'luck'>(() => (sawIntro(code) ? 'talk' : 'intro'))
  const [line, setLine] = useState(0)
  const progress = useProgress(code)
  const ended = useRoom((s) => s.status?.open ?? false)

  if (mode === 'luck') return <FortuneHud seed={seed} onBack={() => setMode('talk')} />
  if (mode === 'bless') return <BlessHud code={code} onBack={() => setMode('talk')} />
  if (mode === 'intro') {
    const next = () => {
      sfx.pop()
      if (line < INTRO.length - 1) return setLine(line + 1)
      try {
        localStorage.setItem(introKey(code), '1')
      } catch {}
      setMode('talk')
    }
    return (
      <PlaceHud status={`${SHEEP}의 복주머니 세 개`} hot onPress={next} body={<Speech text={INTRO[line]} />}>
        <PixelButton onClick={next}>{line < INTRO.length - 1 ? '다음' : '좋아, 같이 하자!'}</PixelButton>
      </PlaceHud>
    )
  }

  const left = QUESTS.filter((q) => !progress[q.id].done)
  const say = ended
    ? '엔딩이 열렸어! 새해 광장에서 다 같이 영화를 보자.'
    : !left.length
      ? FULL
      : left.length === 3 && !QUESTS.some((q) => progress[q.id].n)
        ? '어디부터 할래? 순서는 마음대로야!'
        : left.length === 1
          ? `이제 ${left[0].pouch} 하나만 남았어!`
          : `잘하고 있어! 주머니가 ${left.length}개 남았어.`
  return (
    <PlaceHud
      status={`${SHEEP}의 복주머니 세 개`}
      hot={allDone(progress)}
      body={
        <>
          <Speech text={say} />
          <QuestCards code={code} />
        </>
      }
    >
      <PixelButton variant="secondary" onClick={() => setMode('luck')}>
        운세 보기
      </PixelButton>
      {!ended && (
        <PixelButton
          onClick={() => {
            sfx.open()
            setMode('bless')
          }}
        >
          덕담 쓰기
        </PixelButton>
      )}
    </PlaceHud>
  )
}

/** 복순이의 말풍선 */
function Speech({ text }: { text: string }) {
  return (
    <div
      aria-live="polite"
      style={{ left: 'calc(16px + env(safe-area-inset-left))' }}
      className={css({
        position: 'absolute',
        bottom: 'calc(18px + env(safe-area-inset-bottom))',
        width: 'min(400px, 46vw)',
        bg: '#FFFAF0',
        color: '#46281a',
        borderRadius: '18px',
        border: '3px solid #C4343A',
        padding: '10px 16px 12px',
        boxShadow: '0 8px 24px rgba(20,10,4,0.4)',
        _before: { content: '""', position: 'absolute', top: '-15px', left: '64px', borderInline: '11px solid transparent', borderBottom: '14px solid #C4343A' },
      })}
    >
      <strong className={css({ fontFamily: 'title', color: '#C4343A', fontSize: '14px' })}>{SHEEP}</strong>
      <p className={css({ fontSize: '15px', lineHeight: 1.5 })}>{text}</p>
    </div>
  )
}

/** 주머니 세 개의 진행 */
export function QuestCards({ code }: { code: string }) {
  const progress = useProgress(code)
  return (
    <ul
      style={{ right: 'calc(16px + env(safe-area-inset-right))' }}
      className={css({ position: 'absolute', top: '62px', width: 'min(310px, 42vw)', display: 'flex', flexDirection: 'column', gap: '7px', listStyle: 'none' })}
    >
      {QUESTS.map((q) => {
        const p = progress[q.id]
        return (
          <li key={q.id} style={frameStyle('dialog')} className={css({ padding: '8px 12px', color: 'cream' })}>
            <div className={css({ display: 'flex', alignItems: 'center', gap: '8px' })}>
              <Pouch color={q.color} full={p.n / p.goal} />
              <div className={css({ flex: 1, minWidth: 0 })}>
                <p className={css({ fontSize: '14px', fontWeight: 700 })}>{q.id === 'bless' ? `친구 ${p.goal}명에게 덕담 쓰기` : q.todo}</p>
                <p className={css({ fontSize: '11px', color: 'fg.muted' })}>{p.done ? `받은 선물: ${q.reward}` : `${q.where} · 선물: ${q.reward}`}</p>
              </div>
              <strong className={css({ fontFamily: 'title', fontSize: '15px', whiteSpace: 'nowrap' })} style={{ color: p.done ? '#FFC55C' : undefined }}>
                {p.done ? '완료!' : `${p.n}/${p.goal}`}
              </strong>
            </div>
          </li>
        )
      })}
    </ul>
  )
}

/** 채운 만큼 차오르는 복주머니 그림 */
export function Pouch({ color, full, size = 30, plain }: { color: string; full: number; size?: number; /** 가운데 금 단추를 빼요 (숫자를 적을 때) */ plain?: boolean }) {
  const y = 28 - Math.min(1, full) * 19
  const body = 'M10 10 C4 13 2 19 3 24 C4 28 8 29 15 29 C22 29 26 28 27 24 C28 19 26 13 20 10 Z'
  const id = `pouch${color.slice(1)}`
  return (
    <svg width={size} height={size} viewBox="0 0 30 30" aria-hidden className={css({ flexShrink: 0 })}>
      <clipPath id={id}>
        <rect x="0" y={y} width="30" height="30" />
      </clipPath>
      <path d={body} fill="#5a4030" />
      <path d={body} fill={color} opacity="0.42" />
      <path d={body} fill={color} clipPath={`url(#${id})`} />
      <path d="M9 3 L12 6 L15 3 L18 6 L21 3 L19.5 9.5 L10.5 9.5 Z" fill={color} opacity={full >= 1 ? 1 : 0.75} />
      <path d={body} fill="none" stroke="#ffe9b8" strokeWidth="1.4" />
      <rect x="9" y="8.4" width="12" height="2.6" rx="1.3" fill="#ffcf4a" />
      {!plain && <circle cx="15" cy="19.5" r="3.4" fill="#ffcf4a" opacity={full >= 1 ? 1 : 0.55} />}
    </svg>
  )
}

/** 덕담 쓰기: 친구를 고르고 한 마디. 엔딩 전에는 받는 친구도 못 봐요 */
function BlessHud({ code, onBack }: { code: string; onBack: () => void }) {
  const myId = useSession((s) => s.rooms[code]?.memberId)
  const members = useRoom((s) => s.status?.members)
  const wrote = useQuest((s) => s.wrote)
  const friends = (members ?? []).filter((m) => m.id !== myId)
  const [to, setTo] = useState<string | null>(null)
  const [body, setBody] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => () => void import('@/three/portrait').then((p) => p.closeStudio()), [])
  const who = friends.find((f) => f.id === to)
  useEffect(() => {
    if (!to && friends.length) {
      const first = friends.find((f) => !wrote[f.id]) ?? friends[0]
      // 아직 안 쓴 친구를 먼저 골라 둬요
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setTo(first.id)
      setBody(wrote[first.id] ?? '')
    }
  }, [friends, to, wrote])
  const seal = async () => {
    if (!who || !body.trim() || busy) return
    setBusy(true)
    try {
      await writeBlessing(code, who.id, body.trim())
      gameStore.setState((s) => ({ questTick: s.questTick + 1 }))
      sfx.seal()
      toast(`${who.nickname}님에게 쓴 덕담을 봉인했어요`, 'success')
      const next = friends.find((f) => f.id !== who.id && !wrote[f.id])
      if (next) {
        setTo(next.id)
        setBody('')
      }
    } catch (e) {
      console.error(e)
      toast('봉인하지 못했어요. 연결을 확인하고 다시 해주세요', 'danger')
    }
    setBusy(false)
  }
  return (
    <PlaceHud
      status="덕담은 엔딩 영화에서 손글씨로 열려요"
      onBack={onBack}
      body={
        <section
          aria-label="덕담 쓰기"
          style={{ ...frameStyle('dialog'), right: 'calc(14px + env(safe-area-inset-right))' }}
          className={cx(
            'typing-top',
            css({
              position: 'absolute',
              top: '62px',
              bottom: 'calc(14px + env(safe-area-inset-bottom))',
              width: 'min(440px, 54vw)',
              maxHeight: '420px',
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
          {!friends.length ? (
            <p className={css({ margin: 'auto', color: 'fg.muted', fontSize: '15px', textAlign: 'center' })}>아직 친구가 없어요. 친구가 들어오면 덕담을 쓸 수 있어요.</p>
          ) : (
            <>
              <div role="radiogroup" aria-label="누구에게" className={cx('typing-hide', css({ display: 'flex', gap: '8px', overflowX: 'auto', flexShrink: 0 }))}>
                {friends.map((f) => {
                  const on = f.id === to
                  return (
                    <button
                      key={f.id}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      onClick={() => {
                        setTo(f.id)
                        setBody(wrote[f.id] ?? '')
                      }}
                      className={css({ width: '76px', flexShrink: 0, borderRadius: '12px', padding: '4px', cursor: 'pointer', textAlign: 'center' })}
                      style={
                        on
                          ? { background: '#FFB86B', color: '#3A2208', border: '2px solid #FFB86B' }
                          : { background: 'rgba(168,112,64,0.35)', border: '2px solid rgba(226,186,126,0.6)' }
                      }
                    >
                      <Portrait
                        look={normalizeLook(isPartyId(f.character) ? f.character : 'p1', f.look)}
                        crop="head"
                        className={css({ height: '42px', width: '42px', marginInline: 'auto', display: 'block' })}
                      />
                      <span className={css({ display: 'block', fontSize: '12px', fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' })}>
                        {f.nickname}
                      </span>
                      <span className={css({ display: 'block', fontSize: '10px', opacity: 0.85 })}>{wrote[f.id] ? '봉인함' : '아직'}</span>
                    </button>
                  )
                })}
              </div>
              <div className={css({ flex: 1, minHeight: 0, '& textarea': { fontFamily: 'hand', fontSize: '22px !important', lineHeight: 1.3 } })}>
                <PixelTextarea
                  label={`${who?.nickname ?? ''}에게`}
                  placeholder="올해는 꼭 하고 싶은 일 다 이루길!"
                  maxLength={60}
                  rows={2}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                />
              </div>
              <PixelButton disabled={!body.trim() || busy || wrote[to ?? ''] === body.trim()} onClick={seal}>
                {busy ? '봉인하는 중…' : wrote[to ?? ''] ? '고쳐서 다시 봉인하기' : '덕담 봉인하기'}
              </PixelButton>
            </>
          )}
        </section>
      }
    />
  )
}
