import { BODY_FONT, HAND_FONT, TITLE_FONT } from '@/config/fonts'
import type { Look } from '@/characters/look'
import type { Move, Strip } from '@/three/strips'
import { SONG, SONG_MIN, type Song } from './song'

/**
 * 엔딩 영화. 정해진 시각 t(초)의 화면을 그리는 함수라서, 재생할 때도 영상 파일로 만들 때도 똑같이 써요.
 * 사진이 12장 이상이면 노래(song.ts)에 맞추고, 그보다 적으면 짧은 연주곡(120BPM, 한 마디 2초)에 맞춰요.
 */
export type FilmShot = { src: string | Blob; caption: string; name: string; takenAt: number }
/** 한 친구가 받은 덕담들. cast는 등장인물 번호 (없으면 -1) */
export type FilmLetter = { to: string; cast: number; notes: { from: string; body: string }[] }
export type FilmInput = { title: string; cast: { name: string; look: Look }[]; shots: FilmShot[]; letters?: FilmLetter[] }

export const W = 1280
export const H = 720
const FADE = 0.45
/** 덕담 하나를 읽는 시간 */
const NOTE = 2.7
const TITLE = 6
const CAST = 2
const DAY = 4
export const FINALE = 14
/** 마무리에서 음악이 터지는 순간 */
const HIT = 4

/** 사진 옆 친구가 하는 짧은 말. 손글씨 말풍선으로 나와요 */
const CHEERS = ['찰칵!', '최고야!', '우리 멋진데?', '또 찍자!', '좋다~', '대박!', '웃겨 ㅋㅋㅋ', '한 장 더!']

const CREAM = '#FFF3DC'
const GOLD = '#FFD27A'

type Scene = { at: number; dur: number } & (
  | { kind: 'title' }
  | { kind: 'cast' }
  | { kind: 'day'; date: string; line: string; morning: boolean }
  | { kind: 'photos'; ids: number[] }
  | { kind: 'sleep' }
  | { kind: 'dance' }
  | { kind: 'count' }
  | { kind: 'finale'; hit: number; titleAt: number; ids: number[] }
  | { kind: 'pouch' }
  | { kind: 'letter'; letter: FilmLetter }
  | { kind: 'bye' }
)
type Style = 'stand' | 'line' | 'cinema' | 'run'
type Card = { img: HTMLCanvasElement; blur: HTMLCanvasElement; tall: boolean }

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const out = (v: number) => 1 - (1 - clamp(v)) ** 3
const pop = (v: number) => {
  const x = clamp(v) - 1
  return 1 + 2.4 * x ** 3 + 1.4 * x ** 2
}
const rand = (n: number) => {
  const s = Math.sin(n * 127.1 + 11.7) * 43758.5453
  return s - Math.floor(s)
}
const canvas = (w: number, h: number) => Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(h)) })

/** 동작의 t초 그림 */
const pick = (s: Strip, move: Move, t: number, dur = s[move].dur) => {
  const { frames } = s[move]
  return frames[Math.floor(((((t % dur) + dur) % dur) / dur) * frames.length) % frames.length]
}

const KST = 9 * 3600_000
/** 새벽 5시에 하루가 바뀐 것으로 쳐요. 밤새 논 사진이 '다음 날'로 갈라지지 않게. */
const dayOf = (t: number) => Math.floor((t + KST - 5 * 3600_000) / 86_400_000)
const hourOf = (t: number) => new Date(t + KST).getUTCHours()
const dateText = (t: number) => {
  const d = new Date(t + KST)
  return `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일`
}
const clock = (t: number) => {
  const d = new Date(t + KST)
  const h = d.getUTCHours()
  return `${h < 12 ? '오전' : '오후'} ${h % 12 || 12}:${String(d.getUTCMinutes()).padStart(2, '0')}`
}

/** 장면 순서와 길이 */
export function plan(input: Pick<FilmInput, 'cast' | 'shots'>) {
  const scenes: Scene[] = []
  let at = 0
  const add = (s: object, dur: number) => {
    scenes.push({ ...s, at, dur } as Scene)
    at += dur
  }
  add({ kind: 'title' }, TITLE)
  if (input.cast.length) add({ kind: 'cast' }, input.cast.length * CAST)
  const n = input.shots.length
  // 40장이 넘으면 두세 장씩 묶어서 3분 안팎으로 맞춰요
  const per = Math.min(3, Math.max(1, Math.ceil(n / 40)))
  const dur = n > 120 ? 2 : 4
  let group: number[] = []
  const flush = () => {
    if (group.length) add({ kind: 'photos', ids: group }, dur)
    group = []
  }
  input.shots.forEach((s, i) => {
    const prev = input.shots[i - 1]
    if (prev && dayOf(prev.takenAt) !== dayOf(s.takenAt)) {
      flush()
      const h = hourOf(s.takenAt)
      const morning = h >= 5 && h < 11
      const next = dayOf(s.takenAt) - dayOf(prev.takenAt) === 1
      add({ kind: 'day', date: dateText(s.takenAt), line: next ? (morning ? '다음 날 아침' : '다음 날') : '며칠 뒤', morning }, DAY)
    }
    group.push(i)
    if (group.length === per) flush()
  })
  flush()
  const finaleAt = at
  add({ kind: 'finale', hit: HIT, titleAt: HIT, ids: [] }, FINALE)
  return { scenes, finaleAt, total: at }
}

/** 노래에 맞춘 장면 순서. 사진 수에 따라 한 장의 길이를 늘이거나 줄여서 늘 노래와 같이 끝나요. */
export function planSong(input: Pick<FilmInput, 'cast' | 'shots'>, song: Song) {
  const { shots, cast } = input
  const scenes: Scene[] = []
  const snap = (t: number) => song.beatAt + Math.round((t - song.beatAt) / song.beat) * song.beat
  const add = (s: object, at: number, end: number) => scenes.push({ ...s, at, dur: end - at } as Scene)
  add({ kind: 'title' }, 0, cast.length ? song.castAt : song.photosAt)
  if (cast.length) add({ kind: 'cast' }, song.castAt, song.photosAt)

  const days: number[][] = []
  shots.forEach((s, i) => {
    if (i === 0 || dayOf(shots[i - 1].takenAt) !== dayOf(s.takenAt)) days.push([])
    days[days.length - 1].push(i)
  })
  const CARD = 4.8
  const stop = cast.length ? song.danceAt : song.countAt
  const room = stop - song.photosAt - CARD * (days.length - 1)
  let slides: number[][][] = []
  // 한 화면이 2.4초보다 짧아지면 두 장, 세 장, 네 장씩 묶어요
  for (let per = 1; per <= 4; per++) {
    slides = days.map((d) => Array.from({ length: Math.ceil(d.length / per) }, (_, k) => d.slice(k * per, k * per + per)))
    if (room / slides.reduce((n, d) => n + d.length, 0) >= 2.4) break
  }
  const count = slides.reduce((n, d) => n + d.length, 0)
  let at = song.photosAt
  slides.forEach((d, k) => {
    if (k > 0) {
      const t = shots[d[0][0]].takenAt
      const h = hourOf(t)
      const morning = h >= 5 && h < 11
      const next = dayOf(t) - dayOf(shots[slides[k - 1][0][0]].takenAt) === 1
      add({ kind: 'day', date: dateText(t), line: next ? (morning ? '다음 날 아침' : '다음 날') : '며칠 뒤', morning }, at, snap(at + CARD))
      at = snap(at + CARD)
    }
    let night = false
    let end = k === slides.length - 1 ? stop : snap(at + (d.length / count) * room)
    if (k === 0 && slides.length === 2) {
      // 이틀이면 해돋이를 2절 첫 줄에 맞춰요. 한쪽이 너무 빠르거나 느려지면 그냥 둬요.
      const a = (song.sleepAt - at) / d.length
      const b = (stop - song.sunriseAt - CARD) / slides[1].length
      if (Math.min(a, b) >= 1.9 && Math.max(a, b) <= 7.6) {
        end = song.sleepAt
        night = true
      }
    }
    const cut = (n: number) => (n === 0 ? at : n === d.length ? end : snap(at + ((end - at) * n) / d.length))
    d.forEach((ids, n) => add({ kind: 'photos', ids }, cut(n), cut(n + 1)))
    at = end
    if (night) {
      add({ kind: 'sleep' }, song.sleepAt, song.sunriseAt)
      at = song.sunriseAt
    }
  })
  if (cast.length) add({ kind: 'dance' }, song.danceAt, song.countAt)
  add({ kind: 'count' }, song.countAt, song.finaleAt)
  const picks = Array.from({ length: 6 }, (_, k) => Math.floor(((k + 0.5) * shots.length) / 6))
  add({ kind: 'finale', hit: song.hit - song.finaleAt, titleAt: song.titleAt - song.finaleAt, ids: picks }, song.finaleAt, song.total)
  return { scenes, finaleAt: song.finaleAt, total: song.total }
}

/** 엔딩 뒤 이야기: 봉인해 둔 덕담이 한 친구씩 손글씨로 열려요. 덕담이 없으면 빈 목록 */
export function planLetters(letters: FilmLetter[], from: number) {
  const scenes: Scene[] = []
  let at = from
  const add = (s: object, dur: number) => {
    scenes.push({ ...s, at, dur } as Scene)
    at += dur
  }
  if (!letters.length) return { scenes, end: from }
  add({ kind: 'pouch' }, 5.4)
  for (const l of letters)
    for (let i = 0; i < l.notes.length; i += 3) {
      const notes = l.notes.slice(i, i + 3)
      add({ kind: 'letter', letter: { ...l, notes } }, 2.6 + notes.length * NOTE)
    }
  add({ kind: 'bye' }, 6.5)
  return { scenes, end: at }
}

async function loadImage(src: string | Blob) {
  const url = typeof src === 'string' ? src : URL.createObjectURL(src)
  const img = new Image()
  img.src = url
  try {
    await img.decode()
  } finally {
    if (typeof src !== 'string') URL.revokeObjectURL(url)
  }
  return img
}

function cover(ctx: CanvasRenderingContext2D, img: HTMLImageElement | HTMLCanvasElement, x: number, y: number, w: number, h: number) {
  const iw = 'naturalWidth' in img ? img.naturalWidth : img.width
  const ih = 'naturalHeight' in img ? img.naturalHeight : img.height
  const s = Math.max(w / iw, h / ih)
  const sw = w / s
  const sh = h / s
  ctx.drawImage(img, (iw - sw) / 2, (ih - sh) / 2, sw, sh, x, y, w, h)
}

/** 글을 폭에 맞춰 줄바꿈해요. 띄어쓰기에서 먼저 끊고, 긴 낱말은 글자에서 끊어요. */
function wrap(ctx: CanvasRenderingContext2D, text: string, width: number) {
  const lines: string[] = []
  let line = ''
  for (const word of text.replace(/\s+/g, ' ').trim().split(' ')) {
    const next = line ? `${line} ${word}` : word
    if (ctx.measureText(next).width <= width) {
      line = next
      continue
    }
    if (line) lines.push(line)
    line = ''
    for (const c of word) {
      if (ctx.measureText(line + c).width > width) {
        lines.push(line)
        line = ''
      }
      line += c
    }
  }
  if (line) lines.push(line)
  return lines
}

function text(ctx: CanvasRenderingContext2D, s: string, x: number, y: number, o: { font: string; color?: string; align?: CanvasTextAlign; alpha?: number; shadow?: boolean }) {
  const a = ctx.globalAlpha
  ctx.globalAlpha = a * (o.alpha ?? 1)
  ctx.font = o.font
  ctx.textAlign = o.align ?? 'center'
  ctx.textBaseline = 'middle'
  if (o.shadow !== false) {
    ctx.fillStyle = 'rgba(10,6,30,0.55)'
    ctx.fillText(s, x + 2, y + 4)
  }
  const hand = o.font.includes('Gamja')
  if (hand && o.shadow !== false) {
    // 밝은 사진 위에서도 읽히게 어두운 테두리를 둘러요
    ctx.strokeStyle = 'rgba(16,9,40,0.62)'
    ctx.lineJoin = 'round'
    ctx.lineWidth = 7
    ctx.strokeText(s, x, y)
  }
  ctx.fillStyle = o.color ?? CREAM
  ctx.fillText(s, x, y)
  if (hand) {
    // 손글씨는 가늘어서 같은 색으로 살짝 덧그려요
    ctx.strokeStyle = ctx.fillStyle
    ctx.lineWidth = 1.1
    ctx.strokeText(s, x, y)
  }
  ctx.globalAlpha = a
}

export class Film {
  readonly scenes: Scene[]
  readonly total: number
  readonly finaleAt: number
  /** 덕담 이야기가 시작되는 때. 없으면 null */
  readonly lettersAt: number | null
  /** 노래에 맞춘 영화인지. 사진이 적으면 null */
  readonly song: Song | null
  private shots: FilmShot[]
  private blobs: Blob[] = []
  private thumbs: HTMLCanvasElement[] = []
  private cards = new Map<number, Card[]>()
  private busy = new Map<number, Promise<void>>()
  private strips: Strip[] = []
  private bg!: { night: HTMLImageElement; camp: HTMLImageElement }
  private wrapped = new Map<string, string[]>()
  /** 모두 튀어나와 외치는 동안에는 사진 옆 친구를 숨겨요. 같은 친구가 둘로 보이지 않게 */
  private quiet = false

  private constructor(
    private input: FilmInput,
    shots: FilmShot[],
  ) {
    this.shots = shots
    this.song = shots.length >= SONG_MIN ? SONG : null
    const p = this.song ? planSong({ cast: input.cast, shots }, this.song) : plan({ cast: input.cast, shots })
    const extra = planLetters(input.letters ?? [], p.total)
    this.scenes = [...p.scenes, ...extra.scenes]
    this.lettersAt = extra.scenes.length ? p.total : null
    this.total = extra.end
    this.finaleAt = p.finaleAt
  }

  /** 사진을 모두 받아두고 시작해요. 보는 도중에 인터넷이 끊겨도 괜찮아요. 못 받은 사진은 빼고 만들어요. */
  static async create(input: FilmInput, onProgress: (done: number) => void, signal: AbortSignal) {
    let done = 0
    const steps = input.shots.length + 2
    const step = () => onProgress(++done / steps)
    const got: ({ shot: FilmShot; blob: Blob; thumb: HTMLCanvasElement } | null)[] = Array(input.shots.length).fill(null)
    let next = 0
    const worker = async () => {
      while (next < input.shots.length && !signal.aborted) {
        const i = next++
        const shot = input.shots[i]
        try {
          let blob = shot.src
          if (typeof blob === 'string') {
            const res = await fetch(blob, { signal })
            if (!res.ok) throw new Error(`사진 응답 ${res.status}`)
            blob = await res.blob()
          }
          const img = await loadImage(blob)
          const thumb = canvas(320, 180)
          cover(thumb.getContext('2d')!, img, 0, 0, 320, 180)
          got[i] = { shot, blob, thumb }
        } catch (e) {
          if (!signal.aborted) console.warn('[film] 사진 한 장을 빼고 만들어요', e)
        }
        step()
      }
    }
    await Promise.all([worker(), worker(), worker()])
    signal.throwIfAborted()
    const ok = got.filter((g) => g !== null)
    const film = new Film(
      input,
      ok.map((g) => g.shot),
    )
    film.blobs = ok.map((g) => g.blob)
    film.thumbs = ok.map((g) => g.thumb)

    const words =
      input.title +
      ok.map((g) => g.shot.caption + g.shot.name).join('') +
      input.cast.map((c) => c.name).join('') +
      '0123456789월일오전후:년에도 함께하자다음날아침며칠뒤사진장친구명·–' +
      '모두잠든밤z' +
      CHEERS.join('') +
      (input.letters ?? []).flatMap((l) => [l.to, ...l.notes.flatMap((n) => [n.from, n.body])]).join('') +
      '복순이의마음주머니친구들이봉인해둔덕담열려요에게가새해복많이받아!' +
      SONG.lines.map((l) => l[2]).join('')
    const [night, camp] = await Promise.all([
      loadImage('/game3d/scenes/newyear.jpg'),
      loadImage('/game3d/scenes/caravan.jpg'),
      document.fonts.load(`700 36px ${BODY_FONT}`, words).catch(() => {}),
      document.fonts.load(`100px ${TITLE_FONT}`, words).catch(() => {}),
      document.fonts.load(`40px 'Gamja Flower'`, words).catch(() => {}),
    ])
    film.bg = { night, camp }
    step()
    try {
      const { filmStrips } = await import('@/three/strips')
      film.strips = await filmStrips(input.cast.map((c) => c.look))
    } catch (e) {
      console.warn('[film] 캐릭터 없이 이름만 보여줘요', e)
    }
    signal.throwIfAborted()
    await film.prepare(0)
    step()
    return film
  }

  get photoCount() {
    return this.shots.length
  }

  private sceneAt(t: number) {
    let i = this.scenes.length - 1
    while (i > 0 && this.scenes[i].at > t) i--
    return i
  }

  /** t초 화면을 그릴 준비가 됐는지 */
  ready(t: number) {
    const i = this.sceneAt(t)
    return [i, t - this.scenes[i].at < FADE ? i - 1 : i].every((k) => k < 0 || !('ids' in this.scenes[k]) || this.cards.has(k))
  }

  /** t초 앞뒤 장면의 사진을 펼쳐두고, 지난 사진은 메모리에서 치워요 */
  async prepare(t: number) {
    const i = this.sceneAt(t)
    for (const k of this.cards.keys()) if (k < i - 1 || k > i + 3) this.cards.delete(k)
    const jobs: Promise<void>[] = []
    for (let k = Math.max(0, i - 1); k <= Math.min(this.scenes.length - 1, i + 2); k++) {
      const s = this.scenes[k]
      if (!('ids' in s) || this.cards.has(k)) continue
      let job = this.busy.get(k)
      if (!job) {
        job = Promise.all(s.ids.map((id) => this.card(id, s.kind === 'finale' ? 2 : s.ids.length, this.styleOf(k))))
          .then((cards) => {
            this.cards.set(k, cards)
            this.busy.delete(k)
          })
          .catch((e) => {
            this.busy.delete(k)
            throw e
          })
        this.busy.set(k, job)
      }
      jobs.push(job)
    }
    await Promise.all(jobs)
  }

  /** 사진 한 장을 흰 테두리와 그림자까지 미리 그려둬요 */
  private async card(id: number, count: number, style: Style): Promise<Card> {
    const img = await loadImage(this.blobs[id])
    const { naturalWidth: iw, naturalHeight: ih } = img
    const tall = ih > iw * 1.05
    // 노래가 있으면 맨 아래에 가사 자리를 비워둬요
    const [bw, bh] =
      count === 1 && style === 'run'
        ? [1180, 640]
        : count === 1
          ? tall
            ? [720, this.song ? 570 : 640]
            : [1080, this.song ? 480 : 560]
          : [Math.min(540, W / count - 60), this.song ? 410 : 480]
    const s = Math.min(bw / iw, bh / ih)
    const w = Math.round(iw * s)
    const h = Math.round(ih * s)
    const pad = 44
    const c = canvas(w + pad * 2, h + pad * 2)
    const g = c.getContext('2d')!
    g.shadowColor = 'rgba(6,3,22,0.6)'
    g.shadowBlur = 30
    g.shadowOffsetY = 10
    g.fillStyle = '#FFF8EA'
    g.beginPath()
    g.roundRect(pad - 9, pad - 9, w + 18, h + 18, 12)
    g.fill()
    g.shadowColor = 'transparent'
    g.beginPath()
    g.roundRect(pad, pad, w, h, 5)
    g.clip()
    g.imageSmoothingQuality = 'high'
    g.drawImage(img, pad, pad, w, h)
    // 아주 작게 줄였다 키우면 흐린 배경이 돼요 (모든 폰에서 되고 빨라요)
    const tiny = canvas(24, 14)
    cover(tiny.getContext('2d')!, img, 0, 0, 24, 14)
    const blur = canvas(160, 90)
    const b = blur.getContext('2d')!
    b.imageSmoothingQuality = 'high'
    b.drawImage(tiny, 1, 1, 22, 12, 0, 0, 160, 90)
    b.fillStyle = 'rgba(16,10,40,0.5)'
    b.fillRect(0, 0, 160, 90)
    return { img: c, blur, tall }
  }

  draw(ctx: CanvasRenderingContext2D, t: number) {
    const time = clamp(t, 0, this.total - 0.001)
    const i = this.sceneAt(time)
    const u = time - this.scenes[i].at
    this.quiet = !!this.song && this.strips.length > 0 && this.song.chants.some(([a, b]) => time >= a && time < b)
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.globalAlpha = 1
    ctx.globalCompositeOperation = 'source-over'
    if (i === 0 || u < FADE) {
      if (i === 0) {
        ctx.fillStyle = '#0B0720'
        ctx.fillRect(0, 0, W, H)
      } else this.scene(ctx, i - 1, this.scenes[i - 1].dur + u)
      ctx.globalAlpha = clamp(u / FADE)
    }
    this.scene(ctx, i, u)
    ctx.globalAlpha = 1
    if (this.song) {
      this.crowd(ctx, this.song, time)
      this.sing(ctx, this.song, time)
    }
  }

  /** 가사 자막과 찰칵 번쩍임 */
  private sing(ctx: CanvasRenderingContext2D, song: Song, t: number) {
    for (const at of [song.shutter, song.hit, song.lastShutter]) {
      const v = (t - at) / (at === song.hit ? 0.35 : 0.6)
      if (v < 0 || v >= 1) continue
      ctx.globalAlpha = (1 - v) ** 2 * (at === song.hit ? 0.55 : 0.95)
      ctx.fillStyle = '#FFFDF5'
      ctx.fillRect(0, 0, W, H)
    }
    ctx.globalAlpha = 1
    const line = song.lines.find(([a, b]) => t >= a - 0.12 && t < b)
    if (!line) return
    const [a, b, words] = line
    ctx.globalAlpha = out((t - a + 0.12) / 0.22) * clamp((b - t) / 0.18)
    ctx.font = `36px ${TITLE_FONT}`
    const w = ctx.measureText(words).width + 56
    ctx.fillStyle = 'rgba(12,7,34,0.62)'
    ctx.beginPath()
    ctx.roundRect((W - w) / 2, H - 66, w, 54, 27)
    ctx.fill()
    text(ctx, words, W / 2, H - 38, { font: `36px ${TITLE_FONT}`, color: '#FFE3EE', shadow: false })
    ctx.globalAlpha = 1
  }

  private scene(ctx: CanvasRenderingContext2D, i: number, u: number) {
    const s = this.scenes[i]
    ctx.save()
    if (s.kind === 'title') this.title(ctx, u)
    else if (s.kind === 'cast') this.cast(ctx, u)
    else if (s.kind === 'day') this.day(ctx, s, u)
    else if (s.kind === 'photos') this.photos(ctx, i, s, u)
    else if (s.kind === 'count') this.count(ctx, s.at + u)
    else if (s.kind === 'sleep') this.sleep(ctx, u)
    else if (s.kind === 'dance') this.dance(ctx, s.at + u)
    else if (s.kind === 'pouch') this.pouch(ctx, s, u)
    else if (s.kind === 'letter') this.letter(ctx, s, u)
    else if (s.kind === 'bye') this.bye(ctx, s, u)
    else this.finale(ctx, i, s, u)
    ctx.restore()
  }

  private title(ctx: CanvasRenderingContext2D, u: number) {
    const z = 1.2 - 0.08 * out(u / (TITLE + 1))
    cover(ctx, this.bg.night, (W * (1 - z)) / 2, 0, W * z, H * z)
    const shade = ctx.createLinearGradient(0, 0, 0, H)
    shade.addColorStop(0, 'rgba(14,9,44,0.72)')
    shade.addColorStop(0.6, 'rgba(14,9,44,0.35)')
    shade.addColorStop(1, 'rgba(14,9,44,0.1)')
    ctx.fillStyle = shade
    ctx.fillRect(0, 0, W, H)
    twinkle(ctx, u)
    const { shots } = this
    const p = out((u - 0.8) / 1.1)
    text(ctx, this.input.title, W / 2, 214 + (1 - p) * 34, { font: `124px ${TITLE_FONT}`, alpha: p })
    if (shots.length) {
      const a = dateText(shots[0].takenAt)
      const b = dateText(shots[shots.length - 1].takenAt)
      const q = out((u - 1.9) / 0.9)
      text(ctx, a === b ? a : `${a} – ${b}`, W / 2, 316 + (1 - q) * 16, { font: `700 34px ${BODY_FONT}`, color: GOLD, alpha: q })
    }
  }

  private cast(ctx: CanvasRenderingContext2D, u: number) {
    const { cast } = this.input
    const each = this.scenes[1].dur / cast.length
    const k = Math.min(cast.length - 1, Math.floor(u / each))
    const v = u - k * each
    const z = 1.08 + u * 0.008
    cover(ctx, this.bg.camp, (W * (1 - z)) / 2, (H * (1 - z)) / 2, W * z, H * z)
    ctx.fillStyle = 'rgba(24,14,58,0.58)'
    ctx.fillRect(0, 0, W, H)
    const base = ctx.globalAlpha
    const show = (n: number, w: number, a: number) => {
      const left = n % 2 === 0
      const cx = left ? 430 : W - 430
      const tx = left ? 860 : W - 860
      const e = pop(w / 0.55)
      ctx.globalAlpha = base * a
      const glow = ctx.createRadialGradient(cx, 430, 20, cx, 430, 360)
      glow.addColorStop(0, ['rgba(255,190,110,0.55)', 'rgba(150,190,255,0.5)', 'rgba(255,150,190,0.5)', 'rgba(150,240,190,0.5)'][n % 4])
      glow.addColorStop(1, 'rgba(0,0,0,0)')
      ctx.fillStyle = glow
      ctx.fillRect(cx - 370, 60, 740, 660)
      const strip = this.strips[n]
      if (strip) {
        const f = pick(strip, (['wave', 'taunt', 'cheer', 'step'] as const)[n % 4], w)
        const h = 620 * (0.7 + 0.3 * e)
        const width = (h * f.width) / f.height
        ctx.drawImage(f, cx - width / 2, 700 - h, width, h)
      }
      const q = out((w - 0.15) / 0.45)
      ctx.font = `104px ${TITLE_FONT}`
      const size = Math.min(104, (104 * 620) / ctx.measureText(cast[n].name).width)
      text(ctx, cast[n].name, strip ? tx + (1 - q) * (left ? 60 : -60) : W / 2, 370, { font: `${size}px ${TITLE_FONT}`, alpha: q })
    }
    if (k > 0 && v < 0.3) show(k - 1, v + each, 1 - v / 0.3)
    show(k, v, clamp(v / 0.2))
  }

  private day(ctx: CanvasRenderingContext2D, s: Extract<Scene, { kind: 'day' }>, u: number) {
    const p = out(u / 3.6)
    const sky = ctx.createLinearGradient(0, 0, 0, H)
    const stops = s.morning ? ['#4A6FB5', '#F2A98C', '#FFE0A6'] : ['#3D7CC4', '#8CC4E8', '#FBE9C0']
    stops.forEach((c, n) => sky.addColorStop([0, 0.62, 1][n], c))
    ctx.fillStyle = sky
    ctx.fillRect(0, 0, W, H)
    const sy = (s.morning ? 640 : 420) - p * 190
    const sun = ctx.createRadialGradient(W / 2, sy, 30, W / 2, sy, 420)
    sun.addColorStop(0, 'rgba(255,250,225,1)')
    sun.addColorStop(0.17, 'rgba(255,236,180,0.95)')
    sun.addColorStop(0.2, 'rgba(255,220,150,0.45)')
    sun.addColorStop(1, 'rgba(255,210,140,0)')
    ctx.fillStyle = sun
    ctx.fillRect(0, 0, W, H)
    // 겹친 산과 숲
    for (const [n, color, y, amp] of [
      [0, '#A77C96', 540, 46],
      [1, '#6B5784', 600, 34],
      [2, '#37305E', 655, 18],
    ] as const) {
      ctx.fillStyle = color
      ctx.beginPath()
      ctx.moveTo(0, H)
      for (let x = 0; x <= W; x += 16) ctx.lineTo(x, y + Math.sin(x / (170 - n * 30) + n * 2 + p * 0.12 * (n + 1)) * amp + Math.sin(x / 61 + n) * amp * 0.35)
      ctx.lineTo(W, H)
      ctx.fill()
      if (n < 2) continue
      for (let k = 0; k < 34; k++) {
        const x = k * 39 + rand(k) * 20
        const h = 46 + rand(k + 50) * 58
        ctx.beginPath()
        ctx.moveTo(x, y + 26)
        ctx.lineTo(x + h * 0.24, y + 26 - h)
        ctx.lineTo(x + h * 0.48, y + 26)
        ctx.fill()
      }
    }
    const q = out((u - 0.5) / 0.8)
    text(ctx, s.line, W / 2, 250 + (1 - q) * 24, { font: `96px ${TITLE_FONT}`, alpha: q })
    text(ctx, s.date, W / 2, 340 + (1 - q) * 24, { font: `700 34px ${BODY_FONT}`, alpha: out((u - 0.9) / 0.8) })
  }

  /** 사진 장면은 네 가지를 번갈아 써요. 노래에 맞춘 영화에서만요. */
  private styleOf(i: number): Style {
    return this.song ? (['stand', 'line', 'run', 'cinema'] as const)[i % 4] : 'stand'
  }

  /** 캐릭터 한 명. x는 가운데, y는 발끝. 박자(0.8초)에 맞춰 움직여요 */
  private actor(ctx: CanvasRenderingContext2D, n: number, move: Move, x: number, y: number, h: number, t: number, period?: number, flip = false, loud = false) {
    const strip = this.strips[n % Math.max(1, this.strips.length)]
    if (!strip || (this.quiet && !loud)) return
    const f = pick(strip, move, t, period)
    const w = (h * f.width) / f.height
    ctx.save()
    ctx.translate(x, y)
    if (flip) ctx.scale(-1, 1)
    ctx.drawImage(f, -w / 2, -h, w, h)
    ctx.restore()
  }

  private ownerOf(shot: FilmShot, i: number) {
    const n = this.input.cast.findIndex((c) => c.name === shot.name)
    return n < 0 ? i : n
  }

  private photos(ctx: CanvasRenderingContext2D, i: number, s: Extract<Scene, { kind: 'photos' }>, u: number) {
    const cards = this.cards.get(i)
    if (!cards) return
    ctx.imageSmoothingQuality = 'medium'
    const style = this.styleOf(i)
    if (style === 'cinema' && cards.length === 1) return this.cinema(ctx, i, s, cards[0], u)
    ctx.drawImage(cards[0].blur, 0, 0, W, H)
    if (cards.length > 1) return this.group(ctx, i, s, cards, u)

    const [{ img, tall }] = cards
    const shot = this.shots[s.ids[0]]
    const p = u / (s.dur + FADE)
    const side = i % 2 ? 1 : -1
    const t = s.at + u - 0.2
    const base = ctx.globalAlpha
    const who = this.ownerOf(shot, i)
    const rise = pop((u - 0.35) / 0.45)
    const label = shot.caption.trim()
    const by = `${shot.name}  ·  ${clock(shot.takenAt)}`
    const q = out((u - 0.5) / 0.6)
    const withCast = !!this.song && this.strips.length > 0

    if (style === 'run') {
      // 사진을 크게 띄우고, 찍은 친구가 앞을 가로질러 달려가요
      const zoom = 1 + 0.05 * p
      const drop = 1.25 - 0.25 * out(u / 0.5)
      ctx.save()
      ctx.translate(W / 2, H / 2)
      ctx.scale(zoom * drop, zoom * drop)
      ctx.drawImage(img, -img.width / 2, -img.height / 2)
      ctx.restore()
      const g = ctx.createLinearGradient(0, 0, 0, 170)
      g.addColorStop(0, 'rgba(10,6,30,0.82)')
      g.addColorStop(1, 'rgba(10,6,30,0)')
      ctx.fillStyle = g
      ctx.fillRect(0, 0, W, 170)
      const lines = label ? this.lines(ctx, label, `46px ${HAND_FONT}`, 1080) : []
      lines.forEach((l, n) => text(ctx, l, W / 2, 46 + n * 46 - (1 - q) * 16, { font: `46px ${HAND_FONT}`, alpha: q }))
      text(ctx, by, W / 2, 46 + lines.length * 46 - (lines.length ? 4 : 0), { font: `30px ${HAND_FONT}`, color: GOLD, alpha: q })
      const x = -140 + clamp((u - 0.2) / (s.dur - 0.2)) * (W + 280)
      this.actor(ctx, who, 'run', side > 0 ? x : W - x, 664, 250, t, 0.8, side < 0)
      return
    }

    const cx = tall ? W / 2 + side * 270 : withCast && style === 'stand' ? W / 2 - side * 130 : W / 2
    const cy = this.song ? (tall ? 318 : label ? 268 : 290) : tall ? H / 2 : label ? 316 : H / 2 - 14
    if (style === 'line') {
      // 전구 줄에 집게로 매단 사진이 툭 떨어져 흔들려요
      const sag = (x: number) => 26 + 26 * Math.sin((x / W) * Math.PI)
      ctx.strokeStyle = 'rgba(255,240,214,0.75)'
      ctx.lineWidth = 4
      ctx.beginPath()
      for (let x = 0; x <= W; x += 32) ctx.lineTo(x, sag(x))
      ctx.stroke()
      for (let n = 0; n < 12; n++) {
        const x = 54 + n * 107
        ctx.globalAlpha = base * (0.55 + 0.45 * Math.sin(t * 7.85 + n * 2) ** 2)
        ctx.fillStyle = ['#FFD27A', '#FF9FB8', '#9AD8FF', '#B8F0C0'][n % 4]
        ctx.beginPath()
        ctx.arc(x, sag(x) + 13, 9, 0, 7)
        ctx.fill()
      }
      ctx.globalAlpha = base
      const top = sag(cx)
      ctx.save()
      ctx.translate(cx, top - (1 - out(u / 0.45)) * 660)
      ctx.rotate(0.13 * Math.exp(-1.5 * u) * Math.sin(u * 5.2 + 0.4) * side + 0.012 * Math.sin(u * 2))
      ctx.drawImage(img, -img.width / 2, -30)
      ctx.fillStyle = '#E8A765'
      for (const x of [-img.width / 2 + 100, img.width / 2 - 100]) {
        ctx.beginPath()
        ctx.roundRect(x - 7, -14, 14, 44, 4)
        ctx.fill()
      }
      ctx.restore()
    } else {
      const zoom = i % 3 === 2 ? 1.05 - 0.045 * p : 1 + 0.045 * p
      const enter = pop(u / 0.55)
      ctx.save()
      ctx.translate(cx + side * (10 - 24 * p) - (1 - enter) * side * 320, cy)
      ctx.rotate((side * (0.9 - 1.1 * p) * Math.PI) / 180)
      ctx.scale(zoom, zoom)
      ctx.drawImage(img, -img.width / 2, -img.height / 2)
      ctx.restore()
    }

    // 세로 사진은 옆에 글을 크게 쓰고, 그 아래에 찍은 친구가 서요
    if (tall) {
      const x = W / 2 - side * 300
      const lines = this.lines(ctx, label || shot.name, `58px ${HAND_FONT}`, 500)
      const top = withCast ? (style === 'line' ? 120 : 84) : cy - (lines.length * 62) / 2 - 14
      lines.forEach((l, n) => text(ctx, l, x, top + n * 62 + 20 + (1 - q) * 20, { font: `58px ${HAND_FONT}`, alpha: q }))
      text(ctx, label ? by : clock(shot.takenAt), x, top + lines.length * 62 + 36, { font: `32px ${HAND_FONT}`, color: GOLD, alpha: q })
      if (withCast) {
        const move = (['cheer', 'step', 'wave', 'taunt'] as const)[(i >> 1) % 4]
        this.actor(ctx, who, move, x, 656 + (1 - rise) * 400, 340, t, move === 'wave' ? undefined : move === 'cheer' ? 1.6 : 0.8)
        this.bubble(ctx, x + 112, 372, i, u - 0.9)
      }
      return
    }
    // 어떤 사진 위에서도 글이 읽히게 아래를 어둡게
    const g = ctx.createLinearGradient(0, H - 190, 0, H)
    g.addColorStop(0, 'rgba(10,6,30,0)')
    g.addColorStop(1, 'rgba(10,6,30,0.78)')
    ctx.fillStyle = g
    ctx.fillRect(0, H - 190, W, 190)
    if (withCast && style === 'stand') {
      const move = (['wave', 'taunt', 'cheer', 'step'] as const)[(i >> 2) % 4]
      const x = W / 2 + side * 478
      this.actor(ctx, who, move, x, 640 + (1 - rise) * 480, 400, t, move === 'wave' ? undefined : move === 'cheer' ? 1.6 : 0.8)
      this.bubble(ctx, x - side * 20, 262, i, u - 0.9)
    } else if (withCast) {
      // 빨랫줄 아래 양쪽에서 두 친구가 올려다보며 폴짝폴짝
      this.actor(ctx, who, 'taunt', 118, 660 + (1 - rise) * 400, 290, t, 0.8)
      if (this.strips.length > 1) this.actor(ctx, who + 1, 'cheer', W - 118, 660 + (1 - rise) * 400, 290, t, 1.6)
      this.bubble(ctx, 196, 392, i, u - 0.9)
    }
    const lines = label ? this.lines(ctx, label, `46px ${HAND_FONT}`, withCast ? 800 : 1080) : []
    const last = this.song ? H - 92 : H - 34
    text(ctx, by, cx, last, { font: `30px ${HAND_FONT}`, color: GOLD, alpha: q })
    lines.forEach((l, n) => text(ctx, l, cx, last - 42 - (lines.length - 1 - n) * 46 + (1 - q) * 16, { font: `46px ${HAND_FONT}`, alpha: q }))
  }

  /** 캐릭터 옆에 톡 뜨는 이모트 말풍선 */
  private bubble(ctx: CanvasRenderingContext2D, x: number, y: number, i: number, u: number) {
    if (u <= 0 || this.quiet) return
    const e = pop(u / 0.3)
    const word = CHEERS[(i * 3) % CHEERS.length]
    ctx.save()
    ctx.font = `38px ${HAND_FONT}`
    const w = ctx.measureText(word).width / 2 + 24
    const h = 32
    // 화면 밖으로 나가지 않게
    ctx.translate(clamp(x + w * 0.4, w + 16, W - w - 16), Math.max(h + 16, y + Math.sin(u * 4) * 4))
    ctx.scale(e, e)
    // 몸통과 꼬리를 한 줄로 이어 그려요. 따로 그리면 겹친 곳에 구멍이 생겨요
    const [r, t] = [26, -w * 0.4]
    ctx.beginPath()
    ctx.moveTo(-w + r, -h)
    ctx.lineTo(w - r, -h)
    ctx.quadraticCurveTo(w, -h, w, -h + r)
    ctx.lineTo(w, h - r)
    ctx.quadraticCurveTo(w, h, w - r, h)
    ctx.lineTo(t + 14, h)
    ctx.quadraticCurveTo(t - 2, h + 14, t - 16, h + 22)
    ctx.quadraticCurveTo(t - 8, h + 10, t - 10, h)
    ctx.lineTo(-w + r, h)
    ctx.quadraticCurveTo(-w, h, -w, h - r)
    ctx.lineTo(-w, -h + r)
    ctx.quadraticCurveTo(-w, -h, -w + r, -h)
    ctx.closePath()
    ctx.shadowColor = 'rgba(10,6,30,0.45)'
    ctx.shadowBlur = 12
    ctx.shadowOffsetY = 4
    ctx.fillStyle = '#FFFDF5'
    ctx.fill()
    ctx.shadowColor = 'transparent'
    text(ctx, word, 0, 2, { font: `38px ${HAND_FONT}`, color: '#4A3358', shadow: false })
    ctx.restore()
  }

  /** 야외 영화관: 캠프에 스크린을 치고 친구들이 앞에 앉아서 봐요 */
  private cinema(ctx: CanvasRenderingContext2D, i: number, s: Extract<Scene, { kind: 'photos' }>, { img }: Card, u: number) {
    const base = ctx.globalAlpha
    const z = 1.12 + 0.03 * (u / s.dur)
    cover(ctx, this.bg.camp, (W * (1 - z)) / 2, (H * (1 - z)) / 2, W * z, H * z)
    ctx.fillStyle = 'rgba(14,9,40,0.68)'
    ctx.fillRect(0, 0, W, H)
    const k = Math.min(0.92, 520 / img.height)
    const cy = 258
    const w = img.width * k
    const h = img.height * k
    // 스크린 기둥과 빛
    ctx.fillStyle = '#5B4636'
    for (const x of [W / 2 - w / 2 + 34, W / 2 + w / 2 - 46]) ctx.fillRect(x, cy, 12, 400)
    const on = clamp(u / 0.35)
    const glow = ctx.createRadialGradient(W / 2, cy, 60, W / 2, cy, 640)
    glow.addColorStop(0, 'rgba(255,240,205,0.5)')
    glow.addColorStop(1, 'rgba(255,240,205,0)')
    ctx.globalAlpha = base * on * (0.9 + 0.1 * Math.sin(u * 23))
    ctx.fillStyle = glow
    ctx.fillRect(0, 0, W, H)
    ctx.globalAlpha = base * on
    ctx.drawImage(img, W / 2 - w / 2, cy - h / 2, w, h)
    ctx.globalAlpha = base
    const shot = this.shots[s.ids[0]]
    const label = shot.caption.trim()
    const q = out((u - 0.5) / 0.6)
    const words = label ? `${label}  — ${shot.name}` : `${shot.name}  ·  ${clock(shot.takenAt)}`
    const lines = this.lines(ctx, words, `38px ${HAND_FONT}`, 1000)
    const y0 = cy - h / 2 + 76
    ctx.font = `38px ${HAND_FONT}`
    const wide = Math.max(...lines.map((l) => ctx.measureText(l).width)) + 48
    ctx.globalAlpha = base * q * 0.72
    ctx.fillStyle = '#0C0722'
    ctx.beginPath()
    ctx.roundRect(W / 2 - wide / 2, y0 - 26, wide, lines.length * 40 + 12, 16)
    ctx.fill()
    ctx.globalAlpha = base
    lines.forEach((l, n) => text(ctx, l, W / 2, y0 + n * 40, { font: `38px ${HAND_FONT}`, alpha: q, shadow: false }))
    const n = this.strips.length
    const step = Math.min(210, 1000 / Math.max(1, n))
    for (let m = 0; m < n; m++) this.actor(ctx, m, 'back', W / 2 + (m - (n - 1) / 2) * step, 706 + Math.sin(u * 3 + m * 2) * 3, 300, u + m * 0.7)
    if (n) this.bubble(ctx, W / 2 + (((i >> 2) % n) - (n - 1) / 2) * step + 74, 470, i, u - 0.9)
  }

  /** "한 장 더!"를 외칠 때 모두 아래에서 튀어나와 뛰어요 */
  private crowd(ctx: CanvasRenderingContext2D, song: Song, t: number) {
    const span = song.chants.find(([a, b]) => t >= a && t < b)
    const n = this.strips.length
    if (!span || !n) return
    const [a, b] = span
    const step = W / n
    for (let k = 0; k < n; k++) {
      const e = pop((t - a - k * 0.05) / 0.3) * (1 - out((t - b + 0.25) / 0.25))
      this.actor(ctx, k, 'taunt', step * (k + 0.5), H + 30 + (1 - e) * 430, Math.min(400, step * 1.5), t - 0.2 + (k % 2) * 0.4, 0.8, false, true)
    }
  }

  /** 모두 잠든 밤. 바로 다음에 해가 떠요 */
  private sleep(ctx: CanvasRenderingContext2D, u: number) {
    cover(ctx, this.bg.night, 0, 0, W, H)
    ctx.fillStyle = 'rgba(8,5,32,0.66)'
    ctx.fillRect(0, 0, W, H)
    twinkle(ctx, u)
    const n = this.strips.length
    const step = Math.min(300, 1160 / Math.max(1, n))
    const glow = ctx.createRadialGradient(W / 2, 640, 30, W / 2, 640, 640)
    glow.addColorStop(0, 'rgba(255,170,90,0.34)')
    glow.addColorStop(1, 'rgba(255,170,90,0)')
    ctx.fillStyle = glow
    ctx.fillRect(0, 200, W, 520)
    for (let k = 0; k < n; k++) {
      const x = W / 2 + (k - (n - 1) / 2) * step
      this.actor(ctx, k, 'sleep', x, 640 - (k % 2) * 74, step * 1.32, u + k * 0.6)
      for (let z = 0; z < 3; z++) {
        const v = (u * 0.55 + z / 3 + k * 0.21) % 1
        text(ctx, 'z', x - step * 0.2 + v * 34 + Math.sin(v * 9) * 7, 510 - (k % 2) * 74 - v * 96, {
          font: `${22 + v * 26}px ${TITLE_FONT}`,
          color: '#CFE0FF',
          alpha: Math.sin(v * Math.PI),
          shadow: false,
        })
      }
    }
    const q = out((u - 0.3) / 0.7)
    text(ctx, '모두 잠든 밤', W / 2, 190 + (1 - q) * 20, { font: `84px ${TITLE_FONT}`, alpha: q })
  }

  /** 기타 간주: 조명 아래에서 한 명씩 앞으로 나와 춤춰요 */
  private dance(ctx: CanvasRenderingContext2D, t: number) {
    const song = this.song!
    const { cast } = this.input
    const u = t - song.danceAt
    const base = ctx.globalAlpha
    const z = 1.06 + 0.02 * Math.abs(Math.sin((u / 0.8) * Math.PI))
    cover(ctx, this.bg.night, (W * (1 - z)) / 2, (H * (1 - z)) / 2, W * z, H * z)
    ctx.fillStyle = 'rgba(18,8,52,0.6)'
    ctx.fillRect(0, 0, W, H)
    // 박자마다 색이 바뀌며 흔들리는 조명
    ctx.globalCompositeOperation = 'lighter'
    const color = ['255,120,170', '120,190,255', '255,205,110', '160,130,255', '130,240,190']
    for (let n = 0; n < 5; n++) {
      const x = W * (0.1 + n * 0.2)
      const to = x + Math.sin(u * 2 + n * 1.7) * 260
      const g = ctx.createLinearGradient(x, 0, to, H)
      const c = color[(n + Math.floor(u / 0.8)) % 5]
      g.addColorStop(0, `rgba(${c},0.42)`)
      g.addColorStop(1, `rgba(${c},0.03)`)
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.moveTo(x - 8, -10)
      ctx.lineTo(x + 8, -10)
      ctx.lineTo(to + 130, H)
      ctx.lineTo(to - 130, H)
      ctx.fill()
    }
    ctx.globalCompositeOperation = 'source-over'

    const n = cast.length
    const step = Math.min(230, 1160 / n)
    // 처음과 끝 한 마디는 다 같이, 가운데는 돌아가며 한 명씩
    const from = 1.6
    const each = (song.countAt - song.danceAt - 3.2) / n
    const turn = u < from ? -1 : u >= from + each * n ? n : Math.floor((u - from) / each)
    const solo = turn >= 0 && turn < n
    for (let k = 0; k < n; k++) {
      if (k === turn) continue
      const x = W / 2 + (k - (n - 1) / 2) * step
      const move: Move = turn === n ? 'taunt' : k % 2 ? 'step' : 'cheer'
      this.actor(ctx, k, move, x, solo ? 560 : 650, solo ? step * 1.15 : Math.min(400, step * 1.7), t - 0.2 + (k % 2) * 0.4, move === 'cheer' ? 1.6 : 0.8)
    }
    if (solo) {
      const v = u - from - turn * each
      const e = pop(v / 0.35)
      const move = (['spin', 'push', 'taunt', 'step'] as const)[turn % 4]
      const g = ctx.createRadialGradient(W / 2, 430, 20, W / 2, 430, 380)
      g.addColorStop(0, 'rgba(255,236,190,0.6)')
      g.addColorStop(1, 'rgba(255,236,190,0)')
      ctx.fillStyle = g
      ctx.fillRect(W / 2 - 400, 40, 800, 680)
      this.actor(ctx, turn, move, W / 2, 676, 560 * (0.75 + 0.25 * e), move === 'spin' ? v + 0.55 : t - 0.2, move === 'spin' ? 1.2 : 0.8)
      const left = turn % 2 === 0
      ctx.font = `92px ${TITLE_FONT}`
      const size = Math.min(92, (92 * 380) / ctx.measureText(cast[turn].name).width)
      text(ctx, cast[turn].name, (left ? 250 : W - 250) + (1 - out(v / 0.3)) * (left ? -200 : 200), 230, { font: `${size}px ${TITLE_FONT}`, color: GOLD })
    }
    // 떠오르는 음표
    for (let k = 0; k < 9; k++) {
      const v = (u * 0.28 + rand(k + 60)) % 1
      text(ctx, k % 2 ? '♪' : '♬', rand(k + 80) * W + Math.sin(u * 2 + k) * 24, H - v * H, {
        font: `${34 + rand(k) * 26}px ${BODY_FONT}`,
        color: ['#FFD27A', '#FF9FC4', '#9AD8FF'][k % 3],
        alpha: Math.sin(v * Math.PI) * 0.9,
        shadow: false,
      })
    }
    ctx.globalAlpha = base
  }

  private group(ctx: CanvasRenderingContext2D, i: number, s: Extract<Scene, { kind: 'photos' }>, cards: Card[], u: number) {
    const cell = W / cards.length
    const low = this.song ? 52 : 0
    cards.forEach((c, n) => {
      const v = u - n * 0.25
      const e = pop(v / 0.6)
      if (v <= 0) return
      const a = ctx.globalAlpha
      ctx.globalAlpha = a * clamp(v / 0.25)
      ctx.save()
      ctx.translate(cell * (n + 0.5), 310 - low)
      ctx.rotate(((n % 2 ? 1.6 : -1.6) * Math.PI) / 180)
      const z = (0.86 + 0.14 * e) * (1 + u * 0.006)
      ctx.scale(z, z)
      ctx.drawImage(c.img, -c.img.width / 2, -c.img.height / 2)
      ctx.restore()
      const shot = this.shots[s.ids[n]]
      const lines = this.lines(ctx, shot.caption, `30px ${HAND_FONT}`, cell - 50).slice(0, 3)
      lines.forEach((l, k) => text(ctx, l, cell * (n + 0.5), 594 - low + k * 30, { font: `30px ${HAND_FONT}` }))
      text(ctx, shot.name, cell * (n + 0.5), 594 - low + lines.length * 30 + 4, { font: `27px ${HAND_FONT}`, color: GOLD })
      ctx.globalAlpha = a
    })
    // 사진 사이로 친구가 쏙 올라와요
    if (this.song && this.strips.length) {
      const e = pop((u - 0.6) / 0.4) * (1 - out((u - s.dur + 0.2) / 0.25))
      if (u > 0.6) this.actor(ctx, i, i % 2 ? 'wave' : 'cheer', W / 2, H + 40 + (1 - e) * 340, 330, s.at + u - 0.2, i % 2 ? undefined : 1.6)
    }
  }

  /** 셋, 둘, 하나, 찰칵! 다 같이 찍는 단체 사진 */
  private count(ctx: CanvasRenderingContext2D, t: number) {
    const song = this.song!
    const base = ctx.globalAlpha
    const shot = t >= song.shutter
    const v = t - song.shutter
    const group = () => {
      cover(ctx, this.bg.night, 0, -60, W, H + 60)
      ctx.fillStyle = 'rgba(20,12,52,0.32)'
      ctx.fillRect(0, 0, W, H)
      const n = this.strips.length
      const step = Math.min(270, 1080 / Math.max(1, n))
      this.strips.forEach((s, k) => {
        const f = pick(s, 'wave', (shot ? song.shutter : t) + k * 0.4)
        const h = Math.min(430, step * 1.75)
        const w = (h * f.width) / f.height
        ctx.drawImage(f, W / 2 + (k - (n - 1) / 2) * step - w / 2, 650 - h, w, h)
      })
    }
    if (!shot) {
      group()
      // 카메라 화면 모서리
      ctx.strokeStyle = '#FFF3DC'
      ctx.lineWidth = 6
      ctx.lineCap = 'round'
      for (const [x, y, dx, dy] of [
        [70, 60, 1, 1],
        [W - 70, 60, -1, 1],
        [70, H - 60, 1, -1],
        [W - 70, H - 60, -1, -1],
      ]) {
        ctx.beginPath()
        ctx.moveTo(x + dx * 80, y)
        ctx.lineTo(x, y)
        ctx.lineTo(x, y + dy * 80)
        ctx.stroke()
      }
      const [num, at]: [string, number] = t >= song.one ? ['1', song.one] : t >= song.two ? ['2', song.two] : t >= song.three ? ['3', song.three] : ['', 0]
      if (!num) return
      const e = pop((t - at) / 0.3)
      ctx.save()
      ctx.translate(W / 2, 170)
      ctx.scale(1.7 - 0.7 * e, 1.7 - 0.7 * e)
      text(ctx, num, 0, 0, { font: `230px ${TITLE_FONT}`, color: GOLD, alpha: clamp((t - at) / 0.1) })
      ctx.restore()
      return
    }
    // 찍힌 사진이 인화지로 나와요
    ctx.fillStyle = '#1A1040'
    ctx.fillRect(0, 0, W, H)
    twinkle(ctx, t)
    ctx.globalAlpha = base
    const e = out(v / 0.8)
    const z = 0.98 - 0.26 * e
    ctx.save()
    ctx.translate(W / 2, H / 2 - 46 * e)
    ctx.rotate((-3 * e * Math.PI) / 180)
    ctx.scale(z, z)
    ctx.translate(-W / 2, -H / 2)
    ctx.fillStyle = '#FFF8EA'
    ctx.beginPath()
    ctx.roundRect(-26, -26, W + 52, H + 92, 14)
    ctx.fill()
    ctx.beginPath()
    ctx.rect(0, 0, W, H)
    ctx.clip()
    group()
    ctx.restore()
  }

  private finale(ctx: CanvasRenderingContext2D, i: number, s: Extract<Scene, { kind: 'finale' }>, u: number) {
    const { hit, titleAt } = s
    const lift = this.song ? 70 : 0
    ctx.fillStyle = '#120B33'
    ctx.fillRect(0, 0, W, H)
    const base = ctx.globalAlpha
    // 0~4초: 모든 사진이 날아와 화면을 채워요
    const k = Math.max(3, Math.ceil(Math.sqrt(this.thumbs.length)))
    const cells = k * k
    const cw = W / k
    const ch = H / k
    const dim = out((u - hit) / 0.8)
    const z = 1 + 0.05 * (u / s.dur)
    if (this.thumbs.length) {
      ctx.save()
      ctx.translate(W / 2, H / 2)
      ctx.scale(z, z)
      ctx.translate(-W / 2, -H / 2)
      for (let n = 0; n < cells; n++) {
        const v = (u - 0.2 - rand(n + 3) * (hit - 1.4)) / 0.75
        if (v <= 0) continue
        const e = out(v)
        const x = (n % k) * cw
        const y = Math.floor(n / k) * ch
        const big = 1.9 - 0.9 * e
        ctx.save()
        ctx.globalAlpha = base * clamp(v * 2.5)
        ctx.translate(x + cw / 2 + (rand(n + 9) - 0.5) * 500 * (1 - e), y + ch / 2 + (rand(n + 21) - 0.5) * 400 * (1 - e))
        ctx.rotate((rand(n + 33) - 0.5) * 1.2 * (1 - e))
        ctx.drawImage(this.thumbs[n % this.thumbs.length], (-cw / 2 + 3) * big, (-ch / 2 + 3) * big, (cw - 6) * big, (ch - 6) * big)
        ctx.restore()
      }
      ctx.restore()
    }
    ctx.globalAlpha = base * dim
    const veil = ctx.createLinearGradient(0, 0, 0, H)
    veil.addColorStop(0, 'rgba(16,9,48,0.9)')
    veil.addColorStop(1, 'rgba(30,14,66,0.74)')
    ctx.fillStyle = veil
    ctx.fillRect(0, 0, W, H)
    ctx.globalAlpha = base
    if (u < hit) return
    const w = u - hit
    fireworks(ctx, w, s.dur - hit)
    ctx.globalAlpha = base

    const { cast } = this.input
    const step = Math.min(230, 1100 / Math.max(1, cast.length))
    this.strips.forEach((strip, n) => {
      const e = pop((w - 0.3 - n * 0.12) / 0.6)
      const f = this.song ? pick(strip, n % 2 ? 'taunt' : 'cheer', u, n % 2 ? 0.8 : 1.6) : pick(strip, 'cheer', w + n * 0.25)
      const h = Math.min(this.song ? 290 : 330, step * 1.55)
      const width = (h * f.width) / f.height
      ctx.drawImage(f, W / 2 + (n - (cast.length - 1) / 2) * step - width / 2, H - 12 - lift - h * e, width, h)
    })
    // 마지막 후렴: 추억이 네 박마다 한 장씩 크게 튀어나와 쌓여요
    const cards = this.cards.get(i)
    const v = u - titleAt
    cards?.forEach((c, n) => {
      const a = w - 0.8 - n * 1.6
      const gone = clamp((v + 0.5) / 0.5)
      if (a <= 0 || gone >= 1) return
      const e = pop(a / 0.45)
      ctx.save()
      ctx.globalAlpha = base * clamp(a / 0.12) * (1 - gone)
      ctx.translate(W / 2 + [-340, 330, -20, -390, 370, 10][n % 6], [215, 235, 225, 260, 210, 235][n % 6] - gone * 60)
      ctx.rotate((([-7, 6, -2, 5, -5, 2][n % 6] + (1 - e) * 14) * Math.PI) / 180)
      const z = (1.5 - 0.5 * e) * 0.94
      ctx.scale(z, z)
      ctx.drawImage(c.img, -c.img.width / 2, -c.img.height / 2)
      ctx.restore()
    })
    ctx.globalAlpha = base
    if (v < 0) return
    const p = pop(v / 0.6)
    const q = clamp(v / 0.25)
    ctx.save()
    ctx.translate(W / 2, 210)
    ctx.scale(0.7 + 0.3 * p, 0.7 + 0.3 * p)
    text(ctx, '2027년에도 함께하자', 0, 0, { font: `112px ${TITLE_FONT}`, alpha: q })
    ctx.restore()
    const people = cast.length || new Set(this.shots.map((s) => s.name)).size
    text(ctx, `친구 ${people}명 · 사진 ${this.shots.length}장`, W / 2, 308, { font: `700 30px ${BODY_FONT}`, color: GOLD, alpha: out((v - 1.4) / 0.9) })
  }

  /** 밤 광장 배경 */
  private dusk(ctx: CanvasRenderingContext2D, u: number, dark: number) {
    const base = ctx.globalAlpha
    cover(ctx, this.bg.night, -45 + Math.sin(u * 0.12) * 32, -20, W + 90, H + 50)
    ctx.fillStyle = `rgba(18,10,46,${dark})`
    ctx.fillRect(0, 0, W, H)
    twinkle(ctx, u)
    ctx.globalAlpha = base
  }

  /** 마음 주머니가 열리고 종이가 날아올라요 */
  private pouch(ctx: CanvasRenderingContext2D, s: Scene, u: number) {
    this.dusk(ctx, u, 0.5)
    const base = ctx.globalAlpha
    const open = out((u - 2.3) / 0.7)
    const e = pop((u - 0.3) / 0.6)
    const shake = u > 1.5 && u < 2.3 ? Math.sin(u * 42) * 0.07 : 0
    const [x, y] = [W / 2, 470]
    if (open > 0) {
      const glow = ctx.createRadialGradient(x, y - 110, 10, x, y - 110, 420)
      glow.addColorStop(0, `rgba(255,224,138,${0.75 * open})`)
      glow.addColorStop(1, 'rgba(255,190,90,0)')
      ctx.fillStyle = glow
      ctx.fillRect(0, 0, W, H)
      for (let k = 0; k < 14; k++) {
        const v = (u - 2.4 - rand(k + 4) * 1.1) / 2.6
        if (v <= 0 || v >= 1) continue
        ctx.save()
        ctx.globalAlpha = base * clamp(v * 6) * clamp((1 - v) * 3)
        ctx.translate(x + (rand(k + 40) - 0.5) * 900 * out(v), y - 130 - v * (260 + rand(k + 9) * 240))
        ctx.rotate(Math.sin(u * 2 + k) * 0.6)
        ctx.fillStyle = k % 3 ? '#FFF6DF' : '#FFD9DE'
        ctx.fillRect(-34, -23, 68, 46)
        ctx.strokeStyle = 'rgba(150,100,80,0.5)'
        ctx.lineWidth = 2
        for (const d of [-9, 1, 11]) {
          ctx.beginPath()
          ctx.moveTo(-24, d)
          ctx.lineTo(d === 11 ? 6 : 24, d)
          ctx.stroke()
        }
        ctx.restore()
      }
    }
    ctx.save()
    ctx.translate(x, y + (1 - e) * 200)
    ctx.rotate(shake)
    const big = 7.4 * (0.7 + 0.3 * e) * (1 + open * 0.06)
    ctx.scale(big, big * (1 - open * 0.04))
    ctx.translate(-15, -20)
    const mouth = new Path2D(`M9 3 L12 ${6 - open * 3} L15 3 L18 ${6 - open * 3} L21 3 L19.5 9.5 L10.5 9.5 Z`)
    const bag = new Path2D('M10 10 C4 13 2 19 3 24 C4 28 8 29 15 29 C22 29 26 28 27 24 C28 19 26 13 20 10 Z')
    ctx.fillStyle = '#D9A02A'
    ctx.fill(mouth)
    ctx.fillStyle = '#F0A92E'
    ctx.fill(bag)
    ctx.fillStyle = 'rgba(255,240,190,0.35)'
    ctx.beginPath()
    ctx.ellipse(9.5, 17, 2.4, 5, 0.4, 0, 7)
    ctx.fill()
    ctx.fillStyle = '#C4343A'
    ctx.beginPath()
    ctx.roundRect(8.6, 8.2, 12.8, 2.9, 1.4)
    ctx.fill()
    ctx.beginPath()
    ctx.arc(15, 19.8, 4.4, 0, 7)
    ctx.fill()
    ctx.fillStyle = '#FFF3DC'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = `5.4px ${TITLE_FONT}`
    ctx.fillText('복', 15, 20)
    ctx.restore()
    ctx.globalAlpha = base
    text(ctx, '마음 주머니가 열려요', W / 2, 118 + (1 - out(u / 0.8)) * 24, { font: `72px ${TITLE_FONT}`, alpha: out(u / 0.8) })
    text(ctx, '친구들이 봉인해 둔 새해 덕담', W / 2, 192, { font: `46px ${HAND_FONT}`, color: GOLD, alpha: out((u - 0.6) / 0.8) })
  }

  /** 한 친구에게 온 덕담 편지 */
  private letter(ctx: CanvasRenderingContext2D, s: Extract<Scene, { kind: 'letter' }>, u: number) {
    const { letter } = s
    this.dusk(ctx, u + s.at, 0.62)
    const base = ctx.globalAlpha
    const strip = this.strips[letter.cast]
    const e = out((u - 0.05) / 0.7)
    if (strip) {
      const read = u < 1.1 || u > s.dur - 1.5
      const f = pick(strip, read ? 'cheer' : 'wave', u, read ? 1.4 : undefined)
      const h = 500
      const w = (h * f.width) / f.height
      ctx.drawImage(f, 250 - w / 2 - (1 - e) * 420, 688 - h, w, h)
    }
    const [pw, ph] = [790, 580]
    ctx.save()
    ctx.translate(840 + (1 - e) * 900, 356)
    ctx.rotate(((1.4 + (1 - e) * 9) * Math.PI) / 180)
    ctx.shadowColor = 'rgba(6,3,22,0.6)'
    ctx.shadowBlur = 34
    ctx.shadowOffsetY = 12
    ctx.fillStyle = '#FFF7E4'
    ctx.beginPath()
    ctx.roundRect(-pw / 2, -ph / 2, pw, ph, 18)
    ctx.fill()
    ctx.shadowColor = 'transparent'
    ctx.strokeStyle = 'rgba(196,120,90,0.24)'
    ctx.lineWidth = 2
    for (let y = -ph / 2 + 150; y < ph / 2 - 20; y += 48) {
      ctx.beginPath()
      ctx.moveTo(-pw / 2 + 40, y)
      ctx.lineTo(pw / 2 - 40, y)
      ctx.stroke()
    }
    // 붉은 봉투 띠와 도장
    ctx.fillStyle = '#C4343A'
    ctx.beginPath()
    ctx.roundRect(-pw / 2, -ph / 2, pw, 16, [18, 18, 0, 0])
    ctx.fill()
    ctx.beginPath()
    ctx.arc(pw / 2 - 74, -ph / 2 + 74, 34, 0, 7)
    ctx.fill()
    text(ctx, '복', pw / 2 - 74, -ph / 2 + 76, { font: `38px ${TITLE_FONT}`, color: '#FFE9B8', shadow: false })
    text(ctx, `${letter.to}에게`, -pw / 2 + 46, -ph / 2 + 82, { font: `52px ${TITLE_FONT}`, color: '#8A2A30', align: 'left', shadow: false })
    // 하나씩 왼쪽부터 써 내려가요. 글이 길면 종이에 다 들어가게 조금 작게 써요
    const gap = letter.notes.length > 2 ? 0.72 : 1.25
    let size = 46
    const linesOf = (body: string) => this.lines(ctx, body, `${size}px ${HAND_FONT}`, pw - 110)
    while (size > 30 && letter.notes.reduce((n, x) => n + (linesOf(x.body).length + gap) * size * 1.04, 0) > ph - 160) size -= 2
    const row = size * 1.04
    let y = -ph / 2 + 174
    letter.notes.forEach((n, k) => {
      const v = u - 0.8 - k * NOTE
      const lines = linesOf(n.body)
      if (v > 0) {
        lines.forEach((l, i) => {
          const p = clamp((v - i * 0.5) / 0.7)
          if (p <= 0) return
          ctx.save()
          ctx.beginPath()
          ctx.rect(-pw / 2 + 40, y + i * row - 32, (pw - 80) * p, 64)
          ctx.clip()
          text(ctx, l, -pw / 2 + 52, y + i * row, { font: `${size}px ${HAND_FONT}`, color: '#3A2A3E', align: 'left', shadow: false })
          ctx.restore()
        })
        text(ctx, `— ${n.from}`, pw / 2 - 54, y + lines.length * row - 4, {
          font: `${Math.round(size * 0.78)}px ${HAND_FONT}`,
          color: '#B5523C',
          align: 'right',
          shadow: false,
          alpha: clamp((v - 0.5 - lines.length * 0.4) / 0.4),
        })
      }
      y += (lines.length + gap) * row
    })
    ctx.restore()
    ctx.globalAlpha = base
  }

  private bye(ctx: CanvasRenderingContext2D, s: Scene, u: number) {
    this.dusk(ctx, u + s.at, 0.4)
    const base = ctx.globalAlpha
    fireworks(ctx, u + 0.6, s.dur)
    ctx.globalAlpha = base
    const n = this.strips.length
    const step = Math.min(240, 1100 / Math.max(1, n))
    this.strips.forEach((strip, k) => {
      const f = pick(strip, 'wave', u + k * 0.3)
      const h = Math.min(330, step * 1.55)
      const w = (h * f.width) / f.height
      ctx.drawImage(f, W / 2 + (k - (n - 1) / 2) * step - w / 2, H - 20 - h * pop((u - 0.15 - k * 0.1) / 0.5), w, h)
    })
    text(ctx, '새해 복 많이 받아!', W / 2, 200 + (1 - out(u / 0.7)) * 26, { font: `100px ${HAND_FONT}`, alpha: out(u / 0.7) })
    // 마지막에는 천천히 어두워져요
    ctx.globalAlpha = base * clamp((u - s.dur + 1.4) / 1.3)
    ctx.fillStyle = '#07041A'
    ctx.fillRect(0, 0, W, H)
    ctx.globalAlpha = base
  }

  private lines(ctx: CanvasRenderingContext2D, s: string, font: string, width: number) {
    const key = `${font}|${width}|${s}`
    let l = this.wrapped.get(key)
    if (!l) {
      ctx.font = font
      l = s.trim() ? wrap(ctx, s, width) : []
      this.wrapped.set(key, l)
    }
    return l
  }
}

function twinkle(ctx: CanvasRenderingContext2D, u: number) {
  const a = ctx.globalAlpha
  ctx.fillStyle = '#FFF6DA'
  for (let n = 0; n < 60; n++) {
    ctx.globalAlpha = a * (0.25 + 0.75 * Math.sin(u * (1.2 + rand(n)) + n * 2.1) ** 2)
    const r = 0.8 + rand(n + 70) * 1.7
    ctx.beginPath()
    ctx.arc(rand(n + 200) * W, rand(n + 400) * 330, r, 0, 7)
    ctx.fill()
  }
  ctx.globalAlpha = a
}

const SPARK = ['#FFD27A', '#FF8FB8', '#8AD8FF', '#B79BFF', '#9AFFC8', '#FFF3DC']
function fireworks(ctx: CanvasRenderingContext2D, w: number, length: number) {
  const base = ctx.globalAlpha
  ctx.globalCompositeOperation = 'lighter'
  for (let n = 0; n < length / 0.42; n++) {
    const at = n < 3 ? n * 0.08 : 0.4 + n * 0.42
    const v = (w - at) / 1.7
    if (v <= 0 || v >= 1) continue
    const x = n < 3 ? W * [0.5, 0.2, 0.8][n] : 90 + rand(n + 5) * (W - 180)
    const y = n < 3 ? [150, 210, 190][n] : 70 + rand(n + 15) * 270
    const size = 190 + rand(n + 25) * 120
    const count = 56
    ctx.strokeStyle = SPARK[n % SPARK.length]
    ctx.lineCap = 'round'
    const e = out(v)
    const back = out(Math.max(0, v - 0.11))
    for (let k = 0; k < count; k++) {
      const a = (k / count) * Math.PI * 2 + n
      const r = size * (k % 2 ? 1 : 0.62)
      const drop = 70 * v * v
      ctx.globalAlpha = base * (1 - v) ** 0.9 * (0.75 + 0.25 * Math.sin(k * 5 + w * 26))
      ctx.lineWidth = 5.5 * (1 - v * 0.6)
      ctx.beginPath()
      ctx.moveTo(x + Math.cos(a) * r * back, y + Math.sin(a) * r * back + drop * 0.85)
      ctx.lineTo(x + Math.cos(a) * r * e, y + Math.sin(a) * r * e + drop)
      ctx.stroke()
    }
  }
  ctx.globalCompositeOperation = 'source-over'
  ctx.globalAlpha = base
}
