'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { css } from 'styled-system/css'
import { IconButton, PixelButton } from '@/components/ui'
import { Film, H, W, type FilmInput } from '@/movie/film'
import { Music, unlockAudio } from '@/movie/music'
import { useSession } from '@/stores/session'

type Props = {
  input: FilmInput
  onClose: () => void
  /** 끝난 뒤 앨범으로 가기. 없으면 버튼을 숨겨요 */
  onAlbum?: () => void
}
type Phase = 'loading' | 'playing' | 'paused' | 'ended' | 'failed'

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

/** E-01 엔딩 영화 재생 화면. 화면을 누르면 멈춤 단추와 재생 막대가 나와요. */
export function MovieScreen({ input, onClose, onAlbum }: Props) {
  const root = useRef<HTMLElement>(null)
  const box = useRef<HTMLCanvasElement>(null)
  const film = useRef<Film | null>(null)
  const music = useRef<Music | null>(null)
  const clock = useRef({ t: 0, last: 0, on: false })
  const [phase, setPhase] = useState<Phase>('loading')
  const [done, setDone] = useState(0)
  const [now, setNow] = useState(0)
  const [total, setTotal] = useState(0)
  const [bar, setBar] = useState(true)
  const soundOn = useSession((s) => s.soundOn)

  const paint = useCallback(() => {
    const ctx = box.current?.getContext('2d')
    if (ctx && film.current) film.current.draw(ctx, clock.current.t)
  }, [])

  const play = useCallback((from?: number) => {
    if (!film.current) return
    unlockAudio()
    const c = clock.current
    if (from !== undefined) c.t = from
    c.last = performance.now()
    c.on = true
    music.current?.play(c.t)
    setPhase('playing')
  }, [])
  const pause = useCallback(() => {
    if (!clock.current.on) return
    clock.current.on = false
    music.current?.stop()
    setPhase('paused')
    setBar(true)
  }, [])

  // 뒤에 있는 버튼이 스페이스바에 눌리지 않게 선택을 영화로 옮겨요
  useEffect(() => root.current?.focus(), [])

  // 사진과 음악을 받아서 바로 시작해요
  useEffect(() => {
    const stop = new AbortController()
    const m = new Music()
    music.current = m
    const c = clock.current
    Film.create(input, setDone, stop.signal)
      .then(async (f) => {
        // 음악을 못 받아도 영화는 보여줘요
        await m.load(f).catch((e) => console.warn('[movie] 음악 없이 틀어요', e))
        if (stop.signal.aborted) return
        film.current = f
        if (new URLSearchParams(location.search).has('debug')) Object.assign(window, { __film: f, __clock: c })
        m.mute(!useSession.getState().soundOn)
        setTotal(f.total)
        play(0)
      })
      .catch((e) => {
        if (stop.signal.aborted) return
        console.error('[movie] 만들지 못했어요', e)
        setPhase('failed')
      })
    return () => {
      stop.abort()
      c.on = false
      film.current = null
      m.close()
    }
  }, [input, play])

  useEffect(() => music.current?.mute(!soundOn), [soundOn])

  useEffect(() => {
    let id = 0
    let shown = -1
    let waiting = false
    const loop = () => {
      id = requestAnimationFrame(loop)
      const c = clock.current
      const f = film.current
      if (!c.on || !f) return
      const at = performance.now()
      if (at - c.last < 10) return // 1초에 60번이면 충분해요
      const t = c.t + (at - c.last) / 1000
      c.last = at
      void f.prepare(t)
      // 사진을 아직 못 펼쳤으면 음악도 같이 잠깐 기다려요
      if (!f.ready(t)) {
        if (!waiting) music.current?.stop()
        waiting = true
        return
      }
      c.t = t
      if (waiting) {
        waiting = false
        music.current?.play(c.t)
      }
      if (t >= f.total) {
        c.t = f.total
        c.on = false
        setPhase('ended')
        setNow(f.total)
        setBar(true)
      }
      paint()
      if (Math.floor(c.t * 2) !== shown) {
        shown = Math.floor(c.t * 2)
        setNow(c.t)
      }
    }
    id = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(id)
  }, [paint])

  // 재생 중에는 3초 뒤에 단추를 숨기고, 화면이 꺼지지 않게 해요
  const [touch, setTouch] = useState(0)
  useEffect(() => {
    if (phase !== 'playing' || !bar) return
    const id = setTimeout(() => setBar(false), 3000)
    return () => clearTimeout(id)
  }, [phase, bar, touch])
  useEffect(() => {
    if (phase !== 'playing') return
    let lock: WakeLockSentinel | undefined
    let over = false
    navigator.wakeLock
      ?.request('screen')
      .then((l) => (over ? void l.release() : (lock = l)))
      .catch(() => {})
    const hide = () => document.hidden && pause()
    document.addEventListener('visibilitychange', hide)
    return () => {
      over = true
      void lock?.release().catch(() => {})
      document.removeEventListener('visibilitychange', hide)
    }
  }, [phase, pause])

  const seek = async (t: number) => {
    const f = film.current
    if (!f) return
    const c = clock.current
    c.t = Math.min(t, f.total - 0.05)
    c.last = performance.now()
    setNow(c.t)
    setTouch((n) => n + 1)
    if (c.on) return music.current?.play(c.t)
    setPhase('paused')
    await f.prepare(c.t)
    paint()
  }

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement
      const onButton = el?.tagName === 'BUTTON' && root.current?.contains(el)
      if (e.key === 'Escape' || e.code === 'KeyX') onClose()
      else if (e.code === 'Space' && !onButton) {
        if (clock.current.on) pause()
        else if (film.current) play(clock.current.t >= film.current.total ? 0 : undefined)
      } else return
      e.preventDefault()
      e.stopImmediatePropagation()
    }
    window.addEventListener('keydown', key, true)
    return () => window.removeEventListener('keydown', key, true)
  }, [onClose, pause, play])

  const side = { paddingLeft: 'calc(14px + env(safe-area-inset-left))', paddingRight: 'calc(14px + env(safe-area-inset-right))' }
  return (
    <section
      ref={root}
      tabIndex={-1}
      role="dialog"
      aria-label="엔딩 영화"
      className={css({
        position: 'fixed',
        inset: 0,
        zIndex: 60,
        bg: '#120A05',
        color: 'cream',
        display: 'grid',
        placeItems: 'center',
        touchAction: 'manipulation',
        outline: 'none',
        userSelect: 'none',
      })}
    >
      <canvas
        ref={box}
        width={W}
        height={H}
        onClick={() => {
          if (phase === 'playing') setBar((b) => !b)
        }}
        className={css({ width: '100%', height: '100%', objectFit: 'contain', gridArea: '1 / 1' })}
      />

      {phase === 'loading' && (
        <div role="status" className={css({ gridArea: '1 / 1', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '14px' })}>
          <p className={css({ fontFamily: 'title', fontSize: '22px' })}>추억을 이어 붙이는 중…</p>
          <div className={css({ width: '240px', height: '8px', borderRadius: '99px', bg: 'rgba(255,255,255,0.16)', overflow: 'hidden' })}>
            <div className={css({ height: '100%', bg: 'spark', borderRadius: '99px', transition: 'width 0.3s' })} style={{ width: `${Math.round(done * 100)}%` }} />
          </div>
        </div>
      )}
      {phase === 'failed' && (
        <p role="alert" className={css({ gridArea: '1 / 1', textStyle: 'body', textAlign: 'center', padding: '20px' })}>
          영화를 만들지 못했어요. 인터넷을 확인하고 다시 열어주세요.
        </p>
      )}

      {phase === 'paused' && (
        <button
          type="button"
          aria-label="이어서 보기"
          onClick={() => play()}
          className={css({
            gridArea: '1 / 1',
            width: '84px',
            height: '84px',
            borderRadius: '50%',
            bg: 'rgba(38,24,15,0.72)',
            border: '2px solid #FFC98A',
            display: 'grid',
            placeItems: 'center',
            cursor: 'pointer',
          })}
        >
          <svg viewBox="0 0 24 24" width="40" height="40" fill="#FFF3DC" aria-hidden>
            <path d="M8 5.2v13.6a.8.8 0 0 0 1.2.7l10.6-6.8a.8.8 0 0 0 0-1.4L9.2 4.5A.8.8 0 0 0 8 5.2z" />
          </svg>
        </button>
      )}
      {phase === 'ended' && (
        <div className={css({ gridArea: '1 / 1', display: 'flex', gap: '14px', marginTop: '16px' })}>
          <PixelButton variant="secondary" onClick={() => play(0)}>
            다시 보기
          </PixelButton>
          <PixelButton onClick={onAlbum ?? onClose}>{onAlbum ? '앨범 보기' : '닫기'}</PixelButton>
        </div>
      )}

      <header
        className={css({ position: 'absolute', top: '10px', left: 0, right: 0, display: 'flex', justifyContent: 'space-between', transition: 'opacity 0.25s' })}
        style={{ ...side, opacity: bar ? 1 : 0, pointerEvents: bar ? 'auto' : 'none' }}
      >
        <IconButton icon="back" label="영화 닫기" size={42} onClick={onClose} />
        <IconButton icon={soundOn ? 'sound_on' : 'sound_off'} label={soundOn ? '소리 끄기' : '소리 켜기'} size={42} onClick={() => useSession.getState().toggleSound()} />
      </header>
      {total > 0 && (
        <footer
          className={css({
            position: 'absolute',
            bottom: 'calc(8px + env(safe-area-inset-bottom))',
            left: 0,
            right: 0,
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            transition: 'opacity 0.25s',
          })}
          style={{ ...side, opacity: bar ? 1 : 0, pointerEvents: bar ? 'auto' : 'none' }}
        >
          <button
            type="button"
            onClick={() => (phase === 'playing' ? pause() : play(phase === 'ended' ? 0 : undefined))}
            className={css({ minWidth: '58px', height: '38px', borderRadius: '12px', bg: 'rgba(38,24,15,0.78)', cursor: 'pointer', fontSize: '14px', fontWeight: 700 })}
          >
            {phase === 'playing' ? '멈춤' : '재생'}
          </button>
          <input
            type="range"
            aria-label="재생 위치"
            min={0}
            max={total}
            step={0.1}
            value={now}
            onChange={(e) => void seek(Number(e.target.value))}
            className={css({ flex: 1, height: '38px', accentColor: '#FFC98A', cursor: 'pointer', touchAction: 'none' })}
          />
          <span className={css({ fontSize: '13px', fontVariantNumeric: 'tabular-nums', bg: 'rgba(38,24,15,0.78)', borderRadius: '10px', padding: '6px 10px' })}>
            {mmss(now)} / {mmss(total)}
          </span>
        </footer>
      )}
    </section>
  )
}
