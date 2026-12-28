'use client'

import { useEffect, useRef, useState } from 'react'
import { css, cx } from 'styled-system/css'
import { PixelButton, PixelTextarea, frameStyle, toast, leavingForPhotos } from '@/components/ui'
import { gameStore } from '@/game/store'
import { SEAL_TIME, scene3d } from '@/game/scene3d'
import { sfx } from '@/game/sound'
import { addMemory, compressPhoto, useMemories } from '@/memories/local'
import { syncNow, useRoom } from '@/room/room'
import { PlaceHud } from './PlaceHud'

type Pick = { id: string; file: File; url: string; caption: string }
/** 한 번에 고를 수 있는 사진 수 */
const MAX_PICKS = 20

/** S-02 포토존: 사진을 찍거나 여러 장 골라서 장마다 한 줄 → 3D 추억 상자에 봉인 */
export function PhotoHud() {
  const room = useMemories((s) => s.room)
  const [picks, setPicks] = useState<Pick[]>([])
  const [now, setNow] = useState<string>()
  /** 저장한 장 수. 저장하는 중이 아니면 null */
  const [saving, setSaving] = useState<number | null>(null)
  const [sealed, setSealed] = useState(0)
  const ended = useRoom((s) => s.status?.open ?? false)
  const all = useRef(picks)
  useEffect(() => {
    all.current = picks
  }, [picks])
  useEffect(() => () => all.current.forEach((p) => URL.revokeObjectURL(p.url)), [])
  const strip = useRef<HTMLUListElement>(null)
  const at = Math.max(
    0,
    picks.findIndex((p) => p.id === now),
  )
  const cur = picks[at] as Pick | undefined
  const busy = saving !== null
  useEffect(() => {
    // 새 크롬은 여기서 약속(Promise)을 돌려줘요. 그대로 돌려주면 리액트가 뒷정리 함수로 알고 멈춰요
    void strip.current?.children[at]?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' })
  }, [at])

  const seal = async () => {
    if (!picks.length || !room || busy) return
    const done: { id: string; photo: Blob }[] = []
    setSaving(0)
    for (const p of picks) {
      try {
        const small = await compressPhoto(p.file)
        await addMemory(room, small, p.caption)
        done.push({ id: p.id, photo: small })
        setSaving(done.length)
      } catch (e) {
        console.error(e)
      }
    }
    syncNow()
    const failed = picks.length - done.length
    if (failed) toast(`${failed}장은 저장하지 못했어요. 다시 해볼까요?`, 'danger')
    if (!done.length) return setSaving(null)
    sfx.seal()
    setSealed(done.length)
    // 3D 폴라로이드가 상자로 들어가고 뚜껑이 닫히면 끝나요. 여러 장이면 앞의 몇 장만 차례로 보여줘요
    for (const [i, d] of done.slice(0, 3).entries()) {
      const url = URL.createObjectURL(d.photo)
      scene3d.setState({ sealing: url })
      const last = i === Math.min(3, done.length) - 1
      await new Promise((r) => setTimeout(r, last ? SEAL_TIME * 1000 : 1800))
      URL.revokeObjectURL(url)
      if (!last) sfx.pop()
    }
    scene3d.setState({ sealing: null })
    setSealed(0)
    setSaving(null)
    if (failed) {
      done.forEach((d) => URL.revokeObjectURL(picks.find((p) => p.id === d.id)!.url))
      return setPicks((l) => l.filter((p) => !done.some((d) => d.id === p.id)))
    }
    toast(done.length > 1 ? `${done.length}장을 봉인했어요! 엔딩 때 열려요` : '봉인했어요! 엔딩 때 열려요', 'success')
    if (gameStore.getState().openSpot === 'photo') gameStore.getState().pressB()
  }
  const choose = (files: File[]) => {
    const room = MAX_PICKS - picks.length
    if (files.length > room) toast(`한 번에 ${MAX_PICKS}장까지 봉인할 수 있어요`, 'info')
    const more = files.slice(0, room).map((file) => ({ id: crypto.randomUUID(), file, url: URL.createObjectURL(file), caption: '' }))
    if (!more.length) return
    setPicks((l) => [...l, ...more])
    setNow(more[0].id)
  }
  const drop = (p: Pick) => {
    URL.revokeObjectURL(p.url)
    const rest = picks.filter((x) => x.id !== p.id)
    setPicks(rest)
    setNow(rest[Math.min(at, rest.length - 1)]?.id)
  }
  const go = (by: number) => picks[at + by] && setNow(picks[at + by].id)

  if (sealed) return <PlaceHud hot status={sealed > 1 ? `추억 상자에 ${sealed}장을 봉인하는 중…` : '추억 상자에 봉인하는 중…'} />
  if (ended) return <PlaceHud status="엔딩이 열려서 이제 새 추억은 남길 수 없어요. 추억을 보러 가요!" />
  return (
    <PlaceHud
      status="추억을 남기면 엔딩 때 다 같이 열어 봐요"
      body={
        <section
          aria-label="사진 남기기"
          style={{ ...frameStyle('dialog'), right: 'calc(14px + env(safe-area-inset-right))' }}
          className={cx(
            'typing-top',
            css({
              position: 'absolute',
              top: '62px',
              bottom: 'calc(14px + env(safe-area-inset-bottom))',
              width: 'min(460px, 54vw)',
              maxHeight: '560px',
              marginBlock: 'auto',
              pointerEvents: 'auto',
              padding: '12px',
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
              color: 'cream',
            }),
          )}
        >
          <div className={cx('typing-hide', css({ flex: 1, minHeight: '84px', display: 'flex', gap: '8px' }))}>
            {/* 고른 사진은 자르지 않고 전부 보여줘요 */}
            <div
              className={css({
                position: 'relative',
                flex: 1,
                minWidth: 0,
                borderRadius: '6px',
                overflow: 'hidden',
                display: 'grid',
                placeItems: 'center',
                bg: 'rgba(22,13,7,0.55)',
              })}
              style={{ border: cur ? '3px solid #FFF8EA' : '2px dashed rgba(241,211,160,0.55)' }}
            >
              {cur ? (
                <>
                  {/* 방금 고른 사진 미리보기 */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={cur.url}
                    alt={`고른 사진 ${at + 1}`}
                    className={css({ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'contain' })}
                    style={{ opacity: busy ? 0.5 : 1 }}
                  />
                  {at > 0 && (
                    <button type="button" aria-label="앞 사진" onClick={() => go(-1)} className={arrow} style={{ left: 6, top: 'auto', bottom: 6, transform: 'none' }}>
                      ‹
                    </button>
                  )}
                  {at < picks.length - 1 && (
                    <button type="button" aria-label="다음 사진" onClick={() => go(1)} className={arrow} style={{ right: 6, top: 'auto', bottom: 6, transform: 'none' }}>
                      ›
                    </button>
                  )}
                  <button
                    type="button"
                    aria-label="이 사진 빼기"
                    disabled={busy}
                    onClick={() => drop(cur)}
                    className={arrow}
                    style={{ left: 6, top: 6, width: 34, height: 34, transform: 'none', fontSize: 14 }}
                  >
                    ✕
                  </button>
                </>
              ) : (
                <p className={css({ color: 'fg.muted', fontSize: '15px', textAlign: 'center', wordBreak: 'keep-all' })}>
                  사진을 찍거나 골라 주세요
                  <br />
                  앨범에서는 여러 장을 한 번에 고를 수 있어요
                </p>
              )}
            </div>
          </div>
          {picks.length > 0 && (
            <ul
              ref={strip}
              aria-label="고른 사진들"
              className={cx('typing-hide', css({ display: 'flex', gap: '6px', overflowX: 'auto', listStyle: 'none', flexShrink: 0, touchAction: 'pan-x', paddingBottom: '2px' }))}
            >
              {picks.map((p, i) => (
                <li key={p.id} className={css({ flexShrink: 0 })}>
                  <button
                    type="button"
                    aria-label={`${i + 1}번째 사진${p.caption.trim() ? ' (글 있음)' : ''}`}
                    aria-pressed={i === at}
                    onClick={() => setNow(p.id)}
                    className={css({ position: 'relative', width: '46px', height: '46px', borderRadius: '9px', overflow: 'hidden', cursor: 'pointer', display: 'block' })}
                    style={{ border: i === at ? '3px solid #FFB86B' : '2px solid rgba(255,255,255,0.3)' }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={p.url} alt="" className={css({ width: '100%', height: '100%', objectFit: 'cover' })} />
                    {/* 글을 쓴 사진은 아래에 노란 줄 */}
                    {p.caption.trim() && <span className={css({ position: 'absolute', insetInline: 0, bottom: 0, height: '6px', bg: '#FFB86B' })} />}
                  </button>
                </li>
              ))}
              {picks.length < MAX_PICKS && !busy && (
                <>
                  <li className={css({ flexShrink: 0 })}>
                    <PickButton tile label="더 고르기" onPick={choose} />
                  </li>
                  <li className={css({ flexShrink: 0 })}>
                    <PickButton tile label="더 찍기" camera onPick={choose} />
                  </li>
                </>
              )}
            </ul>
          )}
          {!picks.length && (
            <div className={css({ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' })}>
              <PickButton label="사진 찍기" camera onPick={choose} />
              <PickButton label="앨범에서 고르기" onPick={choose} />
            </div>
          )}
          <PixelTextarea
            label={picks.length > 1 ? `${at + 1}번째 사진에 한 줄 (${at + 1}/${picks.length})` : '한 줄 남기기'}
            placeholder="이 순간을 한두 줄로"
            maxLength={60}
            rows={1}
            disabled={busy || !cur}
            value={cur?.caption ?? ''}
            enterKeyHint={at < picks.length - 1 ? 'next' : 'done'}
            onKeyDown={(e) => {
              if (e.key !== 'Enter' || e.nativeEvent.isComposing) return
              e.preventDefault()
              if (at < picks.length - 1) go(1)
              else e.currentTarget.blur()
            }}
            onChange={(e) => setPicks((l) => l.map((p) => (p.id === cur?.id ? { ...p, caption: e.target.value } : p)))}
          />
          <PixelButton disabled={!picks.length || busy} onClick={seal}>
            {busy ? `봉인하는 중… ${saving}/${picks.length}` : picks.length > 1 ? `${picks.length}장 모두 봉인하기` : '봉인하기'}
          </PixelButton>
        </section>
      }
    />
  )
}
const arrow = css({
  position: 'absolute',
  top: '50%',
  transform: 'translateY(-50%)',
  width: '38px',
  height: '38px',
  borderRadius: '50%',
  bg: 'rgba(38,24,15,0.72)',
  color: 'cream',
  fontSize: '24px',
  lineHeight: 1,
  cursor: 'pointer',
})

function PickButton({ label, camera, tile, onPick }: { label: string; camera?: boolean; /** 사진 줄 끝에 붙는 작은 칸 */ tile?: boolean; onPick: (files: File[]) => void }) {
  return (
    <label
      className={css({
        display: 'grid',
        placeItems: 'center',
        minHeight: '44px',
        cursor: 'pointer',
        fontSize: '14px',
        fontWeight: 700,
        textAlign: 'center',
        color: '#FFF6E2',
        _focusWithin: { outline: '2px solid white' },
      })}
      style={{ ...frameStyle('wood'), ...(tile && { width: 62, minHeight: 44, fontSize: 12, borderRadius: 9 }) }}
    >
      {label}
      <input
        type="file"
        accept="image/*"
        multiple={!camera}
        capture={camera ? 'environment' : undefined}
        onClick={leavingForPhotos}
        className={css({ srOnly: true })}
        onChange={(e) => {
          onPick([...(e.target.files ?? [])])
          e.target.value = ''
        }}
      />
    </label>
  )
}
