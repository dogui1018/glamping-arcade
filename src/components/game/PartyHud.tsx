'use client'

import { useEffect, useRef, useState } from 'react'
import { css } from 'styled-system/css'
import { Icon, PixelButton, frameStyle } from '@/components/ui'
import { gameStore, useGameStore } from '@/game/store'
import { sfx } from '@/game/sound'
import { pensOf, addBot, dropPlayer, inGame, isHost, join, leaveGame, openGame, pickGame, send, start, targets, useParty, type PartyState } from '@/party/engine'
import { COUNT_TIME, GAMES, PEEK_TIME, RACE_GOAL, SPIN_TIME, eul, gameInfo, type GameId } from '@/party/games'
import { spendPass, useFish } from '@/quest/fish'
import { PenaltyPanel } from './PenaltyPanel'
import { BIG, PlaceHud } from './PlaceHud'

/** 화면이 스스로 다시 그려지게 하는 시계 (초) */
function useAge(from: number, live: boolean) {
  const [age, setAge] = useState(0)
  useEffect(() => {
    const tick = () => setAge((performance.now() - from) / 1000)
    const first = setTimeout(tick, 0)
    const id = live ? setInterval(tick, 80) : undefined
    return () => {
      clearTimeout(first)
      clearInterval(id)
    }
  }, [from, live])
  return age
}

const names = (s: PartyState, ids: string[]) => ids.map((id) => s.players.find((p) => p.id === id)?.name ?? '').join(', ')

/** S-04 레트로 TV: 게임 고르기 → 모이기 → 하기 → 벌칙 */
export function PartyHud({ code }: { code: string }) {
  const s = useParty((p) => p.state)
  const mine = useParty(inGame)
  const host = useParty(isHost)
  const back = () => {
    if (mine) leaveGame()
    gameStore.getState().pressB()
  }
  if (!s) return <Menu status="무슨 게임을 할까요? 친구들에게 초대가 가요" onPick={openGame} onBack={back} />
  if (!mine)
    return (
      <PlaceHud status={`${names(s, [s.host])}님이 ${eul(gameInfo(s.game).name)} 열었어요!`} hot onPress={join} onBack={back}>
        <PixelButton className={BIG} onClick={join}>
          참가하기
        </PixelButton>
      </PlaceHud>
    )
  if (s.phase === 'lobby') return <Lobby s={s} host={host} onBack={back} />
  return <Round key={s.gid + s.game} code={code} s={s} host={host} onBack={back} />
}

function Menu({ status, onPick, onBack }: { status: string; onPick: (g: GameId) => void; onBack: () => void }) {
  const [editing, setEditing] = useState(false)
  if (editing) return <Editing onClose={() => setEditing(false)} />
  return (
    <PlaceHud
      status={status}
      onBack={onBack}
      body={
        <ul
          className={css({
            position: 'absolute',
            left: '50%',
            top: '50%',
            transform: 'translate(-50%, -50%)',
            width: 'min(760px, 92vw)',
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: '10px',
            listStyle: 'none',
          })}
        >
          {GAMES.map((g) => (
            <li key={g.id}>
              <button
                type="button"
                onClick={() => onPick(g.id)}
                style={frameStyle('dialog')}
                className={css({
                  width: '100%',
                  height: '100%',
                  display: 'grid',
                  gridTemplateColumns: 'auto 1fr',
                  columnGap: '10px',
                  alignItems: 'center',
                  textAlign: 'left',
                  padding: '10px 14px',
                  cursor: 'pointer',
                  color: 'cream',
                  _active: { transform: 'scale(0.97)' },
                })}
              >
                <span className={css({ gridRow: 'span 2' })}>
                  <Icon name={g.icon} size={42} />
                </span>
                <strong className={css({ fontFamily: 'title', fontSize: '18px', color: 'spark', fontWeight: 400 })}>{g.name}</strong>
                <span className={css({ fontSize: '12px', lineHeight: 1.4, color: 'fg.muted', '@media (max-height: 340px)': { display: 'none' } })}>{g.how}</span>
              </button>
            </li>
          ))}
        </ul>
      }
    >
      <PixelButton variant="secondary" className={small} onClick={() => setEditing(true)}>
        벌칙 정하기
      </PixelButton>
    </PlaceHud>
  )
}

/** 벌칙을 적는 동안에는 뒤의 버튼을 치워요 */
function Editing({ onClose }: { onClose: () => void }) {
  return <PlaceHud status="" onBack={onClose} body={<PenaltyPanel onClose={onClose} />} />
}

function Lobby({ s, host, onBack }: { s: PartyState; host: boolean; onBack: () => void }) {
  const [picking, setPicking] = useState(false)
  const [editing, setEditing] = useState(false)
  const g = gameInfo(s.game)
  const bots = s.players.filter((p) => p.bot).length
  const enough = s.players.length > 1
  if (editing) return <Editing onClose={() => setEditing(false)} />
  if (picking)
    return (
      <Menu
        status="어떤 게임으로 바꿀까요?"
        onBack={() => setPicking(false)}
        onPick={(id) => {
          pickGame(id)
          setPicking(false)
        }}
      />
    )
  return (
    <PlaceHud
      status={enough ? `${s.players.length}명이 모였어요!${host ? ' 이름 옆 ✕로 뺄 수 있어요' : ''}` : '친구들을 기다리는 중… 혼자면 로봇을 넣어 보세요'}
      onBack={onBack}
      onPress={host && enough ? start : undefined}
      body={
        <div
          style={{ ...frameStyle('bubble'), left: 'calc(18px + env(safe-area-inset-left))' }}
          className={css({
            position: 'absolute',
            bottom: 'calc(18px + env(safe-area-inset-bottom))',
            maxWidth: 'min(400px, 44vw)',
            paddingInline: '16px',
            paddingBlock: '10px',
            borderRadius: '18px !important',
            color: 'cream',
          })}
        >
          <strong className={css({ display: 'flex', alignItems: 'center', gap: '8px', fontFamily: 'title', fontSize: '18px', color: 'spark', fontWeight: 400 })}>
            <Icon name={g.icon} size={26} /> {g.name}
          </strong>
          <p className={css({ fontSize: '14px', lineHeight: 1.5 })}>{g.how}</p>
          <ul aria-label="참가한 사람" className={css({ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '8px', listStyle: 'none' })}>
            {s.players.map((p) => (
              <li
                key={p.id}
                className={css({
                  display: 'flex',
                  alignItems: 'center',
                  height: '34px',
                  borderRadius: '17px',
                  paddingLeft: '12px',
                  bg: 'rgba(168,112,64,0.45)',
                  fontSize: '14px',
                  fontWeight: 700,
                })}
                style={{ paddingRight: host && p.id !== s.host ? 0 : 12 }}
              >
                {p.name}
                {host && p.id !== s.host && (
                  <button
                    type="button"
                    aria-label={`${p.name} 빼기`}
                    onClick={() => dropPlayer(p.id)}
                    className={css({ width: '36px', height: '34px', cursor: 'pointer', color: '#FFB8B0', fontSize: '15px' })}
                  >
                    ✕
                  </button>
                )}
              </li>
            ))}
          </ul>
        </div>
      }
    >
      {host ? (
        <>
          <div className={css({ display: 'flex', flexDirection: 'column', gap: '6px' })}>
            <PixelButton variant="secondary" className={small} onClick={() => setEditing(true)}>
              벌칙 정하기
            </PixelButton>
            <PixelButton variant="secondary" className={small} onClick={() => setPicking(true)}>
              게임 바꾸기
            </PixelButton>
            <PixelButton variant="secondary" className={small} disabled={bots >= 3} onClick={addBot}>
              로봇 넣기
            </PixelButton>
          </div>
          <PixelButton className={BIG} disabled={!enough} onClick={start}>
            시작!
          </PixelButton>
        </>
      ) : (
        <>
          <PixelButton variant="secondary" className={small} onClick={() => setEditing(true)}>
            벌칙 정하기
          </PixelButton>
          <span style={frameStyle('bubble')} className={css({ paddingInline: '14px', paddingBlock: '7px', fontFamily: 'title', color: 'cream', fontSize: '16px' })}>
            방장이 곧 시작해요
          </span>
        </>
      )}
    </PlaceHud>
  )
}
const small = css({ fontSize: '14px', minHeight: '36px', paddingBlock: '4px' })

function Round({ code, s, host, onBack }: { code: string; s: PartyState; host: boolean; onBack: () => void }) {
  const me = useParty((p) => p.me!.id)
  const passes = useFish((f) => f.passes)
  const phaseAt = useParty((p) => p.phaseAt)
  const taps = useParty((p) => p.taps)
  const age = useAge(phaseAt, s.phase !== 'over')
  const { d, game } = s
  const myTurn = s.phase === 'play' && d.turn === me

  // 양 달리기: 누른 횟수를 모아서 조금씩 보내요
  const count = useRef(0)
  const sent = useRef(0)
  useEffect(() => {
    if (game !== 'race' || s.phase !== 'play') return
    count.current = sent.current = 0
    const flush = () => {
      if (count.current === sent.current) return
      sent.current = count.current
      send({ taps: Math.min(RACE_GOAL, count.current) })
    }
    const id = setInterval(flush, 300)
    return () => clearInterval(id)
  }, [game, s.phase])

  const act = () => {
    if (s.phase === 'over') return canWheel ? send({ wheel: true }) : undefined
    if (s.phase === 'wheel') return host && age > SPIN_TIME ? start() : undefined
    if (s.phase !== 'play') return
    if (game === 'bottle' && myTurn && !d.target) send({ spin: true })
    if (game === 'nunchi' && !d.taken!.includes(me)) send({ num: d.taken!.length + 1 })
    if (game === 'ten' && !d.done!.includes(me)) {
      sfx.drum()
      send({ ms: performance.now() - phaseAt })
    }
    if (game === 'race' && count.current < RACE_GOAL) {
      count.current++
      if (count.current === RACE_GOAL) send({ taps: RACE_GOAL })
      sfx.pop()
    }
  }

  // 진 사람이 직접 룰렛을 돌려요. 로봇이 졌거나 오래 안 누르면 방장이 돌려요
  const lostHuman = s.losers.some((id) => !s.players.find((p) => p.id === id)?.bot)
  const canWheel = s.losers.includes(me) || (host && !lostHuman) || host
  let status = ''
  let hot = false
  if (s.phase === 'count') status = gameInfo(game).how
  else if (s.phase === 'over') {
    hot = true
    status = `${names(s, s.losers)} · ${s.why}`
  } else if (s.phase === 'wheel') {
    hot = age > SPIN_TIME
    status = hot ? `${names(s, s.losers)}: ${(pensOf(s)[s.penalty ?? 0] ?? '').replace(/!$/, '')}!` : '두구두구두구…'
  } else if (game === 'bomb') {
    hot = myTurn
    status = myTurn ? '폭탄이 왔어요! 친구를 눌러 던지세요!' : `${names(s, [d.turn!])}님이 폭탄을 들고 있어요`
  } else if (game === 'croc') {
    hot = myTurn
    status = d.bit !== undefined ? '콱!!' : myTurn ? '이빨을 하나 눌러 주세요' : `${names(s, [d.turn!])}님이 고르는 중…`
  } else if (game === 'bottle') {
    hot = myTurn && !d.target
    status = d.target ? '누구를 가리킬까요…' : myTurn ? '병을 돌려 주세요!' : `${names(s, [d.turn!])}님이 돌릴 차례예요`
  } else if (game === 'nunchi') {
    hot = !d.taken!.includes(me)
    status = d.taken!.includes(me) ? '휴, 살았어요!' : '눈치게임 시작! 안 겹치게 누르세요'
  } else if (game === 'race') {
    hot = (taps[me] ?? 0) < RACE_GOAL
    status = hot ? '마구 누르세요!!' : '들어왔어요!'
  } else if (game === 'ten') {
    hot = !d.done!.includes(me)
    status = d.done!.includes(me) ? '멈췄어요! 친구들을 기다려요' : `딱 ${d.goal}초에 멈추세요!${age < PEEK_TIME ? ` ${age.toFixed(1)}` : ' 속으로 세어 보세요'}`
  }

  const big = { nunchi: `${(d.taken?.length ?? 0) + 1}!`, race: '달려!', ten: '멈춰!', bottle: '돌리기', bomb: '', croc: '' }[game]
  const showBig =
    s.phase === 'play' &&
    ((game === 'nunchi' && !d.taken!.includes(me)) || game === 'race' || (game === 'ten' && !d.done!.includes(me)) || (game === 'bottle' && myTurn && !d.target))

  return (
    <PlaceHud
      status={status}
      hot={hot}
      onPress={act}
      onBack={onBack}
      body={
        s.phase === 'count' && (
          <strong
            aria-live="polite"
            className={css({
              position: 'absolute',
              left: '50%',
              top: '48%',
              transform: 'translate(-50%, -50%)',
              fontFamily: 'title',
              fontSize: 'clamp(90px, 34dvh, 190px)',
              color: '#FFE08A',
              textShadow: '0 6px 0 #7A2030, 0 12px 30px rgba(0,0,0,0.5)',
              fontWeight: 400,
            })}
          >
            {Math.max(1, Math.ceil(COUNT_TIME - age))}
          </strong>
        )
      }
    >
      {myTurn && game === 'bomb' && (
        <div className={css({ display: 'flex', gap: '8px', flexWrap: 'wrap', justifyContent: 'flex-end', maxWidth: '88vw' })}>
          {targets(s, me).map((id) => (
            <PixelButton key={id} onClick={() => send({ to: id })} className={css({ minHeight: '50px', fontSize: '15px' })}>
              {names(s, [id])}
            </PixelButton>
          ))}
        </div>
      )}
      {showBig && (
        <PixelButton className={css({ minWidth: '136px', minHeight: '84px', fontSize: '23px', touchAction: 'none' })} onPointerDown={act}>
          {big}
        </PixelButton>
      )}
      {s.phase === 'over' && s.losers.includes(me) && passes > 0 && (
        <PixelButton
          variant="secondary"
          onClick={() => {
            if (!spendPass(code)) return
            sfx.seal()
            send({ pass: true })
          }}
        >
          면제권 쓰기 ({passes}장)
        </PixelButton>
      )}
      {s.phase === 'over' && canWheel && (
        <PixelButton className={BIG} onClick={act}>
          벌칙 룰렛!
        </PixelButton>
      )}
      {s.phase === 'wheel' && age > SPIN_TIME && host && (
        <>
          <PixelButton variant="secondary" onClick={() => pickGame(game)}>
            다른 게임
          </PixelButton>
          <PixelButton className={BIG} onClick={start}>
            한 판 더!
          </PixelButton>
        </>
      )}
    </PlaceHud>
  )
}

/** 친구가 게임을 열면 캠프 어디에 있든 위에 초대가 떠요 */
export function PartyInvite() {
  const s = useParty((p) => p.state)
  const mine = useParty(inGame)
  const busy = useGameStore((g) => !!g.openSpot || g.stageClear)
  const [no, setNo] = useState('')
  if (!s || mine || busy || no === s.gid) return null
  return (
    <div
      role="alert"
      style={frameStyle('dialog')}
      className={css({
        position: 'absolute',
        top: '86px',
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 36,
        display: 'flex',
        alignItems: 'center',
        gap: '10px',
        padding: '8px 12px',
        color: 'cream',
        whiteSpace: 'nowrap',
      })}
    >
      <Icon name={gameInfo(s.game).icon} size={28} />
      <span className={css({ fontFamily: 'title', fontSize: '16px' })}>
        {names(s, [s.host])}님이 {eul(gameInfo(s.game).name)} 열었어요
      </span>
      <PixelButton
        onClick={() => {
          gameStore.getState().openSpotWindow('arcade')
          join()
        }}
      >
        참가
      </PixelButton>
      <button
        type="button"
        aria-label="초대 닫기"
        onClick={() => setNo(s.gid)}
        className={css({ width: '36px', height: '36px', cursor: 'pointer', color: 'fg.muted', fontSize: '18px' })}
      >
        ✕
      </button>
    </div>
  )
}
