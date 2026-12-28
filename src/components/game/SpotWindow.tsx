'use client'

import { useState } from 'react'
import { css, cx } from 'styled-system/css'
import { CountdownTimer, IconButton, PixelButton, SealedCounter, frameStyle } from '@/components/ui'
import { gameStore, useGameStore } from '@/game/store'
import { useSession } from '@/stores/session'
import { ENDING_AT } from '@/config/event'
import { photoUrl, useMemories } from '@/memories/local'
import { useRoom } from '@/room/room'
import { useSealedCount } from '@/room/useSealedCount'
import { AdminPanel } from './AdminPanel'
import { AlbumScreen } from './AlbumScreen'
import { RoastHud } from './Activities'
import { BellHud } from './BellHud'
import { FishingHud } from './FishingHud'
import { MovieWindow } from './MovieWindow'
import { PartyHud } from './PartyHud'
import { PhotoHud } from './PhotoHud'
import { SheepHud } from './SheepHud'
import { PlaceHud } from './PlaceHud'
import { watchMovie } from './watchMovie'

/** 스팟에서 A를 누르면 그 자리로 다가가요 (카메라는 src/three/places.ts). 열려 있는 동안 캐릭터는 멈춰요. */
export function SpotWindow({ code }: { code: string }) {
  const open = useGameStore((s) => s.openSpot)
  const myId = useSession((s) => s.rooms[code]?.memberId ?? 'me')
  const close = () => gameStore.getState().pressB()
  if (open === 'album') return <AlbumScreen code={code} />
  if (open === 'movie') return <MovieWindow code={code} />
  if (open === 'fish') return <FishingHud code={code} />
  if (open === 'bell') return <BellHud code={code} />
  if (open === 'fire') return <RoastHud />
  if (open === 'sheep') return <SheepHud code={code} seed={myId} />
  if (open === 'photo') return <PhotoHud />
  if (open === 'tent') return <CaravanScene />
  if (open === 'info') return <PlazaScene />
  if (open === 'gate') return <GateScene />
  if (open === 'arcade') return <PartyHud code={code} />
  if (open !== 'admin') return null
  return (
    <div
      className={css({ position: 'absolute', inset: 0, zIndex: 40, display: 'flex', alignItems: 'center', justifyContent: 'center', bg: 'rgba(10,8,30,0.7)', padding: '3' })}
      onClick={(e) => e.target === e.currentTarget && close()}
    >
      <section
        role="dialog"
        aria-label="관리자"
        style={{ ...frameStyle('dialog'), width: 'min(560px, 86vw)' }}
        className={css({ maxHeight: '94dvh', overflowY: 'auto', color: 'cream' })}
      >
        <header className={css({ display: 'flex', alignItems: 'center', gap: '2', paddingInline: '2', paddingTop: '2' })}>
          <IconButton icon="back" label="뒤로 (B)" size={34} onClick={close} />
          <span className={css({ fontFamily: 'title', fontSize: '17px', color: 'spark', flex: 1 })}>관리자</span>
        </header>
        <div className={css({ padding: '3', display: 'flex', flexDirection: 'column', gap: '3' })}>
          <AdminPanel code={code} />
        </div>
      </section>
    </div>
  )
}

const bottom = css({ position: 'absolute', left: '50%', bottom: '14px', transform: 'translateX(-50%)', maxWidth: '94vw' })

/** S-03 내 카라반: 카라반 앞에 내가 남긴 추억을 줄지어 보여줘요 */
function CaravanScene() {
  const items = useMemories((s) => s.items)
  const [big, setBig] = useState<string | null>(null)
  const shown = items.find((m) => m.id === big)
  return (
    <>
      <PlaceHud
        status={items.length ? `내가 남긴 추억 ${items.length}장! 친구들 것은 엔딩 때 열려요` : '아직 남긴 추억이 없어요. 텐트 포토존에서 남겨 보세요!'}
        body={
          items.length > 0 && (
            <ul
              className={cx(bottom, css({ display: 'flex', gap: '14px', overflowX: 'auto', padding: '12px', bg: 'rgba(20,18,43,0.45)', borderRadius: '16px', listStyle: 'none' }))}
            >
              {items.map((m) => (
                <li key={m.id} className={css({ flexShrink: 0 })}>
                  <button
                    type="button"
                    onClick={() => setBig(m.id)}
                    aria-label={`${m.caption || '내 추억'} 크게 보기`}
                    className={css({ bg: '#FFF8EA', padding: '7px 7px 5px', borderRadius: '10px', cursor: 'pointer', display: 'block' })}
                  >
                    {/* 내 기기에 있는 사진이라 그대로 보여줘요. 세로든 가로든 자르지 않아요 */}
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={photoUrl(m.photo)}
                      alt=""
                      className={css({ height: 'clamp(110px, 34dvh, 250px)', width: 'auto', maxWidth: '46vw', borderRadius: '5px', display: 'block' })}
                    />
                    <span
                      className={css({
                        display: 'block',
                        color: '#3a2a4a',
                        fontSize: '13px',
                        textAlign: 'left',
                        paddingTop: '4px',
                        width: 0,
                        minWidth: '100%',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      })}
                    >
                      {new Date(m.createdAt).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })} {m.caption}
                      {m.status === 'pending' ? ' (올리기 전)' : ''}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )
        }
      />
      {shown && (
        <button
          type="button"
          onClick={() => setBig(null)}
          aria-label="작게 보기"
          className={css({
            position: 'fixed',
            inset: 0,
            zIndex: 60,
            bg: 'rgba(8,5,24,0.93)',
            cursor: 'pointer',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '10px',
            padding: '14px',
          })}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={photoUrl(shown.photo)}
            alt={shown.caption || '내 추억'}
            className={css({ maxWidth: '100%', maxHeight: 'calc(100dvh - 80px)', objectFit: 'contain', borderRadius: '8px' })}
          />
          <span className={css({ color: 'cream', fontSize: '16px' })}>{shown.caption || '눌러서 닫기'}</span>
        </button>
      )}
    </>
  )
}

/** S-01 새해 광장: 엔딩까지 남은 시간, 봉인 개수 */
function PlazaScene() {
  const n = useSealedCount()
  const members = useRoom((s) => s.status?.members)
  return (
    <PlaceHud
      status="모두의 추억이 열릴 때까지 함께 기다려요!"
      body={
        <div
          style={frameStyle('bubble')}
          className={cx(
            bottom,
            css({ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1', paddingInline: '6', paddingBlock: '3', borderRadius: '20px !important' }),
          )}
        >
          <CountdownTimer target={ENDING_AT} label="엔딩까지" />
          <SealedCounter count={n} />
          <span className={css({ textStyle: 'caption', color: 'fg.muted' })}>
            {members ? `함께하는 친구: ${members.map((m) => m.nickname).join(', ')}` : '친구 목록을 불러오는 중…'}
          </span>
        </div>
      }
    />
  )
}

/** S-05 선착장: 엔딩 전에는 남은 시간, 엔딩 뒤에는 영화와 앨범 */
function GateScene() {
  const endingOpen = useGameStore((s) => s.endingOpen)
  if (endingOpen)
    return (
      <PlaceHud hot status="엔딩이 열렸어요! 모두의 추억을 함께 봐요">
        <PixelButton variant="secondary" onClick={() => gameStore.getState().openSpotWindow('album')}>
          추억 앨범 열기
        </PixelButton>
        <PixelButton onClick={watchMovie}>엔딩 영화 보기</PixelButton>
      </PlaceHud>
    )
  return (
    <PlaceHud
      status="엔딩 시각이 되면 이 선착장에서 모두의 추억이 열려요"
      body={
        <div style={frameStyle('bubble')} className={cx(bottom, css({ paddingInline: '6', paddingBlock: '3' }))}>
          <CountdownTimer target={ENDING_AT} label="열리기까지" />
        </div>
      }
    />
  )
}
