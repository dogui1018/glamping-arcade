'use client'

import { useEffect, useState } from 'react'
import { css } from 'styled-system/css'
import { PixelButton, PixelTextarea, frameStyle, toast } from '@/components/ui'
import { gameStore } from '@/game/store'
import { SEAL_TIME, scene3d } from '@/game/scene3d'
import { sfx } from '@/game/sound'
import { addMemory, compressPhoto, useMemories } from '@/memories/local'
import { syncNow, useRoom } from '@/room/room'
import { PlaceHud } from './PlaceHud'

/** S-02 포토존: 사진 찍기(또는 고르기) + 한 줄 → 3D 추억 상자에 봉인 */
export function PhotoHud() {
  const room = useMemories((s) => s.room)
  const [file, setFile] = useState<File>()
  const [preview, setPreview] = useState<string>()
  const [caption, setCaption] = useState('')
  const [saving, setSaving] = useState(false)
  const [sealed, setSealed] = useState(false)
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
      // 3D 폴라로이드가 상자로 들어가고 뚜껑이 닫히면 끝나요
      const url = URL.createObjectURL(small)
      scene3d.setState({ sealing: url })
      setSealed(true)
      setTimeout(() => {
        scene3d.setState({ sealing: null })
        URL.revokeObjectURL(url)
        toast('봉인했어요! 엔딩 때 열려요', 'success')
        if (gameStore.getState().openSpot === 'photo') gameStore.getState().pressB()
      }, SEAL_TIME * 1000)
    } catch (e) {
      console.error(e)
      toast('저장하지 못했어요. 다시 해볼까요?', 'danger')
      setSaving(false)
    }
  }
  const choose = (f?: File) => {
    if (!f) return
    setFile(f)
    setPreview(URL.createObjectURL(f))
  }

  if (sealed) return <PlaceHud hot status="추억 상자에 봉인하는 중…" />
  if (ended) return <PlaceHud status="엔딩이 열려서 이제 새 추억은 남길 수 없어요. 추억을 보러 가요!" />
  return (
    <PlaceHud
      status="추억을 남기면 엔딩 때 다 같이 열어 봐요"
      body={
        <section
          aria-label="사진 남기기"
          style={{ ...frameStyle('dialog'), right: 'calc(14px + env(safe-area-inset-right))' }}
          className={css({
            position: 'absolute',
            top: '62px',
            bottom: '14px',
            width: 'min(440px, 50vw)',
            maxHeight: '540px',
            marginBlock: 'auto',
            pointerEvents: 'auto',
            padding: '12px',
            display: 'flex',
            flexDirection: 'column',
            gap: '9px',
            color: 'cream',
          })}
        >
          {/* 고른 사진은 자르지 않고 전부 보여줘요 */}
          <div
            className={css({
              position: 'relative',
              flex: 1,
              minHeight: '90px',
              borderRadius: '14px',
              overflow: 'hidden',
              display: 'grid',
              placeItems: 'center',
              bg: 'rgba(10,8,30,0.55)',
            })}
            style={{ border: preview ? '3px solid #FFF8EA' : '2px dashed rgba(255,255,255,0.35)' }}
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
              <p className={css({ color: 'fg.muted', fontSize: '15px' })}>사진을 찍거나 골라 주세요</p>
            )}
          </div>
          <div className={css({ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' })}>
            <PickButton label="사진 찍기" camera onPick={choose} />
            <PickButton label="앨범에서 고르기" onPick={choose} />
          </div>
          <PixelTextarea label="한 줄 남기기" placeholder="이 순간을 한두 줄로" maxLength={60} rows={1} value={caption} onChange={(e) => setCaption(e.target.value)} />
          <PixelButton disabled={!file || saving} onClick={seal}>
            {saving ? '봉인하는 중…' : '봉인하기'}
          </PixelButton>
        </section>
      }
    />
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
