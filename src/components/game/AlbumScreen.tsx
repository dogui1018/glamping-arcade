'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { css } from 'styled-system/css'
import { isPartyId, normalizeLook } from '@/characters/look'
import { Portrait } from '@/components/party/Portrait'
import { IconButton, PixelButton, PhotoFrame, toast } from '@/components/ui'
import { gameStore } from '@/game/store'
import { loadAlbum, savePhoto, useAlbum } from '@/memories/album'
import { photoUrl, useMemories } from '@/memories/local'
import { useRoom } from '@/room/room'
import { useSession } from '@/stores/session'
import { watchMovie } from './watchMovie'

type Shot = { id: string; url?: string; caption: string; takenAt: number; nickname: string; owner: string; onlyMine?: boolean }

const PLAY_MS = 5000
const when = (t: number) => new Date(t).toLocaleString('ko-KR', { month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Seoul' })
const lookOf = (character: string, look: unknown) => normalizeLook(isPartyId(character) ? character : 'p1', look)

/** E-02 엔딩 앨범: 모두의 사진을 찍은 순서대로 모아 보고, 눌러서 크게 봐요. */
export function AlbumScreen({ code }: { code: string }) {
  const { state, items } = useAlbum((s) => s)
  const local = useMemories((s) => s.items)
  const members = useRoom((s) => s.status?.members)
  const myId = useSession((s) => s.rooms[code]?.memberId ?? 'me')
  const myName = useSession((s) => s.profile?.nickname ?? '나')
  const [who, setWho] = useState<string | null>(null)
  const [at, setAt] = useState<number | null>(null)
  const [playing, setPlaying] = useState(false)

  useEffect(() => {
    void loadAlbum(code)
  }, [code])
  // 얼굴 사진을 찍던 3D 스튜디오를 정리해요
  useEffect(() => () => void import('@/three/portrait').then((p) => p.closeStudio()), [])

  const all = useMemo(() => {
    const shots: Shot[] = items.map((m) => ({ ...m, owner: m.path.split('/')[1] ?? m.nickname }))
    // 끝내 못 올린 내 사진도 내 앨범에는 보여줘요
    for (const m of local) {
      if (m.room !== code || m.status !== 'pending' || items.some((i) => i.path.endsWith(`/${m.id}.jpg`))) continue
      shots.push({ id: m.id, url: photoUrl(m.photo), caption: m.caption, takenAt: m.createdAt, nickname: myName, owner: myId, onlyMine: true })
    }
    return shots.sort((a, b) => a.takenAt - b.takenAt)
  }, [items, local, code, myId, myName])
  const shown = who ? all.filter((m) => m.owner === who) : all
  const people = (members ?? []).filter((m) => all.some((s) => s.owner === m.id))

  const close = () => gameStore.getState().pressB()
  const open = (i: number, play = false) => {
    setAt(i)
    setPlaying(play)
  }

  return (
    <section
      role="dialog"
      aria-label="추억 앨범"
      className={css({ position: 'absolute', inset: 0, zIndex: 45, display: 'flex', flexDirection: 'column', color: 'cream' })}
      style={{
        background: 'linear-gradient(180deg, rgba(18,13,48,0.82), rgba(18,13,48,0.94)), url(/game3d/scenes/newyear.jpg) center / cover',
        paddingLeft: 'env(safe-area-inset-left)',
        paddingRight: 'env(safe-area-inset-right)',
      }}
    >
      <header className={css({ display: 'flex', alignItems: 'center', gap: '10px', padding: '10px 14px', flexShrink: 0 })}>
        <IconButton icon="back" label="앨범 닫기" size={40} onClick={close} />
        <h1 className={css({ fontFamily: 'title', fontSize: '20px', whiteSpace: 'nowrap' })}>우리의 추억</h1>
        <span className={css({ textStyle: 'caption', color: 'spark', whiteSpace: 'nowrap' })}>{all.length}장</span>
        <div className={css({ flex: 1, minWidth: 0, display: 'flex', gap: '6px', overflowX: 'auto', paddingBlock: '2px' })}>
          {people.length > 1 && (
            <>
              <Chip on={who === null} onClick={() => setWho(null)}>
                모두
              </Chip>
              {people.map((m) => (
                <Chip key={m.id} on={who === m.id} onClick={() => setWho(m.id)}>
                  <Portrait
                    look={lookOf(m.character, m.look)}
                    crop="face"
                    className={css({ width: '26px', height: '26px', borderRadius: '50%', overflow: 'hidden', bg: 'rgba(255,255,255,0.16)' })}
                  />
                  {m.nickname}
                </Chip>
              ))}
            </>
          )}
        </div>
        {shown.length > 1 && (
          <PixelButton variant="secondary" onClick={() => open(0, true)} className={css({ fontSize: '14px', whiteSpace: 'nowrap', flexShrink: 0 })}>
            이어 보기
          </PixelButton>
        )}
        {items.length > 0 && (
          <PixelButton onClick={watchMovie} className={css({ fontSize: '14px', whiteSpace: 'nowrap', flexShrink: 0 })}>
            영화 보기
          </PixelButton>
        )}
      </header>

      {state === 'failed' && (
        <Banner>
          친구들 사진을 불러오지 못했어요.
          <button type="button" onClick={() => loadAlbum(code, true)} className={css({ textDecoration: 'underline', cursor: 'pointer', color: 'spark' })}>
            다시 불러오기
          </button>
        </Banner>
      )}

      {shown.length > 0 ? (
        <ul
          className={css({
            flex: 1,
            minHeight: 0,
            overflowY: 'auto',
            overscrollBehavior: 'contain',
            touchAction: 'pan-y',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))',
            gap: '16px',
            alignContent: 'start',
            padding: '8px 20px 24px',
            listStyle: 'none',
          })}
        >
          {shown.map((m, i) => (
            <li key={m.id} style={{ transform: `rotate(${[-1.6, 1.1, -0.6, 1.7, 0.5][i % 5]}deg)` }}>
              <button
                type="button"
                onClick={() => open(i)}
                aria-label={`${m.nickname}의 사진 크게 보기`}
                className={css({ width: '100%', textAlign: 'left', cursor: 'pointer', _active: { transform: 'scale(0.97)' } })}
              >
                <PhotoFrame src={m.url} alt={m.caption || `${m.nickname}의 추억`} caption={`${m.nickname}${m.caption ? ` · ${m.caption}` : ''}`} lazy />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p role="status" className={css({ flex: 1, display: 'grid', placeItems: 'center', textAlign: 'center', textStyle: 'body', color: 'fg.muted', padding: '20px' })}>
          {state === 'loading' || state === 'idle' ? '추억 상자를 여는 중…' : state === 'ready' ? '이 방에는 봉인된 추억이 없어요.' : ''}
        </p>
      )}

      {at !== null && shown[at] && (
        <Viewer
          shots={shown}
          at={at}
          playing={playing}
          onMove={setAt}
          onPlay={setPlaying}
          onBroken={() => loadAlbum(code, true)}
          onClose={() => (setAt(null), setPlaying(false))}
        />
      )}
    </section>
  )
}

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={css({
        display: 'flex',
        alignItems: 'center',
        gap: '6px',
        height: '36px',
        paddingInline: '12px',
        borderRadius: '999px',
        whiteSpace: 'nowrap',
        flexShrink: 0,
        cursor: 'pointer',
        textStyle: 'caption',
        border: '1.5px solid rgba(255,255,255,0.26)',
        bg: 'rgba(30,25,64,0.86)',
        '&[aria-pressed=true]': { bg: '#FFB867', color: '#3A2208', borderColor: '#FFE3B0' },
      })}
    >
      {children}
    </button>
  )
}

function Banner({ children }: { children: React.ReactNode }) {
  return (
    <p
      role="alert"
      className={css({ display: 'flex', gap: '10px', justifyContent: 'center', textStyle: 'caption', padding: '6px 14px', bg: 'rgba(120,40,70,0.55)', flexShrink: 0 })}
    >
      {children}
    </p>
  )
}

type ViewerProps = {
  shots: Shot[]
  at: number
  playing: boolean
  onMove: (i: number) => void
  onPlay: (on: boolean) => void
  onBroken: () => void
  onClose: () => void
}

/** 사진 한 장 크게 보기. 옆으로 밀거나 화살표로 넘기고, 재생하면 5초마다 넘어가요. */
function Viewer({ shots, at, playing, onMove, onPlay, onBroken, onClose }: ViewerProps) {
  const m = shots[at]
  const [loaded, setLoaded] = useState<string>()
  const [broken, setBroken] = useState<string>()
  const [saving, setSaving] = useState(false)
  const swipe = useRef<number | null>(null)
  const last = at === shots.length - 1

  const go = useCallback(
    (d: number) => {
      onPlay(false)
      const next = at + d
      if (next >= 0 && next < shots.length) onMove(next)
    },
    [at, shots.length, onMove, onPlay],
  )

  // 사진이 다 뜬 뒤부터 5초를 세요. 느린 인터넷에서도 사진을 건너뛰지 않아요.
  const settled = loaded === m.url || broken === m.url || !m.url
  useEffect(() => {
    if (!playing || !settled) return
    const t = setTimeout(() => (last ? onPlay(false) : onMove(at + 1)), PLAY_MS)
    return () => clearTimeout(t)
  }, [playing, settled, last, at, onMove, onPlay])

  // 다음 사진을 미리 받아둬요
  const next = shots[at + 1]?.url
  useEffect(() => {
    if (next && settled) new Image().src = next
  }, [next, settled])

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') go(1)
      else if (e.key === 'ArrowLeft') go(-1)
      else if (e.key === 'Escape' || e.code === 'KeyX') onClose()
      else return
      e.preventDefault()
      e.stopImmediatePropagation() // 뒤의 캠프가 같은 키를 받지 않게
    }
    window.addEventListener('keydown', key, true)
    return () => window.removeEventListener('keydown', key, true)
  }, [go, onClose])

  const save = async () => {
    if (!m.url) return
    setSaving(true)
    try {
      await savePhoto(m.url, `글램핑_${String(at + 1).padStart(2, '0')}_${m.nickname}.jpg`)
    } catch (e) {
      console.warn(e)
      toast('사진을 저장하지 못했어요. 다시 해볼까요?', 'danger')
    }
    setSaving(false)
  }

  return (
    <div
      role="dialog"
      aria-label={`${m.nickname}의 추억, ${shots.length}장 중 ${at + 1}번째`}
      className={css({ position: 'absolute', inset: 0, zIndex: 2, display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(190px, 28%)', bg: 'rgba(10,7,28,0.97)' })}
      style={{ paddingLeft: 'env(safe-area-inset-left)', paddingRight: 'env(safe-area-inset-right)' }}
    >
      <div
        className={css({ position: 'relative', minHeight: 0, display: 'grid', placeItems: 'center', touchAction: 'pinch-zoom' })}
        onPointerDown={(e) => (swipe.current = e.isPrimary ? e.clientX : null)}
        onPointerUp={(e) => {
          const d = swipe.current === null ? 0 : e.clientX - swipe.current
          swipe.current = null
          if (Math.abs(d) > 40) go(d < 0 ? 1 : -1)
        }}
        onPointerCancel={() => (swipe.current = null)}
      >
        {m.url && broken !== m.url ? (
          // 임시 주소라 next/image 최적화 없이 그대로 보여줘요
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={m.url}
            src={m.url}
            alt={m.caption || `${m.nickname}의 추억`}
            draggable={false}
            onLoad={() => setLoaded(m.url)}
            onError={() => setBroken(m.url)}
            className={css({ position: 'absolute', inset: '10px', width: 'calc(100% - 20px)', height: 'calc(100% - 20px)', objectFit: 'contain', transition: 'opacity 0.4s' })}
            style={{ opacity: loaded === m.url ? 1 : 0 }}
          />
        ) : (
          <button type="button" onClick={onBroken} className={css({ textDecoration: 'underline', cursor: 'pointer' })}>
            사진이 안 열려요. 다시 불러오기
          </button>
        )}
        {!settled && <span className={css({ textStyle: 'caption', color: 'fg.muted' })}>사진을 여는 중…</span>}
      </div>

      <aside className={css({ display: 'flex', flexDirection: 'column', gap: '10px', padding: '12px 14px', minHeight: 0, borderLeft: '1px solid rgba(255,255,255,0.12)' })}>
        <div className={css({ display: 'flex', alignItems: 'center', justifyContent: 'space-between' })}>
          <span className={css({ textStyle: 'caption', color: 'fg.muted', fontVariantNumeric: 'tabular-nums' })}>
            {at + 1} / {shots.length}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="크게 보기 닫기"
            className={css({ width: '40px', height: '40px', borderRadius: '12px', fontSize: '20px', cursor: 'pointer', bg: 'rgba(255,255,255,0.12)' })}
          >
            ✕
          </button>
        </div>
        <div className={css({ flex: 1, minHeight: 0, overflowY: 'auto', touchAction: 'pan-y', display: 'flex', flexDirection: 'column', gap: '8px' })}>
          <p className={css({ fontFamily: 'title', fontSize: '18px', color: 'spark' })}>{m.nickname}</p>
          {m.caption && <p className={css({ fontFamily: 'hand', fontSize: '25px', lineHeight: 1.3, overflowWrap: 'anywhere' })}>{m.caption}</p>}
          <p className={css({ textStyle: 'caption', color: 'fg.muted' })}>{when(m.takenAt)}</p>
          {m.onlyMine && <p className={css({ textStyle: 'caption', color: '#FFB9A3' })}>엔딩 전에 올라가지 못해서 이 휴대폰에서만 보여요. 저장해서 친구들에게 보내 주세요.</p>}
        </div>
        <div className={css({ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', flexShrink: 0 })}>
          <Tool onClick={() => go(-1)} disabled={at === 0}>
            이전
          </Tool>
          <Tool onClick={() => go(1)} disabled={last}>
            다음
          </Tool>
          <Tool onClick={() => (playing ? onPlay(false) : (last && onMove(0), onPlay(true)))} disabled={shots.length < 2}>
            {playing ? '멈춤' : '이어 보기'}
          </Tool>
          <Tool onClick={save} disabled={saving || !m.url}>
            {saving ? '저장 중' : '저장'}
          </Tool>
        </div>
      </aside>
    </div>
  )
}

function Tool({ children, ...rest }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      className={css({
        height: '42px',
        borderRadius: '12px',
        cursor: 'pointer',
        fontSize: '14px',
        bg: 'rgba(143,116,216,0.4)',
        border: '1px solid rgba(185,162,242,0.6)',
        _active: { transform: 'scale(0.96)' },
        _disabled: { opacity: 0.35, cursor: 'default' },
      })}
      {...rest}
    >
      {children}
    </button>
  )
}
