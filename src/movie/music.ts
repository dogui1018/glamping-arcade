import { keptSound } from './ahead'
import { FINALE, type Film } from './film'

/** 영화 음악. 16초짜리 조각을 마디에 맞춰 이어 틀고, 마무리에서 끝 곡으로 넘어가요. (scripts/make_movie_music.py) */
const PART = 16
/** 조각이 겹치는 순간에도 소리가 찌그러지지 않게 조금 낮춰요 */
const LEVEL = 0.8
/** 밤 노래(sound/night.mp3) 한 바퀴 길이 */
const NIGHT = 53.28
type Name = 'song' | 'intro' | 'a' | 'b' | 'c' | 'end' | 'night'

let ctx: AudioContext | null = null
/** 버튼을 누른 그 순간에 불러야 휴대폰이 소리를 허락해요 */
export function unlockAudio() {
  try {
    ctx ??= new AudioContext()
    void ctx.resume().catch(() => {})
  } catch (e) {
    console.warn('소리를 켤 수 없어요', e)
  }
}

const buffers = new Map<Name, Promise<AudioBuffer>>()
function load(ac: AudioContext, name: Name) {
  let p = buffers.get(name)
  if (!p) {
    const url = name === 'night' ? '/sound/night.mp3' : `/movie/${name}.mp3`
    const ready = keptSound(url)
    p = (ready ? Promise.resolve(ready) : fetch(url).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(`음악 응답 ${r.status}`))))).then((b) => ac.decodeAudioData(b))
    buffers.set(name, p)
    p.catch(() => buffers.delete(name))
  }
  return p
}

/** 어느 조각을 몇 초에 틀지. 마무리 바로 앞은 늘 가장 신나는 조각이에요. */
export function score(finaleAt: number): { name: Name; at: number; until: number }[] {
  const count = Math.ceil(finaleAt / PART)
  const list = Array.from({ length: count }, (_, i) => {
    const name: Name = i === 0 ? 'intro' : i === count - 1 && i > 1 ? 'c' : (['a', 'b', 'c'] as const)[(i - 1) % 3]
    return { name, at: i * PART, until: finaleAt }
  })
  return [...list, { name: 'end', at: finaleAt, until: finaleAt + FINALE + 4 }]
}

export class Music {
  private parts: { at: number; until: number; buffer: AudioBuffer }[] = []
  private playing: { src: AudioBufferSourceNode; gain: GainNode }[] = []
  private master?: GainNode

  async load(film: Film) {
    unlockAudio()
    if (!ctx) return
    const ac = ctx
    const main = film.lettersAt ?? film.total
    const list: { name: Name; at: number; until: number }[] = film.song ? [{ name: 'song', at: 0, until: main + 4 }] : score(film.finaleAt)
    // 덕담이 열리는 동안에는 잔잔한 밤 노래를 되풀이해요
    if (film.lettersAt !== null) for (let at = film.lettersAt + 0.3; at < film.total; at += NIGHT) list.push({ name: 'night', at, until: film.total + 0.5 })
    this.parts = await Promise.all(list.map(async (p) => ({ ...p, buffer: await load(ac, p.name) })))
    this.master = ac.createGain()
    this.master.gain.value = LEVEL
    this.master.connect(ac.destination)
  }

  /** 영화의 t초부터 틀어요 */
  play(t: number) {
    this.stop()
    if (!ctx || !this.master) return
    void ctx.resume().catch(() => {})
    const now = ctx.currentTime + 0.04
    for (const p of this.parts) {
      const end = Math.min(p.at + p.buffer.duration, p.until + 0.25)
      if (end <= t) continue
      const src = ctx.createBufferSource()
      const gain = ctx.createGain()
      src.buffer = p.buffer
      src.connect(gain).connect(this.master)
      const start = now + Math.max(0, p.at - t)
      if (t > p.at) {
        gain.gain.setValueAtTime(0, start)
        gain.gain.linearRampToValueAtTime(1, start + 0.12)
      }
      if (p.at + p.buffer.duration > p.until) {
        const cut = now + (p.until - t)
        gain.gain.setValueAtTime(1, Math.max(start + 0.13, cut - 0.05))
        gain.gain.linearRampToValueAtTime(0, Math.max(start + 0.14, cut + 0.25))
      }
      src.start(start, Math.max(0, t - p.at))
      this.playing.push({ src, gain })
    }
  }

  stop() {
    if (ctx) {
      const now = ctx.currentTime
      for (const { src, gain } of this.playing) {
        gain.gain.cancelScheduledValues(now)
        gain.gain.setTargetAtTime(0, now, 0.03)
        try {
          src.stop(now + 0.2)
        } catch {}
      }
    }
    this.playing = []
  }

  mute(on: boolean) {
    if (ctx && this.master) this.master.gain.setTargetAtTime(on ? 0 : LEVEL, ctx.currentTime, 0.03)
  }

  close() {
    this.stop()
    const m = this.master
    this.master = undefined
    setTimeout(() => m?.disconnect(), 300)
  }
}
