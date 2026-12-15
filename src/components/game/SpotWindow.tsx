'use client'

import { useState, type ReactNode } from 'react'
import { css } from 'styled-system/css'
import { CountdownTimer, PhotoFrame, PixelButton, PixelInput, PixelTextarea, SealedCounter, toast } from '@/components/ui'
import { gameStore, useGameStore } from '@/game/store'
import { SPOTS } from '@/game/spots'

const ENDING_AT = '2027-01-02T11:00:00+09:00'

/** 스팟에서 A를 누르면 뜨는 창. 열려 있는 동안 캐릭터는 멈춰요. */
export function SpotWindow() {
  const open = useGameStore((s) => s.openSpot)
  if (!open) return null
  const spot = SPOTS.find((s) => s.id === open)
  const title = open === 'admin' ? '관리자' : spot!.title
  const screenId = open === 'admin' ? 'A-01' : spot!.screenId

  return (
    <div
      className={css({ position: 'absolute', inset: 0, zIndex: 40, display: 'flex', alignItems: 'center', justifyContent: 'center', bg: 'rgba(0,0,0,0.55)' })}
      onClick={(e) => e.target === e.currentTarget && gameStore.getState().pressB()}
    >
      <section
        role="dialog"
        aria-label={title}
        className={css({
          width: 'min(560px, 82vw)',
          maxHeight: '86dvh',
          overflowY: 'auto',
          bg: 'bg.panel',
          borderWidth: 'thick',
          borderStyle: 'solid',
          borderColor: 'fg.default',
          boxShadow: 'pixel',
        })}
      >
        <header className={css({ display: 'flex', justifyContent: 'space-between', alignItems: 'center', bg: 'fg.default', color: 'bg.night', paddingInline: '3', paddingBlock: '1' })}>
          <span className={css({ textStyle: 'body', fontFamily: 'title' })}>{title}</span>
          <span className={css({ textStyle: 'caption' })}>{screenId} · B로 닫기</span>
        </header>
        <div className={css({ padding: '4', display: 'flex', flexDirection: 'column', gap: '4' })}>
          {open === 'info' && <InfoBody />}
          {open === 'photo' && <PhotoBody />}
          {open === 'tent' && <Note>아직 남긴 추억이 없어요. 포토존에서 첫 사진을 남겨보세요.</Note>}
          {open === 'arcade' && <ArcadeBody />}
          {open === 'gate' && <GateBody />}
          {open === 'admin' && <AdminBody />}
        </div>
      </section>
    </div>
  )
}

function Note({ children }: { children: ReactNode }) {
  return <p className={css({ textStyle: 'body', color: 'fg.muted' })}>{children}</p>
}

function InfoBody() {
  return (
    <>
      <CountdownTimer target={ENDING_AT} />
      <div className={css({ display: 'flex', justifyContent: 'center' })}>
        <SealedCounter count={0} />
      </div>
      <Note>접속 중: 나, 마시멜로, 눈사람 (프로토타입 가짜 친구)</Note>
    </>
  )
}

function PhotoBody() {
  const [preview, setPreview] = useState<string>()
  return (
    <div className={css({ display: 'grid', gridTemplateColumns: '160px 1fr', gap: '4', alignItems: 'start' })}>
      <label className={css({ cursor: 'pointer' })}>
        <PhotoFrame src={preview} alt="고른 사진" status={preview ? 'ready' : 'loading'} />
        <input
          type="file"
          accept="image/*"
          capture="environment"
          className={css({ display: 'none' })}
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (f) setPreview(URL.createObjectURL(f))
          }}
        />
      </label>
      <div className={css({ display: 'flex', flexDirection: 'column', gap: '3' })}>
        <PixelTextarea label="한 줄 남기기" placeholder="이 순간을 한두 줄로" maxLength={60} rows={2} />
        <PixelButton
          disabled={!preview}
          onClick={() => {
            toast('SAVED! (프로토타입: 업로드는 M3에서 연결)', 'success')
            gameStore.getState().pressB()
          }}
        >
          봉인하기
        </PixelButton>
        <p className={css({ textStyle: 'caption', color: 'fg.muted' })}>액자를 눌러 사진을 찍거나 고르세요</p>
      </div>
    </div>
  )
}

function ArcadeBody() {
  return (
    <div className={css({ display: 'flex', flexDirection: 'column', gap: '3' })}>
      {['마니또 뽑기', '벌칙 룰렛', '폭탄 돌리기'].map((g) => (
        <PixelButton key={g} variant="secondary" disabled block>
          {g} (P1)
        </PixelButton>
      ))}
    </div>
  )
}

function GateBody() {
  const endingOpen = useGameStore((s) => s.endingOpen)
  if (endingOpen) return <Note>게이트가 열렸어요. 안으로 걸어 들어가면 추억의 길이에요.</Note>
  return (
    <>
      <Note>엔딩 시각이 되면 게이트가 열려요. 그때까지 추억은 봉인돼요.</Note>
      <CountdownTimer target={ENDING_AT} label="GATE OPENS IN" />
      <PixelButton variant="secondary" onClick={() => gameStore.getState().openEnding()}>
        (프로토타입) 지금 열어보기
      </PixelButton>
    </>
  )
}

function AdminBody() {
  return (
    <>
      <Note>코나미 커맨드 성공! PIN 확인은 M4에서 서버와 연결해요.</Note>
      <PixelInput label="관리자 PIN" inputMode="numeric" maxLength={4} />
      <PixelButton variant="danger" onClick={() => gameStore.getState().openEnding()}>
        엔딩 지금 열기
      </PixelButton>
    </>
  )
}
