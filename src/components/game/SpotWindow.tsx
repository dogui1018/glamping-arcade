'use client'

import { useEffect, useState, type ReactNode } from 'react'
import { css } from 'styled-system/css'
import { ChoiceMenu, CountdownTimer, IconButton, PhotoFrame, PixelButton, PixelInput, PixelTextarea, SceneScreen, SealedCounter, frameStyle, toast } from '@/components/ui'
import { gameStore, useGameStore } from '@/game/store'
import { SPOTS } from '@/game/spots'
import { ENDING_AT } from '@/config/event'
import { addMemory, compressPhoto, photoUrl, useMemories } from '@/memories/local'
import { syncNow, useRoom } from '@/room/room'
import { useSealedCount } from '@/room/useSealedCount'


/** 스팟에서 A를 누르면 뜨는 창. 열려 있는 동안 캐릭터는 멈춰요. */
export function SpotWindow() {
  const open = useGameStore((s) => s.openSpot)
  if (!open) return null
  const close = () => gameStore.getState().pressB()

  // 카라반, 모닥불, 게임기는 디자인 시트의 화면 목업을 그대로 써요
  const scene =
    open === 'tent' ? <CaravanScene onBack={close} /> : open === 'info' ? <CampfireScene onBack={close} /> : open === 'arcade' ? <GameScene onBack={close} /> : null

  return (
    <div
      className={css({ position: 'absolute', inset: 0, zIndex: 40, display: 'flex', alignItems: 'center', justifyContent: 'center', bg: 'rgba(10,8,30,0.7)', padding: '3' })}
      onClick={(e) => e.target === e.currentTarget && close()}
    >
      {scene ?? <FramedWindow id={open} onBack={close} />}
    </div>
  )
}

/** 화면 목업이 없는 스팟: 금색 테두리 창 + 뒤로가기 아이콘 */
function FramedWindow({ id, onBack }: { id: NonNullable<ReturnType<typeof gameStore.getState>['openSpot']>; onBack: () => void }) {
  const spot = SPOTS.find((s) => s.id === id)
  const title = id === 'admin' ? '관리자' : spot!.title
  const screenId = id === 'admin' ? 'A-01' : spot!.screenId
  return (
    <section
      role="dialog"
      aria-label={title}
      style={frameStyle('dialog')}
      className={css({ width: 'min(560px, 86vw)', maxHeight: '90dvh', overflowY: 'auto', color: 'cream' })}
    >
      <header className={css({ display: 'flex', alignItems: 'center', gap: '2', paddingInline: '2', paddingTop: '2' })}>
        <IconButton icon="back" label="뒤로 (B)" size={34} onClick={onBack} />
        <span className={css({ fontFamily: 'title', fontSize: '17px', color: 'spark', flex: 1 })}>{title}</span>
        <span className={css({ textStyle: 'caption', color: 'fg.muted' })}>{screenId}</span>
      </header>
      <div className={css({ padding: '3', display: 'flex', flexDirection: 'column', gap: '3' })}>
        {id === 'photo' && <PhotoBody />}
        {id === 'gate' && <GateBody />}
        {id === 'admin' && <AdminBody />}
      </div>
    </section>
  )
}

/** S-03 내 카라반: 카라반 내부 목업 + 내가 남긴 추억 */
function CaravanScene({ onBack }: { onBack: () => void }) {
  const items = useMemories((s) => s.items)
  return (
    <SceneScreen
      scene="scene_caravan"
      onBack={onBack}
      text={items.length ? `내가 남긴 추억 ${items.length}장!\n친구들 것은 엔딩 때 열려요` : '카라반 안에는 아늑한 분위기가 가득해요!'}
    >
      {items.length > 0 && (
        <div className={css({ display: 'flex', gap: '2', overflowX: 'auto', maxWidth: '100%', padding: '2', bg: 'rgba(20,18,43,0.7)', borderRadius: '8px' })}>
          {items.map((m) => (
            <div key={m.id} className={css({ width: '92px', flexShrink: 0 })}>
              <PhotoFrame
                src={photoUrl(m.photo)}
                alt={m.caption || '내 추억'}
                caption={`${new Date(m.createdAt).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })} ${m.caption}${m.status === 'pending' ? ' (올리기 전)' : ''}`}
                status="ready"
              />
            </div>
          ))}
        </div>
      )}
    </SceneScreen>
  )
}

/** S-01 표지판: 모닥불 목업 + 엔딩까지 남은 시간, 봉인 개수 */
function CampfireScene({ onBack }: { onBack: () => void }) {
  const n = useSealedCount()
  const members = useRoom((s) => s.status?.members)
  return (
    <SceneScreen scene="scene_campfire" onBack={onBack} text={'모닥불을 바라보며,\n여유로운 시간을 가져요!'}>
      <div style={frameStyle('bubble', 0.45)} className={css({ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1', paddingInline: '3', paddingBlock: '1', bg: 'transparent', transform: 'translateY(-30%)' })}>
        <CountdownTimer target={ENDING_AT} label="엔딩까지" />
        <SealedCounter count={n} />
        <span className={css({ textStyle: 'caption', color: 'fg.muted' })}>{members ? `함께하는 친구: ${members.map((m) => m.nickname).join(', ')}` : '친구 목록을 불러오는 중…'}</span>
      </div>
    </SceneScreen>
  )
}

/** S-04 레트로 TV: 게임기 목업 + 예/아니요 */
function GameScene({ onBack }: { onBack: () => void }) {
  return (
    <SceneScreen
      scene="scene_game"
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
      toast('SAVED! 엔딩 때 열려요', 'success')
      gameStore.getState().pressB()
    } catch (e) {
      console.error(e)
      toast('저장하지 못했어요. 다시 해볼까요?', 'danger')
      setSaving(false)
    }
  }

  if (ended) return <Note>엔딩이 열려서 이제 새 추억은 남길 수 없어요. 함께 추억을 보러 가요!</Note>

  return (
    <div
      className={css({
        display: 'grid',
        gridTemplateColumns: '160px 1fr',
        gap: '4',
        alignItems: 'start',
      })}
    >
      <label className={css({ cursor: 'pointer' })}>
        <PhotoFrame src={preview} alt="고른 사진" status={saving ? 'uploading' : preview ? 'ready' : 'loading'} />
        <input
          type="file"
          accept="image/*"
          capture="environment"
          className={css({ display: 'none' })}
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (!f) return
            setFile(f)
            setPreview(URL.createObjectURL(f))
          }}
        />
      </label>
      <div className={css({ display: 'flex', flexDirection: 'column', gap: '3' })}>
        <PixelTextarea label="한 줄 남기기" placeholder="이 순간을 한두 줄로" maxLength={60} rows={2} value={caption} onChange={(e) => setCaption(e.target.value)} />
        <PixelButton disabled={!file || saving} onClick={seal}>
          {saving ? '봉인하는 중…' : '봉인하기'}
        </PixelButton>
        <p className={css({ textStyle: 'caption', color: 'fg.muted' })}>액자를 눌러 사진을 찍거나 고르세요. 엔딩 전까지는 아무도 볼 수 없어요.</p>
      </div>
    </div>
  )
}

function GateBody() {
  const endingOpen = useGameStore((s) => s.endingOpen)
  if (endingOpen) return <Note>울타리가 열렸어요! 빛나는 곳으로 걸어 나가면 호숫가 추억의 길이에요.</Note>
  return (
    <>
      <Note>엔딩 시각이 되면 호숫가로 가는 울타리가 열려요. 그때까지 추억은 봉인돼요.</Note>
      <CountdownTimer target={ENDING_AT} label="열리기까지" />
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
