'use client'

import { useEffect, useState, type ReactNode } from 'react'
import { css } from 'styled-system/css'
import { ChoiceMenu, CountdownTimer, IconButton, PixelButton, PixelTextarea, SceneScreen, SealedCounter, frameStyle, toast } from '@/components/ui'
import { gameStore, useGameStore, type WindowId } from '@/game/store'
import { SPOTS } from '@/game/spots'
import { sfx } from '@/game/sound'
import { useSession } from '@/stores/session'
import { ENDING_AT } from '@/config/event'
import { addMemory, compressPhoto, photoUrl, useMemories } from '@/memories/local'
import { syncNow, useRoom } from '@/room/room'
import { useSealedCount } from '@/room/useSealedCount'
import { AdminPanel } from './AdminPanel'
import { AlbumScreen } from './AlbumScreen'
import { FortuneBody, MarshmallowBody } from './Activities'
import { FishingHud } from './FishingHud'
import { MovieWindow } from './MovieWindow'
import { watchMovie } from './watchMovie'

/** 스팟에서 A를 누르면 뜨는 창. 열려 있는 동안 캐릭터는 멈춰요. */
export function SpotWindow({ code }: { code: string }) {
  const open = useGameStore((s) => s.openSpot)
  if (!open) return null
  const close = () => gameStore.getState().pressB()
  if (open === 'album') return <AlbumScreen code={code} />
  if (open === 'fish') return <FishingHud />
  if (open === 'movie') return <MovieWindow code={code} />

  // 카라반, 모닥불, 게임기는 3D 캠프 사진을 배경으로 써요
  const scene = open === 'tent' ? <CaravanScene onBack={close} /> : open === 'info' ? <PlazaScene onBack={close} /> : open === 'arcade' ? <GameScene onBack={close} /> : null

  return (
    <div
      className={css({ position: 'absolute', inset: 0, zIndex: 40, display: 'flex', alignItems: 'center', justifyContent: 'center', bg: 'rgba(10,8,30,0.7)', padding: '3' })}
      onClick={(e) => e.target === e.currentTarget && close()}
    >
      {scene ?? <FramedWindow id={open} code={code} onBack={close} />}
    </div>
  )
}

/** 배경 사진이 없는 스팟: 금색 테두리 창 + 뒤로가기 아이콘 */
function FramedWindow({ id, code, onBack }: { id: WindowId; code: string; onBack: () => void }) {
  const spot = SPOTS.find((s) => s.id === id)
  const title = id === 'admin' ? '관리자' : spot!.title
  const myId = useSession((s) => s.rooms[code]?.memberId ?? 'me')
  return (
    <section
      role="dialog"
      aria-label={title}
      style={{ ...frameStyle('dialog'), width: id === 'photo' ? 'min(820px, 94vw)' : 'min(560px, 86vw)' }}
      className={css({ maxHeight: '94dvh', overflowY: 'auto', color: 'cream' })}
    >
      <header className={css({ display: 'flex', alignItems: 'center', gap: '2', paddingInline: '2', paddingTop: '2' })}>
        <IconButton icon="back" label="뒤로 (B)" size={34} onClick={onBack} />
        <span className={css({ fontFamily: 'title', fontSize: '17px', color: 'spark', flex: 1 })}>{title}</span>
      </header>
      <div className={css({ padding: '3', display: 'flex', flexDirection: 'column', gap: '3' })}>
        {id === 'photo' && <PhotoBody />}
        {id === 'gate' && <GateBody />}
        {id === 'admin' && <AdminPanel code={code} />}
        {id === 'fire' && <MarshmallowBody />}
        {id === 'sheep' && <FortuneBody seed={myId} />}
      </div>
    </section>
  )
}

/** S-03 내 카라반: 카라반 사진 + 내가 남긴 추억 */
function CaravanScene({ onBack }: { onBack: () => void }) {
  const items = useMemories((s) => s.items)
  const [big, setBig] = useState<string | null>(null)
  const shown = items.find((m) => m.id === big)
  return (
    <SceneScreen
      scene="caravan"
      onBack={onBack}
      text={items.length ? `내가 남긴 추억 ${items.length}장!\n친구들 것은 엔딩 때 열려요` : '아직 남긴 추억이 없어요. 텐트 포토존에서 사진을 남겨 보세요!'}
    >
      {items.length > 0 && (
        <ul
          className={css({ display: 'flex', gap: '14px', overflowX: 'auto', maxWidth: '100%', padding: '12px', bg: 'rgba(20,18,43,0.6)', borderRadius: '16px', listStyle: 'none' })}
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
      )}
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
    </SceneScreen>
  )
}

/** S-01 새해 광장: 광장 사진 + 엔딩까지 남은 시간, 봉인 개수 */
function PlazaScene({ onBack }: { onBack: () => void }) {
  const n = useSealedCount()
  const members = useRoom((s) => s.status?.members)
  return (
    <SceneScreen scene="newyear" onBack={onBack} text={'2027년 새해 광장이에요.\n모두의 추억이 열릴 때까지 함께 기다려요!'}>
      <div
        style={frameStyle('bubble')}
        className={css({ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1', paddingInline: '6', paddingBlock: '3', borderRadius: '20px !important' })}
      >
        <CountdownTimer target={ENDING_AT} label="엔딩까지" />
        <SealedCounter count={n} />
        <span className={css({ textStyle: 'caption', color: 'fg.muted' })}>
          {members ? `함께하는 친구: ${members.map((m) => m.nickname).join(', ')}` : '친구 목록을 불러오는 중…'}
        </span>
      </div>
    </SceneScreen>
  )
}

/** S-04 레트로 TV: 게임 자리 사진 + 예/아니요 */
function GameScene({ onBack }: { onBack: () => void }) {
  return (
    <SceneScreen
      scene="game"
      onBack={onBack}
      text="게임을 시작할까요?"
      aside={<ChoiceMenu options={['예', '아니요']} onChoose={(i) => (i === 0 ? toast('미니게임은 준비 중이에요!', 'info') : onBack())} />}
    />
  )
}

function Note({ children }: { children: ReactNode }) {
  return <p className={css({ textStyle: 'body', color: 'fg.muted' })}>{children}</p>
}

/** S-02 포토존: 사진 찍기(또는 고르기) + 한 줄 → 이 기기에 먼저 봉인 */
function PhotoBody() {
  const room = useMemories((s) => s.room)
  const [file, setFile] = useState<File>()
  const [preview, setPreview] = useState<string>()
  const [caption, setCaption] = useState('')
  const [saving, setSaving] = useState(false)
  const ended = useRoom((s) => s.status?.open ?? false)
  useEffect(() => () => (preview ? URL.revokeObjectURL(preview) : undefined), [preview])

  const seal = async () => {
    if (!file || !room) return
    setSaving(true)
    try {
      const small = await compressPhoto(file)
      await addMemory(room, small, caption)
      syncNow()
      sfx.seal()
      toast('봉인했어요! 엔딩 때 열려요', 'success')
      gameStore.getState().pressB()
    } catch (e) {
      console.error(e)
      toast('저장하지 못했어요. 다시 해볼까요?', 'danger')
      setSaving(false)
    }
  }

  if (ended) return <Note>엔딩이 열려서 이제 새 추억은 남길 수 없어요. 함께 추억을 보러 가요!</Note>

  const choose = (f?: File) => {
    if (!f) return
    setFile(f)
    setPreview(URL.createObjectURL(f))
  }
  return (
    <div className={css({ display: 'grid', gridTemplateColumns: 'minmax(0, 1.25fr) minmax(0, 1fr)', gap: '16px', alignItems: 'stretch' })}>
      {/* 고른 사진은 자르지 않고 전부 보여줘요 */}
      <div
        className={css({
          position: 'relative',
          height: 'clamp(190px, 56dvh, 420px)',
          borderRadius: '16px',
          overflow: 'hidden',
          display: 'grid',
          placeItems: 'center',
          bg: 'rgba(10,8,30,0.55)',
        })}
        style={{ border: preview ? '4px solid #FFF8EA' : '2px dashed rgba(255,255,255,0.35)' }}
      >
        {preview ? (
          // 방금 고른 사진 미리보기
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={preview}
            alt="고른 사진"
            className={css({ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'contain' })}
            style={{ opacity: saving ? 0.5 : 1 }}
          />
        ) : (
          <p className={css({ textAlign: 'center', color: 'fg.muted', fontSize: '15px', lineHeight: 1.7 })}>
            <span className={css({ fontSize: '40px', display: 'block' })} aria-hidden>
              📷
            </span>
            사진을 찍거나 골라 주세요
          </p>
        )}
      </div>
      <div className={css({ display: 'flex', flexDirection: 'column', gap: '10px', minWidth: 0 })}>
        <div className={css({ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' })}>
          <PickButton label="사진 찍기" camera onPick={choose} />
          <PickButton label="앨범에서 고르기" onPick={choose} />
        </div>
        <PixelTextarea label="한 줄 남기기" placeholder="이 순간을 한두 줄로" maxLength={60} rows={2} value={caption} onChange={(e) => setCaption(e.target.value)} />
        <PixelButton disabled={!file || saving} onClick={seal}>
          {saving ? '봉인하는 중…' : '봉인하기'}
        </PixelButton>
        <p className={css({ textStyle: 'caption', color: 'fg.muted' })}>엔딩 전까지는 아무도 볼 수 없어요.</p>
      </div>
    </div>
  )
}

function PickButton({ label, camera, onPick }: { label: string; camera?: boolean; onPick: (f?: File) => void }) {
  return (
    <label
      className={css({
        display: 'grid',
        placeItems: 'center',
        minHeight: '44px',
        borderRadius: '12px',
        cursor: 'pointer',
        fontSize: '14px',
        fontWeight: 700,
        textAlign: 'center',
        bg: 'rgba(143,116,216,0.45)',
        border: '1px solid rgba(185,162,242,0.7)',
        _focusWithin: { outline: '2px solid white' },
      })}
    >
      {label}
      <input
        type="file"
        accept="image/*"
        capture={camera ? 'environment' : undefined}
        className={css({ srOnly: true })}
        onChange={(e) => {
          onPick(e.target.files?.[0])
          e.target.value = ''
        }}
      />
    </label>
  )
}

function GateBody() {
  const endingOpen = useGameStore((s) => s.endingOpen)
  if (endingOpen)
    return (
      <>
        <Note>엔딩이 열렸어요! 모두가 봉인해 둔 추억을 함께 봐요.</Note>
        <PixelButton onClick={watchMovie}>엔딩 영화 보기</PixelButton>
        <PixelButton variant="secondary" onClick={() => gameStore.getState().openSpotWindow('album')}>
          추억 앨범 열기
        </PixelButton>
      </>
    )
  return (
    <>
      <Note>엔딩 시각이 되면 이 선착장에서 모두의 추억이 열려요. 그때까지는 봉인돼 있어요.</Note>
      <CountdownTimer target={ENDING_AT} label="열리기까지" />
    </>
  )
}
