'use client'

import { hourNow, lightAt } from '@/three/daylight'

/**
 * 캠프 소리: 낮과 밤 배경음(scripts/make_camp_music.py), 모닥불 소리, 짧은 효과음.
 * 휴대폰은 한 번 누른 뒤에만 소리를 낼 수 있어서, 첫 터치 때 시작해요.
 */
let ctx: AudioContext | null = null
let master: GainNode | null = null
/** 배경음과 효과음(모닥불 포함)의 크기를 따로 조절해요 */
let tune: GainNode | null = null
let effects: GainNode | null = null
let volume = { music: 0.7, sfx: 0.8 }
let music: { name: 'day' | 'night'; gain: GainNode; src: AudioBufferSourceNode } | null = null
let fire: GainNode | null = null
let muted = false
let held = false
let timer: ReturnType<typeof setInterval> | undefined

const files = new Map<string, Promise<AudioBuffer>>()
function load(name: string) {
  let p = files.get(name)
  if (!p) {
    p = fetch(`/sound/${name}.mp3`)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(`소리 응답 ${r.status}`))))
      .then((b) => ctx!.decodeAudioData(b))
    files.set(name, p)
    p.catch(() => files.delete(name))
  }
  return p
}

function level() {
  if (!ctx || !master || !tune || !effects) return
  master.gain.setTargetAtTime(muted || held ? 0 : 1, ctx.currentTime, 0.15)
  // 귀에는 제곱으로 줄여야 고르게 작아지는 것처럼 들려요. 0.7이 예전 크기예요
  tune.gain.setTargetAtTime((volume.music / 0.7) ** 2, ctx.currentTime, 0.08)
  effects.gain.setTargetAtTime((volume.sfx / 0.8) ** 2, ctx.currentTime, 0.08)
}

/** 같은 조각을 되풀이해요. mp3 앞뒤에 붙는 짧은 빈틈은 잘라내요 */
async function loop(name: string, gain: GainNode) {
  const buffer = await load(name)
  if (!ctx) throw new Error('소리가 꺼졌어요')
  const src = ctx.createBufferSource()
  src.buffer = buffer
  src.loop = true
  src.loopStart = 0.05
  src.loopEnd = buffer.duration - 0.03
  src.connect(gain)
  src.start(0, 0.05)
  return src
}

let switching = false
async function pickMusic() {
  if (!ctx || !tune || switching) return
  const name = lightAt(hourNow()).night > 0.5 ? 'night' : 'day'
  if (music?.name === name) return
  switching = true
  try {
    const gain = ctx.createGain()
    gain.gain.value = 0
    gain.connect(tune)
    const src = await loop(name, gain)
    gain.gain.setTargetAtTime(0.34, ctx.currentTime, 1.2)
    if (music) {
      const old = music
      old.gain.gain.setTargetAtTime(0, ctx.currentTime, 1)
      setTimeout(() => old.src.stop(), 5000)
    }
    music = { name, gain, src }
  } catch (e) {
    console.warn('배경음을 못 불러왔어요', e)
  }
  switching = false
}

/** 첫 터치나 키 입력 때 불러요. 여러 번 불러도 괜찮아요 */
export function startSound() {
  try {
    if (ctx) return void ctx.resume().catch(() => {})
    ctx = new AudioContext()
    void ctx.resume().catch(() => {})
    master = ctx.createGain()
    master.gain.value = 0
    master.connect(ctx.destination)
    tune = ctx.createGain()
    tune.connect(master)
    effects = ctx.createGain()
    effects.connect(master)
    level()
    void pickMusic()
    fire = ctx.createGain()
    fire.gain.value = 0
    fire.connect(effects)
    loop('fire', fire).catch(() => {})
    timer = setInterval(() => void pickMusic(), 30_000)
  } catch (e) {
    console.warn('소리를 켤 수 없어요', e)
  }
}
export function stopSound() {
  clearInterval(timer)
  music = null
  fire = null
  master = tune = effects = null
  files.clear()
  void ctx?.close().catch(() => {})
  ctx = null
}
export function muteSound(on: boolean) {
  muted = on
  level()
}
/** 0~1 */
export function setVolume(v: typeof volume) {
  volume = v
  level()
}
/** 영화를 보거나 화면을 끄면 잠깐 멈춰요 */
export function holdSound(on: boolean) {
  held = on
  level()
}
/** 모닥불에서 멀어질수록 타닥타닥 소리가 작아져요 */
export function nearFire(distance: number) {
  if (ctx && fire) fire.gain.setTargetAtTime(Math.max(0, 1 - distance / 9) ** 2 * 1.3, ctx.currentTime, 0.2)
}

type Note = [freq: number, at: number, len: number, type?: OscillatorType, to?: number]
function tones(list: Note[], vol = 0.16) {
  if (!ctx || !effects) return
  for (const [f, at, len, type = 'sine', to] of list) {
    const o = ctx.createOscillator()
    const g = ctx.createGain()
    const t = ctx.currentTime + at
    o.type = type
    o.frequency.setValueAtTime(f, t)
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + len)
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(vol, t + 0.01)
    g.gain.exponentialRampToValueAtTime(0.001, t + len)
    o.connect(g).connect(effects)
    o.start(t)
    o.stop(t + len + 0.02)
  }
}
function noise(at: number, len: number, freq: number, vol: number, q = 0.8) {
  if (!ctx || !effects) return
  const b = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * len), ctx.sampleRate)
  const d = b.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2
  const s = ctx.createBufferSource()
  s.buffer = b
  const f = ctx.createBiquadFilter()
  f.type = 'bandpass'
  f.frequency.value = freq
  f.Q.value = q
  const g = ctx.createGain()
  g.gain.value = vol
  s.connect(f).connect(g).connect(effects)
  s.start(ctx.currentTime + at)
}
export const sfx = {
  jump: () => tones([[320, 0, 0.16, 'sine', 640]], 0.12),
  pop: () => tones([[620, 0, 0.07, 'sine', 900]], 0.1),
  open: () =>
    tones(
      [
        [523, 0, 0.09, 'triangle'],
        [784, 0.06, 0.12, 'triangle'],
      ],
      0.09,
    ),
  seal: () =>
    tones(
      [
        [784, 0, 0.2],
        [988, 0.09, 0.2],
        [1175, 0.18, 0.3],
        [1568, 0.28, 0.5],
      ],
      0.12,
    ),
  win: () =>
    tones(
      [
        [659, 0, 0.14, 'triangle'],
        [784, 0.11, 0.14, 'triangle'],
        [1047, 0.22, 0.35, 'triangle'],
      ],
      0.13,
    ),
  lose: () =>
    tones(
      [
        [330, 0, 0.18, 'triangle'],
        [247, 0.15, 0.3, 'triangle'],
      ],
      0.12,
    ),
  tick: () => tones([[1100, 0, 0.035, 'square']], 0.035),
  drum: () => (noise(0, 0.12, 220, 0.8), tones([[180, 0, 0.12, 'triangle', 90]], 0.2)),
  splash: () => (noise(0, 0.45, 900, 0.5), noise(0.08, 0.35, 2400, 0.25)),
  /** 찌가 물에 닿을 때: 작게 퐁 */
  plop: () => (noise(0, 0.16, 1400, 0.22), tones([[520, 0, 0.13, 'sine', 210]], 0.16)),
  /** 물었다! 찌가 꼬르륵 잠기고, 방울이 다급하게 딸랑딸랑 */
  bite: () => (
    tones(
      [
        [300, 0, 0.14, 'sine', 120],
        [260, 0.16, 0.16, 'sine', 95],
      ],
      0.26,
    ),
    tones(
      [0, 0.09, 0.18, 0.42, 0.51, 0.6].flatMap((at): Note[] => [
        [2093, 0.08 + at, 0.09, 'triangle'],
        [2637, 0.08 + at, 0.07, 'sine'],
      ]),
      0.09,
    )
  ),
  /** 줄 감기: 따르르르륵, 점점 빠르게 */
  reel: (sec: number) => {
    const clicks: Note[] = []
    for (let at = 0, gap = 0.11; at < sec; at += gap, gap = Math.max(0.045, gap * 0.95)) clicks.push([420 + (at / sec) * 380, at, 0.03, 'square'])
    tones(clicks, 0.035)
    noise(0, 0.4, 700, 0.35)
  },
  /** 잡았다! 물보라를 일으키며 튀어 오르고 신나는 팡파르 */
  caught: () => (
    noise(0, 0.5, 1000, 0.55),
    noise(0.05, 0.5, 3000, 0.28),
    tones([[180, 0, 0.3, 'sine', 620]], 0.16),
    tones(
      [
        [523, 0.28, 0.12, 'triangle'],
        [659, 0.39, 0.12, 'triangle'],
        [784, 0.5, 0.12, 'triangle'],
        [1047, 0.61, 0.5, 'triangle'],
        [1319, 0.61, 0.5, 'triangle'],
        [1568, 0.61, 0.6, 'sine'],
      ],
      0.12,
    )
  ),
  /** 장화나 양말이 올라왔을 때: 뿌웅 뿌우웅 */
  junk: () => (
    noise(0, 0.45, 800, 0.45),
    tones(
      [
        [233, 0.3, 0.2, 'sawtooth', 220],
        [208, 0.54, 0.2, 'sawtooth', 196],
        [185, 0.78, 0.55, 'sawtooth', 130],
      ],
      0.07,
    )
  ),
  /** 풍등이 떠오를 때 */
  lamp: () => (
    noise(0, 1.1, 520, 0.22, 0.6),
    tones(
      [
        [523, 0.15, 0.7],
        [659, 0.4, 0.7],
        [784, 0.65, 0.8],
        [1047, 0.95, 1.4],
      ],
      0.07,
    )
  ),
  /** 제야의 종: 낮게 오래 울려요 */
  bell: (vol = 1) => {
    noise(0.55, 0.12, 260, 0.9 * vol)
    // 살짝 어긋난 두 소리가 겹쳐서 웅웅 맥놀이가 생겨요
    for (const [f, len, v] of [
      [110, 6.5, 0.3],
      [111.1, 6.5, 0.26],
      [219, 4.6, 0.16],
      [286, 3.4, 0.11],
      [397, 2.2, 0.07],
      [612, 1.1, 0.045],
    ])
      tones([[f, 0.55, len]], v * vol)
  },
  boom: () => (tones([[500, 0, 0.5, 'sine', 1500]], 0.05), noise(0.55, 0.9, 160, 1.4, 0.5), noise(0.62, 0.8, 3200, 0.22), noise(0.95, 0.7, 180, 1, 0.5)),
}
